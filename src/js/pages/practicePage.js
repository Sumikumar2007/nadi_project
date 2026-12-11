import loader from '@monaco-editor/loader';
import { escapeHtml } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import {
  startNormalJavaExecution,
  resumeNormalJavaExecution
} from '../utils/javaNormalRunner.js';
import { executeBackendProgram } from '../utils/backendRunner.js';
import { DATA_STRUCTURES_CATALOG } from '../data/dsCatalog.js';
import {
  getDefaultEmptyVisualState,
  getStarterCodeForDS
} from '../utils/dsStateTracker.js';
import { renderDSVisualizer } from '../components/visualizers/renderer.js';
import { mountDSCatalogGrid } from '../components/dsCatalogGrid.js';
import { renderNormalCodePanel } from '../components/normalCodePanel.js';
import {
  getAuthState,
  fetchSnippets,
  createSnippet,
  deleteSnippet,
  fetchExecutionHistory,
  clearExecutionHistory,
  recordClientExecution,
  subscribeAuth
} from '../utils/apiClient.js';

const LANGUAGE_META = {
  java: {
    label: 'Java',
    fileName: 'Main.java',
    monacoLang: 'java',
    stdinPlaceholder: 'Optional pre-filled stdin (or leave empty for interactive Scanner prompts)...'
  },
  python: {
    label: 'Python',
    fileName: 'main.py',
    monacoLang: 'python',
    stdinPlaceholder: 'Type custom stdin input here (read by input() / sys.stdin)...'
  },
  cpp: {
    label: 'C++',
    fileName: 'main.cpp',
    monacoLang: 'cpp',
    stdinPlaceholder: 'Type custom stdin input here (read by std::cin / getline)...'
  },
  c: {
    label: 'C',
    fileName: 'main.c',
    monacoLang: 'c',
    stdinPlaceholder: 'Type custom stdin input here (read by scanf / fgets)...'
  }
};

const LANGUAGE_LIST = ['java', 'python', 'cpp', 'c'];

function buildStarterCodeMap(target) {
  return {
    java: getStarterCodeForDS(target, 'java'),
    python: getStarterCodeForDS(target, 'python'),
    cpp: getStarterCodeForDS(target, 'cpp'),
    c: getStarterCodeForDS(target, 'c')
  };
}

function getInitialTargetFromHash() {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (hash === '#practice/normal') {
    return 'normal';
  }
  if (hash.startsWith('#practice/')) {
    const candidateId = hash.replace('#practice/', '');
    if (DATA_STRUCTURES_CATALOG.some((d) => d.id === candidateId)) {
      return candidateId;
    }
  }
  return null;
}

export function mountPracticePage(container) {
  let practiceTarget = getInitialTargetFromHash();
  let language = 'java';
  let codeByLang = practiceTarget
    ? buildStarterCodeMap(practiceTarget)
    : { java: '', python: '', cpp: '', c: '' };
  let editedByLang = { java: false, python: false, cpp: false, c: false };

  let isExecuting = false;
  let inputVal = '';
  let consoleOutput = '';
  let errorMsg = null;

  let normalVmState = null;
  let waitingInputPrompt = null;
  let interactiveInputVal = '';
  let isPausedDryRun = false;

  let activeTab = 'visual';
  let dryRunSteps = [];
  let currentStepIdx = 0;
  let runVisualState = null;

  let editorInstance = null;
  let monacoNamespace = null;
  let decorationsCollection = null;
  let isSettingCodeProgrammatically = false;
  let isAdvancing = false;
  let advanceTimer = null;
  let destroyed = false;

  let showLibraryModal = false;
  let libraryTab = 'snippets'; // 'snippets' | 'history'
  let savedSnippets = [];
  let executionHistory = [];
  let libraryLoading = false;
  let libraryError = null;
  let libraryNotice = null;
  let snippetTitleInput = '';

  const isNormalMode = () => practiceTarget === 'normal';
  const getSelectedDsId = () =>
    practiceTarget && practiceTarget !== 'normal' ? practiceTarget : null;
  const getCurrentCode = () => codeByLang[language] ?? '';

  const logJavaRunIfAuthenticated = (mode, status, outputPreview, errMsg, elapsedMs = 0) => {
    if (!getAuthState().isAuthenticated) return;
    recordClientExecution({
      language: 'java',
      targetDs: practiceTarget || 'normal',
      mode,
      status,
      executionMs: elapsedMs,
      outputPreview: outputPreview || '',
      errorMessage: errMsg || ''
    });
  };

  const clearEditorHighlight = () => {
    try {
      if (decorationsCollection) {
        decorationsCollection.clear();
      }
    } catch {
      // Ignore
    }
  };

  const highlightEditorLine = (line) => {
    if (!editorInstance || !monacoNamespace || !line) return;
    try {
      editorInstance.revealLineInCenter(line);
      const decorations = [
        {
          range: new monacoNamespace.Range(line, 1, line, 1),
          options: {
            isWholeLine: true,
            className: 'nadi-monaco-active-line bg-indigo-500/18 border-l-2 border-indigo-500',
            glyphMarginClassName: 'text-indigo-600'
          }
        }
      ];
      if (decorationsCollection) {
        decorationsCollection.set(decorations);
      } else {
        decorationsCollection = editorInstance.createDecorationsCollection(decorations);
      }
    } catch {
      // Ignore editor decoration sync errors
    }
  };

  const syncEditorContentAndLang = () => {
    if (!editorInstance || !monacoNamespace) return;
    const model = editorInstance.getModel();
    const meta = LANGUAGE_META[language];
    if (model) {
      monacoNamespace.editor.setModelLanguage(model, meta.monacoLang);
      const desired = getCurrentCode();
      if (model.getValue() !== desired) {
        isSettingCodeProgrammatically = true;
        editorInstance.setValue(desired);
        isSettingCodeProgrammatically = false;
      }
    }
  };

  const disposeEditor = () => {
    try {
      clearEditorHighlight();
      decorationsCollection = null;
      if (editorInstance) {
        editorInstance.dispose();
        editorInstance = null;
      }
    } catch {
      // Ignore
    }
  };

  const resetPracticeToCleanState = (newTarget) => {
    const wasSelectionView = !practiceTarget;
    practiceTarget = newTarget;
    window.location.hash = `#practice/${newTarget}`;

    codeByLang = buildStarterCodeMap(newTarget);
    editedByLang = { java: false, python: false, cpp: false, c: false };
    isExecuting = false;

    inputVal = '';
    normalVmState = null;
    waitingInputPrompt = null;
    interactiveInputVal = '';
    isPausedDryRun = false;

    consoleOutput = '';
    errorMsg = null;

    dryRunSteps = [];
    currentStepIdx = 0;
    runVisualState = null;
    clearEditorHighlight();
    activeTab = 'visual';

    if (wasSelectionView) {
      renderAll();
    } else {
      syncEditorContentAndLang();
      updatePlaygroundUI();
    }
  };

  const handleSelectTarget = (target) => {
    if (target === practiceTarget) return;
    resetPracticeToCleanState(target);
  };

  const handleChangeDS = () => {
    disposeEditor();
    practiceTarget = null;
    normalVmState = null;
    waitingInputPrompt = null;
    interactiveInputVal = '';
    window.location.hash = '#practice';
    renderAll();
  };

  const handleLanguageChange = (newLang) => {
    if (newLang === language) return;
    language = newLang;
    if (practiceTarget && !editedByLang[newLang]) {
      codeByLang[newLang] = getStarterCodeForDS(practiceTarget, newLang);
    }
    dryRunSteps = [];
    currentStepIdx = 0;
    runVisualState = null;
    consoleOutput = '';
    errorMsg = null;
    normalVmState = null;
    waitingInputPrompt = null;
    interactiveInputVal = '';
    isPausedDryRun = false;
    clearEditorHighlight();
    syncEditorContentAndLang();
    updatePlaygroundUI();
  };

  const handleInsertExampleSnippet = () => {
    if (!practiceTarget) return;
    const starter = getStarterCodeForDS(practiceTarget, language);
    codeByLang[language] = starter;
    editedByLang[language] = false;
    errorMsg = null;
    clearEditorHighlight();
    syncEditorContentAndLang();
    updatePlaygroundUI();
  };

  const handleClearCode = () => {
    codeByLang[language] = '';
    editedByLang[language] = true;
    dryRunSteps = [];
    currentStepIdx = 0;
    runVisualState = null;
    consoleOutput = '';
    errorMsg = null;
    normalVmState = null;
    waitingInputPrompt = null;
    interactiveInputVal = '';
    clearEditorHighlight();
    syncEditorContentAndLang();
    updatePlaygroundUI();
  };

  const handleRunCode = async () => {
    if (isExecuting) return;
    clearEditorHighlight();

    const codeToRun = getCurrentCode();
    if (!codeToRun.trim()) {
      errorMsg = 'No code provided. Please type your code in the editor before running.';
      consoleOutput = '';
      updatePlaygroundUI();
      return;
    }

    dryRunSteps = [];
    currentStepIdx = 0;
    runVisualState = null;
    normalVmState = null;
    waitingInputPrompt = null;
    interactiveInputVal = '';
    consoleOutput = '';
    errorMsg = null;

    if (language === 'java') {
      const t0 = performance.now();
      const targetDs = isNormalMode() ? undefined : getSelectedDsId() || 'arrays';
      const res = startNormalJavaExecution(codeToRun, inputVal, false, targetDs);
      const elapsedMs = Math.round(performance.now() - t0);
      if (res.status === 'error') {
        const errText = res.error || 'Execution error.';
        errorMsg = errText;
        consoleOutput = res.output
          ? `${res.output}${res.output.endsWith('\n') ? '' : '\n'}[Error] ${errText}`
          : `[Error] ${errText}`;
        logJavaRunIfAuthenticated('run', 'error', consoleOutput, errText, elapsedMs);
      } else if (res.status === 'waiting_for_input' && res.vmState && res.waitingPrompt) {
        errorMsg = null;
        consoleOutput = res.output || '';
        normalVmState = res.vmState;
        waitingInputPrompt = res.waitingPrompt;
        isPausedDryRun = false;
        highlightEditorLine(res.waitingPrompt.line);
      } else {
        errorMsg = null;
        consoleOutput = res.output || '(Program executed with no output)';
        if (res.finalDsVisualState) {
          runVisualState = res.finalDsVisualState;
        }
        logJavaRunIfAuthenticated('run', 'completed', consoleOutput, '', elapsedMs);
      }
      updatePlaygroundUI();
      return;
    }

    const backendLang = language;
    const targetDs = isNormalMode() ? undefined : getSelectedDsId() || 'arrays';
    isExecuting = true;
    updatePlaygroundUI();
    try {
      const result = await executeBackendProgram(backendLang, codeToRun, inputVal, 'run', targetDs);
      if (destroyed) return;
      if (result.status === 'error') {
        const errText = result.error || 'Execution failed.';
        const tag = result.stage === 'compile' ? '[Compilation Error]' : '[Runtime Error]';
        errorMsg = errText;
        consoleOutput = result.output
          ? `${result.output}${result.output.endsWith('\n') ? '' : '\n'}${tag} ${errText}`
          : `${tag} ${errText}`;
      } else {
        errorMsg = null;
        consoleOutput = result.output || '(Program executed with no output)';
        if (result.finalDsVisualState) {
          runVisualState = result.finalDsVisualState;
        }
      }
    } finally {
      if (!destroyed) {
        isExecuting = false;
        updatePlaygroundUI();
      }
    }
  };

  const handleStartDryRun = async () => {
    if (isExecuting) return;
    clearEditorHighlight();
    isAdvancing = false;
    runVisualState = null;
    normalVmState = null;
    waitingInputPrompt = null;
    interactiveInputVal = '';
    consoleOutput = '';
    errorMsg = null;

    const codeToRun = getCurrentCode();
    if (!codeToRun.trim()) {
      errorMsg = 'Cannot start dry run: Editor is empty. Write your code to trace execution.';
      dryRunSteps = [];
      currentStepIdx = 0;
      updatePlaygroundUI();
      return;
    }

    if (language === 'java') {
      const t0 = performance.now();
      const targetDs = isNormalMode() ? undefined : getSelectedDsId() || 'arrays';
      const res = startNormalJavaExecution(codeToRun, inputVal, true, targetDs);
      const elapsedMs = Math.round(performance.now() - t0);
      if (res.status === 'error') {
        const errText = res.error || 'Execution error.';
        errorMsg = errText;
        consoleOutput = res.output
          ? `${res.output}${res.output.endsWith('\n') ? '' : '\n'}[Error] ${errText}`
          : `[Error] ${errText}`;
        dryRunSteps = [];
        currentStepIdx = 0;
        logJavaRunIfAuthenticated('dry-run', 'error', consoleOutput, errText, elapsedMs);
        updatePlaygroundUI();
        return;
      }
      errorMsg = null;
      consoleOutput = res.output || '';
      const steps = res.steps || [];
      dryRunSteps = steps;
      currentStepIdx = 0;

      if (steps.length > 0 && steps[0].activeLine) {
        highlightEditorLine(steps[0].activeLine);
      }
      if (res.status === 'waiting_for_input' && res.vmState && res.waitingPrompt) {
        normalVmState = res.vmState;
        waitingInputPrompt = res.waitingPrompt;
        isPausedDryRun = true;
      } else {
        logJavaRunIfAuthenticated('dry-run', 'completed', consoleOutput, '', elapsedMs);
      }
      updatePlaygroundUI();
      return;
    }

    const backendLang = language;
    const targetDs = isNormalMode() ? undefined : getSelectedDsId() || 'arrays';
    isExecuting = true;
    updatePlaygroundUI();
    try {
      const result = await executeBackendProgram(
        backendLang,
        codeToRun,
        inputVal,
        backendLang === 'python' ? 'trace' : 'run',
        targetDs
      );
      if (destroyed) return;

      if (result.status === 'error') {
        const errText = result.error || 'Execution failed.';
        const tag = result.stage === 'compile' ? '[Compilation Error]' : '[Runtime Error]';
        errorMsg = errText;
        consoleOutput = result.output
          ? `${result.output}${result.output.endsWith('\n') ? '' : '\n'}${tag} ${errText}`
          : `${tag} ${errText}`;
        dryRunSteps = [];
        currentStepIdx = 0;
        updatePlaygroundUI();
        return;
      }

      errorMsg = null;
      consoleOutput = result.output || '(Program executed with no output)';

      if (backendLang === 'python' && result.steps && result.steps.length > 0) {
        dryRunSteps = result.steps;
        currentStepIdx = 0;
        if (result.steps[0].activeLine) {
          highlightEditorLine(result.steps[0].activeLine);
        }
      } else {
        const compilerName =
          backendLang === 'cpp'
            ? 'g++ (C++17)'
            : backendLang === 'c'
            ? 'gcc (C11)'
            : 'Python 3';
        const summaryStep = {
          stepNumber: 1,
          activeLine: 1,
          explanation: `${LANGUAGE_META[backendLang].label} compiled & executed via ${compilerName}. Line-by-line stepping is available for Java and Python; full compiled output is shown in Console.`,
          variables: {},
          comparing: [],
          swapped: [],
          sorted: [],
          outputSoFar: result.output || '',
          callStack: ['main()'],
          dsVisualState: result.finalDsVisualState,
          normalTrace: {
            kind: 'complete',
            label: `${LANGUAGE_META[backendLang].label} Completed`,
            detail: `Executed natively with ${compilerName}.`
          }
        };
        dryRunSteps = [summaryStep];
        currentStepIdx = 0;
      }
    } finally {
      if (!destroyed) {
        isExecuting = false;
        updatePlaygroundUI();
      }
    }
  };

  const handleSubmitInteractiveInput = (e) => {
    if (e) e.preventDefault();
    if (!normalVmState || !waitingInputPrompt) return;

    const submitted = interactiveInputVal;
    const res = resumeNormalJavaExecution(normalVmState, submitted, isPausedDryRun);
    interactiveInputVal = '';

    if (res.status === 'error') {
      const errText = res.error || 'Runtime error after resuming.';
      errorMsg = errText;
      consoleOutput = res.output
        ? `${res.output}${res.output.endsWith('\n') ? '' : '\n'}[Error] ${errText}`
        : `[Error] ${errText}`;
      normalVmState = null;
      waitingInputPrompt = null;
      if (isPausedDryRun && res.steps.length > 0) {
        dryRunSteps = res.steps;
      }
      updatePlaygroundUI();
      return;
    }

    errorMsg = null;
    consoleOutput =
      res.output || (res.status === 'completed' ? '(Program executed with no output)' : '');
    if (isPausedDryRun) {
      dryRunSteps = res.steps;
    }

    if (res.status === 'waiting_for_input' && res.vmState && res.waitingPrompt) {
      normalVmState = res.vmState;
      waitingInputPrompt = res.waitingPrompt;
      if (!isPausedDryRun) {
        highlightEditorLine(res.waitingPrompt.line);
      }
    } else {
      normalVmState = null;
      waitingInputPrompt = null;
      if (!isPausedDryRun && res.finalDsVisualState) {
        runVisualState = res.finalDsVisualState;
      }
    }
    updatePlaygroundUI();
  };

  const stepForward = () => {
    if (isAdvancing) return;
    if (dryRunSteps.length === 0 || currentStepIdx >= dryRunSteps.length - 1) return;

    isAdvancing = true;
    const nextIdx = currentStepIdx + 1;
    currentStepIdx = nextIdx;
    const step = dryRunSteps[nextIdx];
    if (step && step.activeLine) {
      highlightEditorLine(step.activeLine);
    }
    updatePlaygroundUI();
    if (advanceTimer) clearTimeout(advanceTimer);
    advanceTimer = setTimeout(() => {
      isAdvancing = false;
    }, 120);
  };

  const stepBackward = () => {
    if (isAdvancing) return;
    if (dryRunSteps.length === 0 || currentStepIdx <= 0) return;

    isAdvancing = true;
    const prevIdx = currentStepIdx - 1;
    currentStepIdx = prevIdx;
    const step = dryRunSteps[prevIdx];
    if (step && step.activeLine) {
      highlightEditorLine(step.activeLine);
    }
    updatePlaygroundUI();
    if (advanceTimer) clearTimeout(advanceTimer);
    advanceTimer = setTimeout(() => {
      isAdvancing = false;
    }, 120);
  };

  const resetSteps = () => {
    isAdvancing = false;
    if (dryRunSteps.length > 0) {
      currentStepIdx = 0;
      if (dryRunSteps[0].activeLine) {
        highlightEditorLine(dryRunSteps[0].activeLine);
      }
      updatePlaygroundUI();
    }
  };

  const initMonacoIntoHost = async (hostEl) => {
    if (!hostEl || editorInstance) return;
    hostEl.innerHTML = `
      <div class="h-full flex items-center justify-center text-sm text-slate-500 font-mono">
        Loading Code Editor...
      </div>
    `;
    try {
      const monaco = await loader.init();
      if (destroyed || !container.contains(hostEl)) return;
      monacoNamespace = monaco;

      monaco.editor.defineTheme('nadi-pastel', {
        base: 'vs',
        inherit: true,
        rules: [
          { token: 'keyword', foreground: '6d28d9', fontStyle: 'bold' },
          { token: 'type', foreground: '2563eb' },
          { token: 'string', foreground: '059669' },
          { token: 'number', foreground: 'd97706' },
          { token: 'comment', foreground: '94a3b8', fontStyle: 'italic' }
        ],
        colors: {
          'editor.background': '#fcfdff',
          'editor.foreground': '#0f172a',
          'editor.lineHighlightBackground': '#eef2ff',
          'editor.selectionBackground': '#c7d2fe80',
          'editorLineNumber.foreground': '#94a3b8',
          'editorLineNumber.activeForeground': '#4f46e5',
          'editorGutter.background': '#f8faff',
          'editorCursor.foreground': '#4f46e5'
        }
      });

      hostEl.innerHTML = '';
      editorInstance = monaco.editor.create(hostEl, {
        value: getCurrentCode(),
        language: LANGUAGE_META[language].monacoLang,
        theme: 'nadi-pastel',
        fontSize: 15,
        lineHeight: 24,
        fontFamily: 'JetBrains Mono, monospace',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        lineNumbers: 'on',
        renderLineHighlight: 'all',
        automaticLayout: true,
        padding: { top: 12, bottom: 12 }
      });

      editorInstance.onDidChangeModelContent(() => {
        if (isSettingCodeProgrammatically) return;
        const val = editorInstance.getValue();
        codeByLang[language] = val;
        const starter = practiceTarget ? getStarterCodeForDS(practiceTarget, language) : '';
        editedByLang[language] = val !== starter;

        const lineCountEl = container.querySelector('#practice-editor-line-count');
        if (lineCountEl) {
          lineCountEl.textContent = val.trim() ? `(${val.split('\n').length} lines)` : '(Blank Editor)';
        }
      });
    } catch (err) {
      console.error('Monaco failed to load, falling back to textarea:', err);
      if (destroyed || !container.contains(hostEl)) return;
      hostEl.innerHTML = `
        <textarea
          id="practice-fallback-textarea"
          class="w-full h-full bg-[#fcfdff] text-slate-900 font-mono text-[15px] leading-[24px] p-3 resize-none focus:outline-none"
          spellcheck="false"
        >${escapeHtml(getCurrentCode())}</textarea>
      `;
      const ta = hostEl.querySelector('#practice-fallback-textarea');
      ta?.addEventListener('input', (e) => {
        const val = e.target.value;
        codeByLang[language] = val;
        const starter = practiceTarget ? getStarterCodeForDS(practiceTarget, language) : '';
        editedByLang[language] = val !== starter;
      });
    }
  };

  const updatePlaygroundUI = () => {
    if (!practiceTarget) return;

    const selectedDsId = getSelectedDsId();
    const currentDsMeta = selectedDsId
      ? DATA_STRUCTURES_CATALOG.find((d) => d.id === selectedDsId) || null
      : null;
    const activeLangMeta = LANGUAGE_META[language];
    const activeStep =
      dryRunSteps.length > 0 && currentStepIdx < dryRunSteps.length
        ? dryRunSteps[currentStepIdx]
        : null;
    const isDryRunCompleted =
      dryRunSteps.length > 0 && currentStepIdx >= dryRunSteps.length - 1;
    const currentVisualState = activeStep?.dsVisualState
      ? activeStep.dsVisualState
      : runVisualState
      ? runVisualState
      : getDefaultEmptyVisualState(selectedDsId || 'arrays');

    // 1. Toolbar meta & Run button
    const changeModeLabel = container.querySelector('#practice-change-mode-label');
    if (changeModeLabel) {
      changeModeLabel.textContent = isNormalMode() ? 'Change Mode' : 'Change Structure';
    }
    const modeSelect = container.querySelector('#practice-mode-select');
    if (modeSelect && modeSelect.value !== practiceTarget) {
      modeSelect.value = practiceTarget;
    }
    const modeSubtitle = container.querySelector('#practice-mode-subtitle');
    if (modeSubtitle) {
      if (isNormalMode()) {
        modeSubtitle.className = 'text-xs sm:text-sm font-medium text-emerald-700 hidden lg:inline';
        modeSubtitle.textContent = 'Multi-Language Compiler';
      } else if (currentDsMeta) {
        modeSubtitle.className = 'text-xs sm:text-sm font-medium text-slate-600 hidden lg:inline';
        modeSubtitle.textContent = currentDsMeta.category;
      } else {
        modeSubtitle.textContent = '';
      }
    }

    const starterBtn = container.querySelector('#practice-starter-btn');
    if (starterBtn) {
      starterBtn.title = `Load ${activeLangMeta.label} starter code for ${
        isNormalMode() ? 'Normal Code' : currentDsMeta?.name || 'this structure'
      }`;
    }

    const runBtn = container.querySelector('#practice-run-btn');
    if (runBtn) {
      runBtn.disabled = isExecuting;
      runBtn.innerHTML = isExecuting
        ? `${icon('Loader2', 'w-4 h-4 animate-spin text-indigo-600')}<span>Running...</span>`
        : `${icon('Play', 'w-4 h-4 fill-current text-indigo-600')}<span>Run</span>`;
    }

    const dryRunBtn = container.querySelector('#practice-dry-run-btn');
    if (dryRunBtn) {
      dryRunBtn.disabled = isExecuting;
    }

    // 2. Error Banner
    const errorHost = container.querySelector('#practice-error-banner-host');
    if (errorHost) {
      if (errorMsg) {
        errorHost.innerHTML = `
          <div class="p-3.5 rounded-2xl bg-rose-50/95 border border-rose-200 text-rose-800 text-sm flex items-center justify-between gap-2 shadow-xs">
            <div class="flex items-center gap-2">
              ${icon('AlertCircle', 'w-4.5 h-4.5 text-rose-600 shrink-0')}
              <span class="font-mono">${escapeHtml(errorMsg)}</span>
            </div>
            <button
              type="button"
              id="practice-dismiss-error"
              class="text-rose-700 hover:text-rose-900 cursor-pointer px-3 py-1 rounded-lg hover:bg-rose-100 text-xs sm:text-sm font-medium"
            >
              Dismiss
            </button>
          </div>
        `;
        errorHost.querySelector('#practice-dismiss-error')?.addEventListener('click', () => {
          errorMsg = null;
          updatePlaygroundUI();
        });
      } else {
        errorHost.innerHTML = '';
      }
    }

    // 3. Step Explanation Banner
    const stepBannerHost = container.querySelector('#practice-step-banner-host');
    if (stepBannerHost) {
      if (activeStep) {
        stepBannerHost.innerHTML = `
          <div class="nadi-glass px-4 py-3.5 rounded-2xl border-l-4 border-indigo-600 flex items-center justify-between flex-wrap gap-2.5 bg-gradient-to-r from-indigo-50/85 via-white/95 to-sky-50/80">
            <div class="flex items-center gap-3 flex-wrap">
              <span class="px-3 py-1 rounded-full font-mono font-bold text-xs sm:text-sm bg-indigo-600 text-white tabular-nums shadow-xs">
                Step ${currentStepIdx + 1} of ${dryRunSteps.length}
              </span>
              <span class="text-xs sm:text-sm font-mono text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200 font-semibold">
                Line ${escapeHtml(activeStep.activeLine)}
              </span>
              <span class="text-[15.5px] sm:text-[16.5px] text-slate-900 font-semibold leading-snug">
                ${escapeHtml(activeStep.explanation)}
              </span>
            </div>
            <span class="text-xs sm:text-[13px] text-indigo-700 font-semibold">
              Visualizer synced with execution
            </span>
          </div>
        `;
      } else {
        stepBannerHost.innerHTML = '';
      }
    }

    // 4. Interactive Scanner Prompt
    const promptHost = container.querySelector('#practice-scanner-prompt-host');
    if (promptHost) {
      if (waitingInputPrompt) {
        const existingInput = promptHost.querySelector('#practice-interactive-input');
        if (!existingInput) {
          promptHost.innerHTML = `
            <form
              id="practice-interactive-form"
              class="px-4 py-3.5 rounded-2xl bg-amber-50/95 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
            >
              <div class="flex items-center gap-2 text-sm text-amber-900 font-mono">
                ${icon('Keyboard', 'w-4.5 h-4.5 text-amber-600 shrink-0')}
                <span>
                  <strong class="font-sans">Program Paused for Input:</strong>
                  <span id="practice-prompt-label">${escapeHtml(waitingInputPrompt.label)}</span>
                </span>
              </div>
              <div class="flex items-center gap-2 w-full sm:w-auto">
                <input
                  id="practice-interactive-input"
                  type="text"
                  value="${escapeHtml(interactiveInputVal)}"
                  placeholder="Enter ${escapeHtml(waitingInputPrompt.expectedType)}..."
                  class="flex-1 sm:w-56 bg-white border border-amber-300 rounded-xl px-3.5 py-2 text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  class="nadi-btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  ${icon('Send', 'w-3.5 h-3.5')}
                  <span>Submit &amp; Resume</span>
                </button>
              </div>
            </form>
          `;
          const inp = promptHost.querySelector('#practice-interactive-input');
          inp?.focus();
          inp?.addEventListener('input', (e) => {
            interactiveInputVal = e.target.value;
          });
          promptHost
            .querySelector('#practice-interactive-form')
            ?.addEventListener('submit', handleSubmitInteractiveInput);
        } else {
          const lbl = promptHost.querySelector('#practice-prompt-label');
          if (lbl) lbl.textContent = waitingInputPrompt.label;
          existingInput.placeholder = `Enter ${waitingInputPrompt.expectedType}...`;
          if (existingInput.value !== interactiveInputVal) {
            existingInput.value = interactiveInputVal;
          }
          existingInput.focus();
        }
      } else {
        promptHost.innerHTML = '';
      }
    }

    // 5. Editor header + stdin placeholder + Console Output
    const fileNameEl = container.querySelector('#practice-editor-filename');
    if (fileNameEl) fileNameEl.textContent = activeLangMeta.fileName;

    const lineCountEl = container.querySelector('#practice-editor-line-count');
    if (lineCountEl) {
      const code = getCurrentCode();
      lineCountEl.textContent = code.trim() ? `(${code.split('\n').length} lines)` : '(Blank Editor)';
    }

    const activeLineBadge = container.querySelector('#practice-active-line-badge');
    if (activeLineBadge) {
      if (activeStep) {
        activeLineBadge.classList.remove('hidden');
        activeLineBadge.textContent = `Line ${activeStep.activeLine}`;
      } else {
        activeLineBadge.classList.add('hidden');
      }
    }

    const langSelect = container.querySelector('#practice-language-selector');
    if (langSelect && langSelect.value !== language) {
      langSelect.value = language;
    }

    const stdinTextarea = container.querySelector('#practice-stdin-textarea');
    if (stdinTextarea) {
      stdinTextarea.placeholder = activeLangMeta.stdinPlaceholder;
      if (stdinTextarea.value !== inputVal && document.activeElement !== stdinTextarea) {
        stdinTextarea.value = inputVal;
      }
    }

    const consoleIcon = container.querySelector('#practice-console-icon');
    if (consoleIcon) {
      consoleIcon.innerHTML = icon(
        'Terminal',
        `w-3.5 h-3.5 ${errorMsg ? 'text-rose-600' : 'text-emerald-600'}`
      );
    }

    const clearConsoleBtn = container.querySelector('#practice-clear-console-btn');
    if (clearConsoleBtn) {
      clearConsoleBtn.classList.toggle('hidden', !(consoleOutput || activeStep?.outputSoFar));
    }

    const consolePre = container.querySelector('#practice-console-output');
    if (consolePre) {
      consolePre.className = `flex-1 min-h-0 w-full bg-slate-50/95 p-2.5 rounded-xl border font-mono text-[14.5px] sm:text-[15px] overflow-auto whitespace-pre-wrap leading-relaxed ${
        errorMsg ? 'border-rose-200 text-rose-700' : 'border-indigo-200/80 text-emerald-800'
      }`;
      const textToShow = activeStep ? activeStep.outputSoFar : consoleOutput;
      if (textToShow) {
        consolePre.textContent = textToShow;
      } else {
        consolePre.innerHTML = `<span class="text-slate-400 font-sans text-sm">${
          activeStep
            ? 'Step forward to trace program output...'
            : 'Console output will appear here after Run or during Dry Run.'
        }</span>`;
      }
    }

    // 6. Right Panel Tabs & Content
    const tabVisualBtn = container.querySelector('#practice-tab-visual');
    const tabVarsBtn = container.querySelector('#practice-tab-variables');
    const tabStackBtn = container.querySelector('#practice-tab-stack');

    if (tabVisualBtn) {
      tabVisualBtn.className = `px-3.5 py-1.5 rounded-xl font-semibold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
        activeTab === 'visual'
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/80'
      }`;
      tabVisualBtn.innerHTML = `${icon('Layers', 'w-4 h-4 shrink-0')}<span>${
        isNormalMode() ? 'Execution Flow' : 'Visualizer'
      }</span>`;
    }

    if (tabVarsBtn) {
      tabVarsBtn.className = `px-3.5 py-1.5 rounded-xl font-semibold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
        activeTab === 'variables'
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/80'
      }`;
      tabVarsBtn.innerHTML = `${icon('Terminal', 'w-4 h-4 shrink-0')}<span>Variables</span>${
        activeStep
          ? `<span class="text-xs font-mono tabular-nums ${
              activeTab === 'variables' ? 'text-indigo-100' : 'text-indigo-700'
            }">(${Object.keys(activeStep.variables || {}).length})</span>`
          : ''
      }`;
    }

    if (tabStackBtn) {
      tabStackBtn.className = `px-3.5 py-1.5 rounded-xl font-semibold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
        activeTab === 'stack'
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/80'
      }`;
    }

    const panelSubtitle = container.querySelector('#practice-right-subtitle');
    if (panelSubtitle) {
      panelSubtitle.textContent = isNormalMode() ? 'Normal Code Tracer' : 'Synced Visualizer';
    }

    const rightPanelBody = container.querySelector('#practice-right-panel-body');
    if (rightPanelBody) {
      if (isNormalMode()) {
        renderNormalCodePanel(rightPanelBody, {
          activeTab,
          dryRunSteps,
          currentStepIdx,
          waitingPrompt: waitingInputPrompt
        });
      } else if (activeTab === 'visual') {
        let visHost = rightPanelBody.querySelector('#practice-ds-vis-host');
        if (!visHost) {
          rightPanelBody.innerHTML = `
            <div class="w-full h-full min-h-[360px] flex items-center justify-center">
              <div id="practice-ds-vis-host" class="w-full h-full"></div>
            </div>
          `;
          visHost = rightPanelBody.querySelector('#practice-ds-vis-host');
        }
        renderDSVisualizer(visHost, currentVisualState);
      } else if (activeTab === 'variables') {
        const varEntries = activeStep ? Object.entries(activeStep.variables || {}) : [];
        rightPanelBody.innerHTML = `
          <div class="w-full h-full p-3 font-mono text-sm sm:text-[15px]">
            ${
              activeStep && varEntries.length > 0
                ? `
              <div class="rounded-2xl border border-indigo-200/80 bg-white/90 overflow-hidden shadow-xs">
                <div class="grid grid-cols-12 px-4 py-3 bg-indigo-50/80 border-b border-indigo-100 font-semibold text-slate-700 text-xs sm:text-sm font-sans">
                  <div class="col-span-4">Variable Name</div>
                  <div class="col-span-8">Evaluated Runtime Value</div>
                </div>
                <div class="divide-y divide-indigo-50">
                  ${varEntries
                    .map(
                      ([name, val]) => `
                    <div class="grid grid-cols-12 px-4 py-3 items-center hover:bg-indigo-50/40 transition-colors">
                      <div class="col-span-4 text-indigo-800 font-bold">${escapeHtml(name)}</div>
                      <div class="col-span-8 text-emerald-800 font-semibold break-all">${escapeHtml(val)}</div>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>
            `
                : `
              <div class="h-full flex items-center justify-center text-sm sm:text-base text-slate-500 font-sans">
                Start a dry run to inspect live variable values at each step.
              </div>
            `
            }
          </div>
        `;
      } else if (activeTab === 'stack') {
        const callStack = activeStep?.callStack || [];
        rightPanelBody.innerHTML = `
          <div class="w-full h-full p-4 font-mono text-sm sm:text-[15px] space-y-3">
            <div class="text-sm text-slate-700 font-sans font-semibold">
              Active Call Stack Frame
            </div>
            ${
              activeStep
                ? `
              <div class="space-y-2.5">
                ${callStack
                  .map(
                    (frame, idx) => `
                  <div class="p-3.5 rounded-xl bg-white/90 border border-indigo-200 text-indigo-950 flex items-center justify-between shadow-2xs">
                    <span class="font-bold">${escapeHtml(frame)}</span>
                    <span class="text-xs font-sans font-semibold text-indigo-800 bg-indigo-50 px-3 py-1 rounded-lg">
                      Frame #${idx + 1}
                    </span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : `
              <div class="text-slate-500 font-sans text-sm sm:text-base">
                No active execution frame. Press Dry Run to trace stack execution.
              </div>
            `
            }
          </div>
        `;
      }
    }

    // 7. Bottom Dry-Run Controls
    const prevBtn = container.querySelector('#practice-prev-btn');
    if (prevBtn) prevBtn.disabled = dryRunSteps.length === 0 || currentStepIdx === 0;

    const nextBtn = container.querySelector('#practice-next-btn');
    if (nextBtn) {
      nextBtn.disabled =
        dryRunSteps.length === 0 || isDryRunCompleted || Boolean(waitingInputPrompt);
    }

    const resetBtn = container.querySelector('#practice-reset-btn');
    if (resetBtn) resetBtn.disabled = dryRunSteps.length === 0;

    const stepCurEl = container.querySelector('#practice-step-cur');
    const stepTotalEl = container.querySelector('#practice-step-total');
    if (stepCurEl) stepCurEl.textContent = String(dryRunSteps.length > 0 ? currentStepIdx + 1 : 0);
    if (stepTotalEl) stepTotalEl.textContent = String(dryRunSteps.length);

    const statusFooterEl = container.querySelector('#practice-bottom-status');
    if (statusFooterEl) {
      if (dryRunSteps.length === 0) {
        statusFooterEl.innerHTML =
          '<span class="text-slate-600">Click <strong class="text-indigo-700">Dry Run</strong> to begin trace</span>';
      } else if (isDryRunCompleted && waitingInputPrompt) {
        statusFooterEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-amber-800 font-semibold">${icon('Keyboard', 'w-4 h-4')}<span>Waiting for Input</span></span>`;
      } else if (isDryRunCompleted) {
        statusFooterEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">${icon('CheckCircle2', 'w-4 h-4')}<span>Dry Run Completed</span></span>`;
      } else {
        statusFooterEl.innerHTML =
          '<span class="text-slate-700 font-medium">Press <kbd class="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 font-mono text-indigo-800 text-[11px]">Space</kbd> for Next Step</span>';
      }
    }
  };

  const renderAll = () => {
    if (!practiceTarget) {
      disposeEditor();
      container.innerHTML = `
        <div class="flex-1 w-full max-w-[1440px] mx-auto text-slate-900 p-4 sm:p-6 flex flex-col gap-5">
          <div
            id="practice-normal-banner"
            class="nadi-glass-card group relative rounded-3xl p-5 sm:px-6 sm:py-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden"
          >
            <svg
              class="absolute inset-0 w-full h-full pointer-events-none opacity-75"
              viewBox="0 0 900 180"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="normalBannerWave" x1="250" y1="0" x2="900" y2="180" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#e0e7ff" stop-opacity="0" />
                  <stop offset="55%" stop-color="#c7d2fe" stop-opacity="0.45" />
                  <stop offset="100%" stop-color="#ddd6fe" stop-opacity="0.55" />
                </linearGradient>
              </defs>
              <path
                d="M360,180 C490,90 610,145 735,62 C815,12 865,24 900,8 L900,180 Z"
                fill="url(#normalBannerWave)"
              />
              <path
                d="M520,180 C645,112 750,152 900,72 L900,180 Z"
                fill="rgba(186,230,253,0.32)"
              />
            </svg>
            <div class="flex items-start sm:items-center gap-4 relative z-10">
              <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-100 to-indigo-100 border border-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-sm">
                ${icon('Code2', 'w-6 h-6 text-indigo-600')}
              </div>
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <h2 class="text-[22px] sm:text-[24px] font-extrabold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    Normal Code
                  </h2>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100/90 text-sky-800 border border-sky-200/80">
                    General
                  </span>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100/90 text-indigo-800 border border-indigo-200/80">
                    Java · Python · C++ · C
                  </span>
                </div>
                <p class="text-[15px] sm:text-[16px] text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
                  Practice general-purpose programs in
                  <strong class="text-slate-800">Java, Python, C++, or C</strong> with real code execution, functions, arrays, loops, and custom
                  <code class="text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded font-mono text-sm">stdin</code> input.
                </p>
              </div>
            </div>

            <button
              type="button"
              id="practice-open-normal-btn"
              class="nadi-btn-primary px-5 py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap relative z-10"
            >
              <span>Open Normal Code</span>
              ${icon('ArrowRight', 'w-4 h-4 group-hover:translate-x-0.5 transition-transform')}
            </button>
          </div>

          <div id="practice-ds-catalog-host"></div>
        </div>
      `;

      container.querySelector('#practice-normal-banner')?.addEventListener('click', () => {
        handleSelectTarget('normal');
      });
      container.querySelector('#practice-open-normal-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        handleSelectTarget('normal');
      });

      const catalogHost = container.querySelector('#practice-ds-catalog-host');
      if (catalogHost) {
        mountDSCatalogGrid(catalogHost, {
          mode: 'practice',
          title: 'Select Data Structure to Practice',
          subtitle:
            'Select a data structure to open the integrated code compiler and synchronized live dry-run visualizer.',
          onSelectDS: (id) => handleSelectTarget(id)
        });
      }
      return;
    }

    container.innerHTML = `
      <div class="flex-1 w-full max-w-[1680px] mx-auto text-slate-900 p-3 sm:p-4 lg:p-5 flex flex-col gap-3 min-h-[calc(100dvh-110px)]">
        <!-- 1. TOP TOOLBAR -->
        <div class="nadi-glass rounded-2xl p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              id="practice-change-mode-btn"
              class="nadi-btn-secondary flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
              title="Return to Practice mode selection"
            >
              ${icon('ArrowLeft', 'w-4 h-4 text-indigo-600 nadi-icon-arrow-left')}
              <span id="practice-change-mode-label"></span>
            </button>

            <div class="h-5 w-px bg-indigo-100 hidden sm:block"></div>

            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs sm:text-sm text-slate-600 font-medium hidden md:inline">Mode:</span>
              <div class="relative">
                <select
                  id="practice-mode-select"
                  class="nadi-select bg-white/95 text-indigo-800 font-mono border border-indigo-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm appearance-none pr-8 cursor-pointer font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/80 shadow-2xs"
                >
                  <option value="normal">Normal Code (General)</option>
                  ${DATA_STRUCTURES_CATALOG.map(
                    (ds) =>
                      `<option value="${escapeHtml(ds.id)}">${escapeHtml(ds.name)} (${escapeHtml(ds.badge)})</option>`
                  ).join('')}
                </select>
                ${icon('ChevronDown', 'w-4 h-4 text-indigo-600 absolute right-2.5 top-2.5 pointer-events-none')}
              </div>
              <span id="practice-mode-subtitle"></span>
            </div>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              id="practice-starter-btn"
              class="nadi-btn-secondary flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              ${icon('FileCode', 'w-4 h-4 text-indigo-600')}
              <span class="hidden sm:inline">Starter</span>
            </button>

            <button
              type="button"
              id="practice-saved-btn"
              class="nadi-btn-secondary flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
              title="Saved Snippets & Run History (SQLite)"
            >
              ${icon('Database', 'w-4 h-4 text-indigo-600')}
              <span class="hidden sm:inline">Saved</span>
            </button>

            <button
              type="button"
              id="practice-clear-code-btn"
              class="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
              title="Clear Editor"
              aria-label="Clear Editor"
            >
              ${icon('Trash2', 'w-4 h-4')}
            </button>

            <div class="h-5 w-px bg-indigo-100 hidden sm:block"></div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                id="practice-run-btn"
                class="nadi-btn-secondary px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
              ></button>

              <button
                type="button"
                id="practice-dry-run-btn"
                class="nadi-btn-primary px-4.5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
              >
                ${icon('Zap', 'w-4 h-4 fill-current')}
                <span>Dry Run</span>
              </button>
            </div>
          </div>
        </div>

        <div id="practice-error-banner-host"></div>
        <div id="practice-step-banner-host"></div>
        <div id="practice-scanner-prompt-host"></div>

        <!-- 4. MAIN INTEGRATED SPLIT-SCREEN WORKSPACE -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-w-0">
          <!-- LEFT PANEL: CODE COMPILER -->
          <div class="lg:col-span-6 nadi-glass rounded-2xl flex flex-col overflow-hidden">
            <div class="flex items-center justify-between gap-2 px-4 py-2.5 bg-white/75 border-b border-indigo-100 text-xs sm:text-sm flex-wrap">
              <div class="flex items-center gap-2 text-indigo-700 font-mono font-semibold">
                ${icon('Code2', 'w-4 h-4 text-indigo-600 shrink-0')}
                <span id="practice-editor-filename"></span>
                <span id="practice-editor-line-count" class="text-xs text-slate-500 font-normal hidden sm:inline tabular-nums"></span>
              </div>

              <div class="flex items-center gap-2.5">
                <span id="practice-active-line-badge" class="hidden text-xs text-indigo-800 font-mono bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200 tabular-nums font-bold"></span>

                <div class="relative flex items-center">
                  <label for="practice-language-selector" class="sr-only">Programming Language</label>
                  <select
                    id="practice-language-selector"
                    aria-label="Programming Language"
                    class="nadi-select bg-white/95 text-indigo-900 font-sans font-semibold border border-indigo-200/90 rounded-xl px-3 py-1.5 pr-8 text-xs sm:text-sm appearance-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/80 shadow-2xs"
                  >
                    ${LANGUAGE_LIST.map(
                      (langId) => `<option value="${langId}">${LANGUAGE_META[langId].label}</option>`
                    ).join('')}
                  </select>
                  ${icon('ChevronDown', 'w-3.5 h-3.5 text-indigo-600 absolute right-2.5 pointer-events-none')}
                </div>
              </div>
            </div>

            <div id="practice-monaco-host" class="w-full h-[290px] sm:h-[340px] lg:h-[400px] bg-[#fcfdff]"></div>

            <div class="grid grid-cols-1 sm:grid-cols-2 border-t border-indigo-100 bg-white/70 min-h-[260px] sm:min-h-0 sm:h-48">
              <div class="flex flex-col min-h-0 border-b sm:border-b-0 sm:border-r border-indigo-100 p-3 h-32 sm:h-auto">
                <div class="text-xs font-sans text-slate-700 mb-1.5 flex items-center gap-1.5 font-semibold shrink-0">
                  ${icon('Terminal', 'w-3.5 h-3.5 text-indigo-600')}
                  <span>Custom Input / stdin</span>
                </div>
                <textarea
                  id="practice-stdin-textarea"
                  class="flex-1 min-h-0 w-full bg-white/95 text-[14.5px] sm:text-[15px] font-mono text-slate-800 p-2.5 rounded-xl border border-indigo-200/80 resize-none focus:outline-none focus:border-indigo-500 placeholder-slate-400 leading-relaxed"
                ></textarea>
              </div>

              <div class="flex flex-col min-h-0 p-3 bg-white/60 h-36 sm:h-auto">
                <div class="text-xs font-sans text-slate-700 mb-1.5 flex items-center justify-between font-semibold shrink-0">
                  <div class="flex items-center gap-1.5">
                    <span id="practice-console-icon"></span>
                    <span>Program Console Output</span>
                  </div>
                  <button
                    type="button"
                    id="practice-clear-console-btn"
                    class="hidden text-xs text-slate-600 hover:text-indigo-700 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <pre id="practice-console-output"></pre>
              </div>
            </div>
          </div>

          <!-- RIGHT PANEL: VISUALIZER & MEMORY INSPECTORS -->
          <div class="lg:col-span-6 nadi-glass rounded-2xl flex flex-col justify-between overflow-hidden min-h-[430px] sm:min-h-[500px]">
            <div class="flex items-center justify-between px-4 pt-3 pb-2.5 border-b border-indigo-100 bg-white/75 overflow-x-auto gap-2">
              <div class="flex items-center gap-1.5">
                <button type="button" id="practice-tab-visual"></button>
                <button type="button" id="practice-tab-variables"></button>
                <button type="button" id="practice-tab-stack">
                  ${icon('Sliders', 'w-4 h-4 shrink-0')}
                  <span>Call Stack</span>
                </button>
              </div>

              <span id="practice-right-subtitle" class="text-xs font-medium text-indigo-700 hidden md:inline shrink-0"></span>
            </div>

            <div id="practice-right-panel-body" class="flex-1 w-full overflow-auto bg-white/45 relative flex flex-col p-3"></div>

            <div class="p-3.5 bg-white/80 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm">
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  id="practice-prev-btn"
                  class="nadi-btn-secondary px-3.5 py-2 rounded-xl cursor-pointer flex items-center gap-1 font-semibold text-xs sm:text-sm whitespace-nowrap"
                  title="Previous Step (Left Arrow ←)"
                >
                  ${icon('ChevronLeft', 'w-4 h-4 text-indigo-600 nadi-icon-arrow-left')}
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  id="practice-next-btn"
                  class="nadi-btn-primary px-4.5 py-2 rounded-xl cursor-pointer flex items-center gap-1 font-semibold text-xs sm:text-sm whitespace-nowrap"
                  title="Next Step (Spacebar or Right Arrow →)"
                >
                  <span>Next Step</span>
                  ${icon('ChevronRight', 'w-4 h-4 nadi-icon-arrow-right')}
                </button>

                <button
                  type="button"
                  id="practice-reset-btn"
                  class="nadi-btn-secondary px-3.5 py-2 rounded-xl cursor-pointer flex items-center gap-1 font-medium text-xs sm:text-sm whitespace-nowrap"
                  title="Reset Dry Run (R)"
                >
                  ${icon('RotateCcw', 'w-3.5 h-3.5 text-slate-600 nadi-icon-reset')}
                  <span class="hidden sm:inline">Reset</span>
                </button>
              </div>

              <div class="font-mono text-xs sm:text-sm text-slate-700 flex items-center gap-1.5 bg-white/95 px-3.5 py-2 rounded-xl border border-indigo-200/80 tabular-nums shrink-0">
                <span class="text-slate-500">Step:</span>
                <span id="practice-step-cur" class="text-indigo-800 font-bold">0</span>
                <span class="text-slate-400">/</span>
                <span id="practice-step-total" class="text-slate-900 font-semibold">0</span>
              </div>

              <div id="practice-bottom-status" class="flex items-center gap-2 text-xs sm:text-sm"></div>
            </div>
          </div>
        </div>
        <div id="practice-library-modal-host"></div>
      </div>
    `;

    const loadLibraryData = async () => {
      if (!getAuthState().isAuthenticated) return;
      libraryLoading = true;
      libraryError = null;
      renderLibraryModal();
      const [snipRes, histRes] = await Promise.all([
        fetchSnippets(),
        fetchExecutionHistory(20)
      ]);
      if (destroyed) return;
      libraryLoading = false;
      if (snipRes.ok) savedSnippets = snipRes.data?.snippets || [];
      else libraryError = snipRes.error;
      if (histRes.ok) executionHistory = histRes.data?.history || [];
      renderLibraryModal();
    };

    const renderLibraryModal = () => {
      const host = container.querySelector('#practice-library-modal-host');
      if (!host) return;
      if (!showLibraryModal) {
        host.innerHTML = '';
        return;
      }

      const { isAuthenticated, user } = getAuthState();
      host.innerHTML = `
        <div id="practice-lib-backdrop" class="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div id="practice-lib-card" class="nadi-glass rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-white">
            <div class="px-5 py-4 border-b border-indigo-100 bg-white/85 flex items-center justify-between gap-3 shrink-0">
              <div class="flex items-center gap-2.5 min-w-0">
                ${icon('Database', 'w-5 h-5 text-indigo-600 shrink-0')}
                <div>
                  <h3 class="text-base font-extrabold text-slate-900">Workspace Snippets &amp; History</h3>
                  <p class="text-xs text-slate-500">
                    ${isAuthenticated ? `Synced to SQLite for ${escapeHtml(user.display_name || user.email)}` : 'Sign in to save code & inspect run history'}
                  </p>
                </div>
              </div>
              <button type="button" id="practice-lib-close" class="text-slate-500 hover:text-slate-800 p-1.5 rounded-lg hover:bg-indigo-50 cursor-pointer" aria-label="Close">
                ${icon('X', 'w-4.5 h-4.5')}
              </button>
            </div>

            ${
              !isAuthenticated
                ? `
              <div class="p-6 text-center space-y-4 bg-white/75">
                <p class="text-sm text-slate-700 leading-relaxed max-w-md mx-auto">
                  Sign in or create a free NADI Workspace account to save custom code snippets and track your Java, Python, C++, and C run history in SQLite.
                </p>
                <button type="button" id="practice-lib-open-auth" class="nadi-btn-primary px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5">
                  <span>Open Workspace Sign In</span>
                  ${icon('ArrowRight', 'w-4 h-4')}
                </button>
              </div>
            `
                : `
              <div class="px-5 py-2.5 bg-white/70 border-b border-indigo-100 flex items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-1.5">
                  <button type="button" id="practice-lib-tab-snippets" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${libraryTab === 'snippets' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-indigo-50'}">
                    Saved Snippets (${savedSnippets.length})
                  </button>
                  <button type="button" id="practice-lib-tab-history" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${libraryTab === 'history' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-indigo-50'}">
                    Run History (${executionHistory.length})
                  </button>
                </div>
                ${
                  libraryTab === 'history' && executionHistory.length > 0
                    ? `<button type="button" id="practice-lib-clear-history" class="text-xs font-semibold text-rose-600 hover:text-rose-800 px-2.5 py-1 rounded-lg hover:bg-rose-50 cursor-pointer">Clear History</button>`
                    : ''
                }
              </div>

              <div class="p-5 overflow-y-auto flex-1 space-y-4 bg-white/65">
                ${libraryError ? `<div class="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2.5 rounded-xl">${escapeHtml(libraryError)}</div>` : ''}
                ${libraryNotice ? `<div class="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3.5 py-2.5 rounded-xl">${escapeHtml(libraryNotice)}</div>` : ''}

                ${
                  libraryTab === 'snippets'
                    ? `
                  <form id="practice-save-snippet-form" class="flex flex-col sm:flex-row gap-2">
                    <input
                      id="practice-snippet-title-input"
                      type="text"
                      required
                      maxlength="100"
                      value="${escapeHtml(snippetTitleInput)}"
                      placeholder="Snippet title (e.g., Custom Stack Reverse)..."
                      class="flex-1 bg-white/95 border border-indigo-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    />
                    <button type="submit" class="nadi-btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap">
                      Save Current (${escapeHtml(LANGUAGE_META[language].label)})
                    </button>
                  </form>

                  ${
                    libraryLoading
                      ? `<div class="py-8 text-center text-xs text-slate-500 font-mono">Loading saved snippets...</div>`
                      : savedSnippets.length === 0
                      ? `<div class="py-8 text-center text-xs sm:text-sm text-slate-500">No saved snippets yet. Save your current editor code above.</div>`
                      : `<div class="space-y-2.5">${savedSnippets
                          .map(
                            (snip) => `
                        <div class="bg-white/90 border border-indigo-100 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                          <div class="min-w-0">
                            <div class="flex items-center gap-2 flex-wrap">
                              <span class="text-sm font-bold text-slate-900 truncate">${escapeHtml(snip.title)}</span>
                              <span class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">${escapeHtml(snip.language.toUpperCase())}</span>
                              <span class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-100">${escapeHtml(snip.target_ds)}</span>
                            </div>
                            <div class="text-xs text-slate-500 font-mono truncate mt-1">${escapeHtml(snip.code.slice(0, 90))}</div>
                          </div>
                          <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" data-load-snippet="${snip.id}" class="nadi-btn-secondary px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer">Load</button>
                            <button type="button" data-delete-snippet="${snip.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer" aria-label="Delete snippet">${icon('Trash2', 'w-4 h-4')}</button>
                          </div>
                        </div>
                      `
                          )
                          .join('')}</div>`
                  }
                `
                    : `
                  ${
                    libraryLoading
                      ? `<div class="py-8 text-center text-xs text-slate-500 font-mono">Loading run history...</div>`
                      : executionHistory.length === 0
                      ? `<div class="py-8 text-center text-xs sm:text-sm text-slate-500">No execution runs recorded yet. Run or Dry Run code to log history.</div>`
                      : `<div class="space-y-2">${executionHistory
                          .map(
                            (entry) => `
                        <div class="bg-white/90 border border-indigo-100 rounded-2xl p-3 flex items-center justify-between gap-3">
                          <div class="min-w-0">
                            <div class="flex items-center gap-2 flex-wrap text-xs">
                              <span class="font-bold uppercase font-mono ${entry.status === 'completed' ? 'text-emerald-700' : 'text-rose-700'}">${escapeHtml(entry.status)}</span>
                              <span class="font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">${escapeHtml(entry.language.toUpperCase())}</span>
                              <span class="font-mono text-slate-600">${escapeHtml(entry.target_ds)} · ${escapeHtml(entry.mode)}</span>
                              <span class="font-mono text-slate-400">${escapeHtml(entry.execution_ms)}ms</span>
                            </div>
                            ${
                              entry.output_preview || entry.error_message
                                ? `<div class="text-xs font-mono text-slate-600 truncate mt-1">${escapeHtml(entry.error_message || entry.output_preview)}</div>`
                                : ''
                            }
                          </div>
                          <span class="text-[11px] text-slate-400 font-mono shrink-0">${escapeHtml(String(entry.created_at).slice(11, 19))} UTC</span>
                        </div>
                      `
                          )
                          .join('')}</div>`
                  }
                `
                }
              </div>
            `
            }
          </div>
        </div>
      `;

      host.querySelector('#practice-lib-backdrop')?.addEventListener('click', () => {
        showLibraryModal = false;
        renderLibraryModal();
      });
      host.querySelector('#practice-lib-card')?.addEventListener('click', (e) => e.stopPropagation());
      host.querySelector('#practice-lib-close')?.addEventListener('click', () => {
        showLibraryModal = false;
        renderLibraryModal();
      });
      host.querySelector('#practice-lib-open-auth')?.addEventListener('click', () => {
        showLibraryModal = false;
        renderLibraryModal();
        window.dispatchEvent(new CustomEvent('nadi-open-auth', { detail: { mode: 'login' } }));
      });
      host.querySelector('#practice-lib-tab-snippets')?.addEventListener('click', () => {
        libraryTab = 'snippets';
        renderLibraryModal();
      });
      host.querySelector('#practice-lib-tab-history')?.addEventListener('click', () => {
        libraryTab = 'history';
        renderLibraryModal();
      });
      host.querySelector('#practice-lib-clear-history')?.addEventListener('click', async () => {
        await clearExecutionHistory();
        executionHistory = [];
        renderLibraryModal();
      });
      host.querySelector('#practice-snippet-title-input')?.addEventListener('input', (e) => {
        snippetTitleInput = e.target.value;
      });
      host.querySelector('#practice-save-snippet-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        libraryError = null;
        libraryNotice = null;
        const codeToSave = getCurrentCode();
        if (!codeToSave.trim()) {
          libraryError = 'Editor is empty. Write code before saving.';
          renderLibraryModal();
          return;
        }
        const res = await createSnippet({
          title: snippetTitleInput.trim(),
          targetDs: practiceTarget || 'normal',
          language,
          code: codeToSave,
          stdinText: inputVal
        });
        if (!res.ok) {
          libraryError = res.error || 'Failed to save snippet.';
          renderLibraryModal();
          return;
        }
        snippetTitleInput = '';
        libraryNotice = 'Snippet saved to SQLite database.';
        await loadLibraryData();
      });
      host.querySelectorAll('[data-load-snippet]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.getAttribute('data-load-snippet'));
          const snip = savedSnippets.find((s) => s.id === id);
          if (!snip) return;
          if (snip.target_ds && snip.target_ds !== practiceTarget) {
            practiceTarget = snip.target_ds;
            window.location.hash = `#practice/${snip.target_ds}`;
          }
          language = snip.language;
          codeByLang[language] = snip.code;
          editedByLang[language] = true;
          inputVal = snip.stdin_text || '';
          dryRunSteps = [];
          currentStepIdx = 0;
          runVisualState = null;
          consoleOutput = '';
          errorMsg = null;
          showLibraryModal = false;
          renderLibraryModal();
          syncEditorContentAndLang();
          updatePlaygroundUI();
        });
      });
      host.querySelectorAll('[data-delete-snippet]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.getAttribute('data-delete-snippet'));
          const res = await deleteSnippet(id);
          if (res.ok) {
            savedSnippets = savedSnippets.filter((s) => s.id !== id);
            renderLibraryModal();
          }
        });
      });
    };

    container.querySelector('#practice-change-mode-btn')?.addEventListener('click', handleChangeDS);
    container.querySelector('#practice-mode-select')?.addEventListener('change', (e) => {
      handleSelectTarget(e.target.value);
    });
    container.querySelector('#practice-starter-btn')?.addEventListener('click', handleInsertExampleSnippet);
    container.querySelector('#practice-saved-btn')?.addEventListener('click', () => {
      libraryError = null;
      libraryNotice = null;
      showLibraryModal = true;
      renderLibraryModal();
      if (getAuthState().isAuthenticated) {
        loadLibraryData();
      }
    });
    container.querySelector('#practice-clear-code-btn')?.addEventListener('click', handleClearCode);
    container.querySelector('#practice-run-btn')?.addEventListener('click', handleRunCode);
    container.querySelector('#practice-dry-run-btn')?.addEventListener('click', handleStartDryRun);

    container.querySelector('#practice-language-selector')?.addEventListener('change', (e) => {
      handleLanguageChange(e.target.value);
    });

    container.querySelector('#practice-stdin-textarea')?.addEventListener('input', (e) => {
      inputVal = e.target.value;
    });
    container.querySelector('#practice-clear-console-btn')?.addEventListener('click', () => {
      consoleOutput = '';
      updatePlaygroundUI();
    });

    container.querySelector('#practice-tab-visual')?.addEventListener('click', () => {
      activeTab = 'visual';
      updatePlaygroundUI();
    });
    container.querySelector('#practice-tab-variables')?.addEventListener('click', () => {
      activeTab = 'variables';
      updatePlaygroundUI();
    });
    container.querySelector('#practice-tab-stack')?.addEventListener('click', () => {
      activeTab = 'stack';
      updatePlaygroundUI();
    });

    container.querySelector('#practice-prev-btn')?.addEventListener('click', stepBackward);
    container.querySelector('#practice-next-btn')?.addEventListener('click', stepForward);
    container.querySelector('#practice-reset-btn')?.addEventListener('click', resetSteps);

    updatePlaygroundUI();

    const monacoHost = container.querySelector('#practice-monaco-host');
    initMonacoIntoHost(monacoHost);
  };

  const handleHashChange = () => {
    const target = getInitialTargetFromHash();
    if (target && target !== practiceTarget) {
      resetPracticeToCleanState(target);
    } else if (!target && practiceTarget !== null) {
      disposeEditor();
      practiceTarget = null;
      normalVmState = null;
      waitingInputPrompt = null;
      renderAll();
    }
  };

  const handleKeyDown = (e) => {
    if (e.repeat) return;
    if (showLibraryModal) {
      if (e.key === 'Escape') {
        showLibraryModal = false;
        const host = container.querySelector('#practice-library-modal-host');
        if (host) host.innerHTML = '';
      }
      return;
    }

    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement) {
      const tagName = activeEl.tagName.toUpperCase();
      if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || activeEl.isContentEditable) {
        return;
      }
      if (activeEl.closest('.monaco-editor') || activeEl.classList.contains('inputarea')) {
        return;
      }
    }
    if (editorInstance?.hasTextFocus?.()) {
      return;
    }

    const isDryRunCompleted =
      dryRunSteps.length > 0 && currentStepIdx >= dryRunSteps.length - 1;

    if (e.code === 'Space' || e.key === ' ') {
      if (dryRunSteps.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        if (!isDryRunCompleted && !waitingInputPrompt) {
          stepForward();
        }
      }
    } else if (e.key === 'ArrowRight') {
      if (dryRunSteps.length > 0 && !isDryRunCompleted && !waitingInputPrompt) {
        e.preventDefault();
        e.stopPropagation();
        stepForward();
      }
    } else if (e.key === 'ArrowLeft') {
      if (dryRunSteps.length > 0 && currentStepIdx > 0) {
        e.preventDefault();
        e.stopPropagation();
        stepBackward();
      }
    } else if (e.key === 'r' || e.key === 'R' || e.key === 'Escape') {
      if (dryRunSteps.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        resetSteps();
      }
    }
  };

  const unsubscribeAuth = subscribeAuth(() => {
    if (showLibraryModal && getAuthState().isAuthenticated) {
      container.querySelector('#practice-saved-btn')?.click();
    }
  });

  window.addEventListener('hashchange', handleHashChange);
  window.addEventListener('keydown', handleKeyDown, true);

  renderAll();

  return {
    destroy() {
      destroyed = true;
      unsubscribeAuth();
      if (advanceTimer) clearTimeout(advanceTimer);
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('keydown', handleKeyDown, true);
      disposeEditor();
    }
  };
}
