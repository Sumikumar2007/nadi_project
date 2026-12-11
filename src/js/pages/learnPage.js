import { escapeHtml, copyTextToClipboard, isEditableElement } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { DS_ALGORITHMS } from '../data/dsAlgorithms.js';
import { DATA_STRUCTURES_CATALOG } from '../data/dsCatalog.js';
import { renderDSVisualizer } from '../components/visualizers/renderer.js';
import { mountDSCatalogGrid } from '../components/dsCatalogGrid.js';
import {
  getAuthState,
  fetchProgress,
  saveProgress,
  subscribeAuth
} from '../utils/apiClient.js';

const TOPIC_CATEGORIES = [
  'Searching',
  'Sorting',
  'Arrays',
  'Linked Lists',
  'Stack & Queue',
  'Trees & BST',
  'Graphs',
  'Recursion',
  'Strings',
  'Hashing',
  'Heaps & Tries',
  'DP, Greedy & Bits'
];

function getAlgorithmPrimaryTopic(algo) {
  if (
    algo.id === 'array-linear-search' ||
    algo.id === 'array-binary-search' ||
    algo.id === 'string-pattern-search' ||
    algo.id === 'string-kmp'
  ) {
    return 'Searching';
  }
  if (
    algo.id === 'array-bubble-sort' ||
    algo.id === 'array-selection-sort' ||
    algo.id === 'array-insertion-sort' ||
    algo.id === 'array-merge-sort' ||
    algo.id === 'array-quick-sort' ||
    algo.id === 'array-counting-sort' ||
    algo.id === 'heap-sort'
  ) {
    return 'Sorting';
  }
  if (algo.id.startsWith('recursion-') || algo.id.startsWith('backtracking-')) {
    return 'Recursion';
  }
  if (
    algo.id.startsWith('dp-') ||
    algo.id.startsWith('greedy-') ||
    algo.id === 'bit-manipulation'
  ) {
    return 'DP, Greedy & Bits';
  }
  if (algo.dsId === 'arrays') return 'Arrays';
  if (algo.dsId === 'linked-lists') return 'Linked Lists';
  if (algo.dsId === 'stacks' || algo.dsId === 'queues' || algo.dsId === 'circular-queues') {
    return 'Stack & Queue';
  }
  if (algo.dsId === 'binary-trees' || algo.dsId === 'bst') return 'Trees & BST';
  if (algo.dsId === 'graphs') return 'Graphs';
  if (algo.dsId === 'strings') return 'Strings';
  if (algo.dsId === 'hash-tables') return 'Hashing';
  return 'Heaps & Tries';
}

function matchesTopicCategory(algo, topic) {
  if (getAlgorithmPrimaryTopic(algo) === topic) return true;
  if (topic === 'Searching' && (algo.id === 'bst-search' || algo.id === 'trie-search')) {
    return true;
  }
  if (topic === 'Recursion' && (algo.id === 'tree-inorder' || algo.id === 'tree-preorder')) {
    return true;
  }
  if (topic === 'Heaps & Tries' && algo.id === 'heap-sort') {
    return true;
  }
  return false;
}

function formatVisualStateSummary(vs) {
  if (!vs) return 'Empty';
  switch (vs.type) {
    case 'array':
      return `[${vs.items.join(', ')}]`;
    case 'string':
      return `"${vs.text}"`;
    case 'linked-list':
      return vs.nodes.map((n) => n.val).join(' → ') || 'Empty list';
    case 'stack':
      return vs.items.length > 0 ? `[${vs.items.join(', ')}] (TOP=${vs.topIndex})` : 'Empty Stack';
    case 'queue':
      return `[${vs.slots.map((s) => (s === null ? '_' : s)).join(', ')}] (F=${vs.front}, R=${vs.rear})`;
    case 'hash-table':
      return `${vs.buckets.filter((b) => b.entries.length > 0).length} / ${vs.capacity} buckets occupied`;
    case 'tree':
      return vs.traversalResult && vs.traversalResult.length > 0
        ? `Output: [${vs.traversalResult.join(', ')}]`
        : `${Object.keys(vs.nodes).length} tree nodes`;
    case 'heap':
      return `${vs.heapType.toUpperCase()} Heap: [${vs.array.join(', ')}]`;
    case 'graph':
      return vs.traversalOrder && vs.traversalOrder.length > 0
        ? `Visited: [${vs.traversalOrder.join(' → ')}]`
        : `${vs.vertices.length} vertices, ${vs.edges.length} edges`;
    case 'trie':
      return vs.insertedWords && vs.insertedWords.length > 0
        ? `Words: [${vs.insertedWords.join(', ')}]`
        : 'Prefix Trie';
    default:
      return 'Active State';
  }
}

export function mountLearnPage(
  container,
  { selectedAlgorithmId, onSelectAlgorithm, onNavigate }
) {
  let viewMode = 'workspace';
  let selectedDsId = 'arrays';
  let currentAlgoId = 'array-bubble-sort';

  const applyInitialSelectedId = (algoId) => {
    if (!algoId) return;
    const match = DS_ALGORITHMS.find((a) => a.id === algoId);
    if (match) {
      selectedDsId = match.dsId;
      currentAlgoId = match.id;
      viewMode = 'workspace';
    } else if (algoId === 'bubble-sort') {
      selectedDsId = 'arrays';
      currentAlgoId = 'array-bubble-sort';
      viewMode = 'workspace';
    } else if (algoId === 'linear-search') {
      selectedDsId = 'arrays';
      currentAlgoId = 'array-linear-search';
      viewMode = 'workspace';
    }
  };

  applyInitialSelectedId(selectedAlgorithmId);

  let customInputText = '';
  let activeCustomInput = undefined;
  let showInputModal = false;

  let codeTab = 'source';
  let language = 'python';

  let isCodeExpanded = false;
  let copiedCode = false;
  let mobileAlgoDrawerOpen = false;
  let isAlgoPickerOpen = false;
  let algoSearchQuery = '';
  let selectedTopicFilter = 'All';

  let executionMode = 'dry-run';
  let isRunning = false;
  let runCompleted = false;
  let dryRunCompleted = false;
  let runSpeedMs = 650;

  let currentStepIndex = 0;
  let steps = [];
  let progressByAlgo = {};

  let isAdvancing = false;
  let advanceTimer = null;
  let spaceKeyDown = false;
  let runTimer = null;
  let copyTimer = null;
  let destroyed = false;

  const syncProgressForCurrentAlgo = (overrides = {}) => {
    if (!getAuthState().isAuthenticated) return;
    const algo = getCurrentAlgo();
    const existing = progressByAlgo[algo.id] || {};
    const nextPayload = {
      dsId: algo.dsId,
      status: overrides.status || existing.status || 'viewed',
      bookmarked:
        overrides.bookmarked !== undefined
          ? overrides.bookmarked
          : Boolean(existing.bookmarked),
      lastStepIndex:
        overrides.lastStepIndex !== undefined ? overrides.lastStepIndex : currentStepIndex
    };
    progressByAlgo[algo.id] = {
      ...existing,
      algorithm_id: algo.id,
      ds_id: algo.dsId,
      status: nextPayload.status,
      bookmarked: nextPayload.bookmarked,
      last_step_index: nextPayload.lastStepIndex
    };
    saveProgress(algo.id, nextPayload);
  };

  const loadUserProgress = async () => {
    if (!getAuthState().isAuthenticated) {
      progressByAlgo = {};
      updateDynamicWorkspaceUI();
      return;
    }
    const res = await fetchProgress();
    if (destroyed) return;
    if (res.ok && Array.isArray(res.data?.progress)) {
      const map = {};
      res.data.progress.forEach((p) => {
        map[p.algorithm_id] = p;
      });
      progressByAlgo = map;
      updateDynamicWorkspaceUI();
    }
  };

  const getCurrentDsMeta = () =>
    DATA_STRUCTURES_CATALOG.find((d) => d.id === selectedDsId) || DATA_STRUCTURES_CATALOG[0];

  const getStructureAlgos = () => DS_ALGORITHMS.filter((a) => a.dsId === selectedDsId);

  const getCurrentAlgo = () => {
    const structureAlgos = getStructureAlgos();
    return structureAlgos.find((a) => a.id === currentAlgoId) || structureAlgos[0] || DS_ALGORITHMS[0];
  };

  const initStepsForCurrentAlgo = () => {
    const algo = getCurrentAlgo();
    try {
      steps = algo.generateSteps() || [];
    } catch (err) {
      console.error('Error generating steps:', err);
      steps = [];
    }
  };
  initStepsForCurrentAlgo();

  const stopRunTimer = () => {
    if (runTimer) {
      clearTimeout(runTimer);
      runTimer = null;
    }
  };

  const scheduleRunTick = () => {
    stopRunTimer();
    if (executionMode !== 'run' || !isRunning || steps.length === 0) return;

    if (currentStepIndex >= steps.length - 1) {
      isRunning = false;
      runCompleted = true;
      syncProgressForCurrentAlgo({ status: 'completed', lastStepIndex: currentStepIndex });
      updateDynamicWorkspaceUI();
      return;
    }

    runTimer = setTimeout(() => {
      const next = Math.min(currentStepIndex + 1, steps.length - 1);
      currentStepIndex = next;
      if (next >= steps.length - 1) {
        isRunning = false;
        runCompleted = true;
        syncProgressForCurrentAlgo({ status: 'completed', lastStepIndex: next });
      }
      updateDynamicWorkspaceUI();
      if (isRunning && executionMode === 'run') {
        scheduleRunTick();
      }
    }, runSpeedMs);
  };

  const generateFreshSteps = (inputOverride) => {
    const algo = getCurrentAlgo();
    try {
      const inputToUse = inputOverride !== undefined ? inputOverride : activeCustomInput;
      const fresh =
        inputToUse !== undefined ? algo.generateSteps(inputToUse) : algo.generateSteps();
      if (fresh && fresh.length > 0) {
        steps = fresh;
        return fresh;
      }
    } catch (err) {
      console.error('Error executing algorithm steps:', err);
    }
    return steps;
  };

  const handleRunAlgorithm = (e) => {
    e?.currentTarget?.blur?.();
    if (executionMode === 'run' && isRunning) {
      isRunning = false;
      stopRunTimer();
      updateDynamicWorkspaceUI();
      return;
    }

    const freshSteps = generateFreshSteps();
    executionMode = 'run';
    dryRunCompleted = false;

    if (
      executionMode === 'run' &&
      !runCompleted &&
      currentStepIndex > 0 &&
      currentStepIndex < freshSteps.length - 1
    ) {
      isRunning = true;
    } else {
      currentStepIndex = 0;
      runCompleted = freshSteps.length <= 1;
      isRunning = freshSteps.length > 1;
    }
    updateDynamicWorkspaceUI();
    scheduleRunTick();
  };

  const handleStartDryRun = (e) => {
    e?.currentTarget?.blur?.();
    isAdvancing = false;
    spaceKeyDown = false;
    stopRunTimer();
    isRunning = false;
    runCompleted = false;
    dryRunCompleted = false;
    executionMode = 'dry-run';
    const freshSteps = generateFreshSteps();
    currentStepIndex = 0;
    if (freshSteps.length <= 1) {
      dryRunCompleted = freshSteps.length === 1;
    }
    updateDynamicWorkspaceUI();
  };

  const stepForward = () => {
    if (isAdvancing || dryRunCompleted) return;
    if (steps.length === 0 || currentStepIndex >= steps.length - 1) {
      if (executionMode === 'dry-run' && steps.length > 0 && currentStepIndex >= steps.length - 1) {
        dryRunCompleted = true;
        updateDynamicWorkspaceUI();
      }
      return;
    }

    isAdvancing = true;
    stopRunTimer();
    const nextIndex = Math.min(currentStepIndex + 1, steps.length - 1);
    isRunning = false;
    executionMode = 'dry-run';
    runCompleted = false;
    currentStepIndex = nextIndex;
    if (nextIndex >= steps.length - 1) {
      dryRunCompleted = true;
    }
    updateDynamicWorkspaceUI();

    if (advanceTimer) clearTimeout(advanceTimer);
    advanceTimer = setTimeout(() => {
      isAdvancing = false;
    }, 100);
  };

  const stepBackward = () => {
    if (isAdvancing) return;
    if (steps.length === 0 || currentStepIndex <= 0) return;

    isAdvancing = true;
    stopRunTimer();
    isRunning = false;
    executionMode = 'dry-run';
    runCompleted = false;
    currentStepIndex = Math.max(currentStepIndex - 1, 0);
    updateDynamicWorkspaceUI();

    if (advanceTimer) clearTimeout(advanceTimer);
    advanceTimer = setTimeout(() => {
      isAdvancing = false;
    }, 100);
  };

  const resetSteps = () => {
    isAdvancing = false;
    spaceKeyDown = false;
    stopRunTimer();
    isRunning = false;
    runCompleted = false;
    dryRunCompleted = false;
    currentStepIndex = 0;
    updateDynamicWorkspaceUI();
  };

  const handleSelectAlgorithmInternal = (algo) => {
    isAdvancing = false;
    spaceKeyDown = false;
    stopRunTimer();
    isRunning = false;
    runCompleted = false;
    dryRunCompleted = false;
    executionMode = 'dry-run';
    customInputText = '';
    activeCustomInput = undefined;
    showInputModal = false;
    currentStepIndex = 0;
    selectedDsId = algo.dsId;
    currentAlgoId = algo.id;
    try {
      steps = algo.generateSteps() || [];
    } catch (err) {
      console.error('Failed to initialize steps for selected algorithm:', err);
      steps = [];
    }
    if (onSelectAlgorithm) onSelectAlgorithm(algo.id);
    viewMode = 'workspace';
    isAlgoPickerOpen = false;
    mobileAlgoDrawerOpen = false;
    renderAll();
  };

  const handleSelectDSFromCatalog = (dsId) => {
    const algos = DS_ALGORITHMS.filter((a) => a.dsId === dsId);
    if (algos.length > 0) {
      handleSelectAlgorithmInternal(algos[0]);
    } else {
      stopRunTimer();
      isRunning = false;
      runCompleted = false;
      dryRunCompleted = false;
      selectedDsId = dsId;
      viewMode = 'workspace';
      mobileAlgoDrawerOpen = false;
      renderAll();
    }
  };

  const handleApplyCustomInput = () => {
    stopRunTimer();
    isRunning = false;
    runCompleted = false;
    dryRunCompleted = false;
    const currentAlgo = getCurrentAlgo();

    if (!customInputText.trim()) {
      activeCustomInput = undefined;
      steps = currentAlgo.generateSteps() || [];
      currentStepIndex = 0;
      showInputModal = false;
      renderModals();
      updateDynamicWorkspaceUI();
      return;
    }

    try {
      let parsedInput = customInputText.trim();
      if (parsedInput.startsWith('[') && parsedInput.endsWith(']')) {
        try {
          parsedInput = JSON.parse(parsedInput);
        } catch {
          parsedInput = parsedInput
            .slice(1, -1)
            .split(',')
            .map((s) => parseInt(s.trim(), 10))
            .filter((n) => !isNaN(n));
        }
      } else if (parsedInput.includes(',')) {
        parsedInput = parsedInput.split(',').map((s) => {
          const num = Number(s.trim());
          return isNaN(num) ? s.trim() : num;
        });
      }

      const generated = currentAlgo.generateSteps(parsedInput);
      if (generated && generated.length > 0) {
        activeCustomInput = parsedInput;
        steps = generated;
        currentStepIndex = 0;
      }
    } catch (err) {
      console.error('Could not parse custom input:', err);
    }
    showInputModal = false;
    renderModals();
    updateDynamicWorkspaceUI();
  };

  const getCurrentStep = () =>
    steps[currentStepIndex] || {
      stepNumber: 1,
      activeLine: 1,
      activeJavaLine: 1,
      explanation: 'Ready to begin execution.',
      variables: {},
      visualState: { type: 'array', items: [] }
    };

  const getActiveCodeLines = () => {
    const algo = getCurrentAlgo();
    return codeTab === 'pseudocode'
      ? algo.pseudocode
      : language === 'python'
      ? algo.pythonCode
      : algo.javaCode;
  };

  const renderCodeLinesHtml = (isModal = false) => {
    const activeCodeLines = getActiveCodeLines();
    const currentStep = getCurrentStep();
    return activeCodeLines
      .map((line, idx) => {
        const lineNum = idx + 1;
        const isHighlight =
          codeTab === 'pseudocode'
            ? currentStep.activeLine === lineNum
            : language === 'python'
            ? currentStep.activeLine === lineNum
            : currentStep.activeJavaLine
            ? currentStep.activeJavaLine === lineNum
            : currentStep.activeLine === lineNum;

        return `
          <div class="flex items-start gap-3.5 px-3 py-1 rounded-lg ${isModal ? '' : 'transition-colors duration-150'} ${
            isHighlight
              ? 'bg-gradient-to-r from-indigo-100 via-indigo-100/95 to-violet-100/85 text-indigo-950 font-semibold border-l-4 border-indigo-600 shadow-xs ring-1 ring-indigo-300/60'
              : isModal
              ? ''
              : 'hover:bg-white/70'
          }">
            <span class="select-none w-7 text-right font-mono text-[13px] tabular-nums shrink-0 pt-0.5 ${
              isHighlight ? 'text-indigo-700 font-bold' : 'text-slate-400'
            }">${lineNum}</span>
            <span class="whitespace-pre font-mono flex-1">${escapeHtml(line)}</span>
          </div>
        `;
      })
      .join('');
  };

  const updateDynamicWorkspaceUI = () => {
    if (viewMode !== 'workspace') return;
    const currentAlgo = getCurrentAlgo();
    const currentStep = getCurrentStep();
    const finalStep = steps.length > 0 ? steps[steps.length - 1] : currentStep;

    // 1. Run / Dry Run buttons
    const runBtn = container.querySelector('#learn-run-btn');
    if (runBtn) {
      const runningNow = executionMode === 'run' && isRunning;
      runBtn.className = `px-4 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
        runningNow
          ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/25'
          : 'nadi-btn-primary'
      }`;
      runBtn.innerHTML = runningNow
        ? `${icon('Pause', 'w-4 h-4 fill-current')}<span>Pause Run</span>`
        : `${icon('Play', 'w-4 h-4 fill-current')}<span>${
            executionMode === 'run' && !runCompleted && currentStepIndex > 0 ? 'Resume' : 'Run'
          }</span>`;
    }

    const dryRunBtn = container.querySelector('#learn-dry-run-btn');
    if (dryRunBtn) {
      dryRunBtn.className = `px-4 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
        executionMode === 'dry-run'
          ? 'bg-indigo-100/95 text-indigo-800 border border-indigo-300 shadow-xs ring-1 ring-indigo-300/60'
          : 'nadi-btn-secondary'
      }`;
    }

    // 2. Speed pills
    container.querySelectorAll('[data-learn-speed]').forEach((btn) => {
      const ms = Number(btn.getAttribute('data-learn-speed'));
      btn.className = `px-2.5 py-1 rounded-full cursor-pointer transition-all ${
        runSpeedMs === ms
          ? 'bg-indigo-600 text-white font-bold shadow-2xs'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70'
      }`;
    });

    // 3. Step Prev / Next / Reset / Counter
    const prevBtn = container.querySelector('#learn-prev-btn');
    if (prevBtn) {
      prevBtn.disabled = steps.length === 0 || currentStepIndex === 0;
      prevBtn.title = dryRunCompleted ? 'Previous Step' : 'Previous Step (Left Arrow ←)';
    }

    const nextBtn = container.querySelector('#learn-next-btn');
    if (nextBtn) {
      nextBtn.disabled =
        dryRunCompleted || steps.length === 0 || currentStepIndex >= steps.length - 1;
      nextBtn.title = dryRunCompleted
        ? 'Dry Run Completed — click Dry Run to start again'
        : 'Next Step (Spacebar or Right Arrow →)';
    }

    const resetBtn = container.querySelector('#learn-reset-btn');
    if (resetBtn) {
      resetBtn.disabled = steps.length === 0;
    }

    const stepBadgeTop = container.querySelector('#learn-top-step-counter');
    if (stepBadgeTop) {
      stepBadgeTop.textContent = `${currentStep.stepNumber}/${steps.length}`;
    }

    // 4. Completion Banner
    const completeBannerHost = container.querySelector('#learn-complete-banner-host');
    if (completeBannerHost) {
      const showComplete =
        dryRunCompleted ||
        runCompleted ||
        (executionMode === 'run' && currentStepIndex === steps.length - 1 && steps.length > 0);
      if (showComplete) {
        completeBannerHost.innerHTML = `
          <div class="nadi-glass rounded-2xl px-4 sm:px-5 py-3.5 border border-emerald-300/90 bg-gradient-to-r from-emerald-50/90 via-white/95 to-indigo-50/90 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div class="flex items-start sm:items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                ${icon('CheckCircle2', 'w-5 h-5')}
              </div>
              <div class="min-w-0">
                <div class="text-sm sm:text-base font-extrabold text-emerald-800 flex items-center gap-2 flex-wrap">
                  <span>${dryRunCompleted ? 'Dry Run Completed' : 'Execution Complete · Final Output'}</span>
                  ${
                    dryRunCompleted
                      ? '<span class="text-xs font-semibold text-indigo-800 bg-indigo-100/90 px-2.5 py-0.5 rounded-full">Click Dry Run to restart</span>'
                      : ''
                  }
                </div>
                <p class="text-sm sm:text-[15px] text-slate-800 font-medium leading-relaxed mt-0.5">
                  ${escapeHtml(activeCustomInput !== undefined ? finalStep.explanation : currentAlgo.outputExample)}
                </p>
              </div>
            </div>

            <div class="flex items-center gap-2 flex-wrap shrink-0 text-xs sm:text-[13px] font-mono tabular-nums">
              <span class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 border border-indigo-200 text-indigo-800 font-semibold shadow-2xs">
                ${icon('Clock', 'w-3.5 h-3.5 text-indigo-600')}
                <span>Time: ${escapeHtml(currentAlgo.timeComplexity)}</span>
              </span>
              <span class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 border border-violet-200 text-violet-800 font-semibold shadow-2xs">
                ${icon('Cpu', 'w-3.5 h-3.5 text-violet-600')}
                <span>Space: ${escapeHtml(currentAlgo.spaceComplexity)}</span>
              </span>
            </div>
          </div>
        `;
      } else {
        completeBannerHost.innerHTML = '';
      }
    }

    // 5. Visualizer status badge + canvas + footer hint
    const visBadge = container.querySelector('#learn-vis-status-badge');
    if (visBadge) {
      visBadge.className = `px-2.5 py-0.5 rounded-full text-xs font-semibold ${
        executionMode === 'run' && isRunning
          ? 'bg-indigo-600 text-white animate-pulse'
          : dryRunCompleted || (executionMode === 'run' && runCompleted)
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-sky-100 text-indigo-800'
      }`;
      visBadge.textContent =
        executionMode === 'run' && isRunning
          ? 'Running'
          : executionMode === 'run' && runCompleted
          ? 'Finished'
          : dryRunCompleted
          ? 'Dry Run Completed'
          : 'Dry Run';
    }

    const visFooterHint = container.querySelector('#learn-vis-footer-hint');
    if (visFooterHint) {
      visFooterHint.textContent = dryRunCompleted
        ? 'Dry Run Completed · Click Dry Run to start again'
        : 'Spacebar / → Next Step · ← Prev · R Reset';
    }

    const visCanvas = container.querySelector('#learn-vis-canvas');
    if (visCanvas) {
      renderDSVisualizer(visCanvas, currentStep.visualState);
    }

    const bookmarkBtn = container.querySelector('#learn-bookmark-btn');
    if (bookmarkBtn) {
      const isBookmarked = Boolean(progressByAlgo[currentAlgo.id]?.bookmarked);
      bookmarkBtn.className = `font-sans font-semibold px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-all ${
        isBookmarked
          ? 'bg-amber-100/90 text-amber-800 border border-amber-200'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/90'
      }`;
      bookmarkBtn.innerHTML = `${icon(
        'Star',
        `w-3.5 h-3.5 ${isBookmarked ? 'text-amber-500 fill-amber-400' : ''}`
      )}<span>${isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>`;
    }

    // 6. Code Panel Tabs, Language Switch, Copy, Code Box, Step Explanation & Variables
    const tabSourceBtn = container.querySelector('#learn-tab-source');
    const tabPseudoBtn = container.querySelector('#learn-tab-pseudocode');
    if (tabSourceBtn) {
      tabSourceBtn.className = `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold cursor-pointer transition-all whitespace-nowrap ${
        codeTab === 'source'
          ? 'bg-sky-100/90 text-indigo-800 border border-indigo-200/80 shadow-2xs'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-white/70'
      }`;
    }
    if (tabPseudoBtn) {
      tabPseudoBtn.className = `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold cursor-pointer transition-all whitespace-nowrap ${
        codeTab === 'pseudocode'
          ? 'bg-sky-100/90 text-indigo-800 border border-indigo-200/80 shadow-2xs'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-white/70'
      }`;
    }

    const langSwitch = container.querySelector('#learn-lang-switch');
    if (langSwitch) {
      langSwitch.classList.toggle('hidden', codeTab !== 'source');
    }
    const langPy = container.querySelector('#learn-lang-python');
    const langJava = container.querySelector('#learn-lang-java');
    if (langPy) {
      langPy.className = `px-3 py-1 text-xs font-semibold rounded-full cursor-pointer transition-all ${
        language === 'python'
          ? 'nadi-btn-primary text-white'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70'
      }`;
    }
    if (langJava) {
      langJava.className = `px-3 py-1 text-xs font-semibold rounded-full cursor-pointer transition-all ${
        language === 'java'
          ? 'nadi-btn-primary text-white'
          : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70'
      }`;
    }

    const copyBtn = container.querySelector('#learn-copy-btn');
    if (copyBtn) {
      copyBtn.innerHTML = copiedCode
        ? icon('Check', 'w-4 h-4 text-emerald-600')
        : icon('Copy', 'w-4 h-4');
    }

    const codeBox = container.querySelector('#learn-code-box');
    if (codeBox) {
      codeBox.innerHTML = renderCodeLinesHtml(false);
    }

    const stepInspector = container.querySelector('#learn-step-inspector');
    if (stepInspector) {
      const lineNum =
        language === 'python'
          ? currentStep.activeLine
          : currentStep.activeJavaLine || currentStep.activeLine;
      const varEntries = currentStep.variables ? Object.entries(currentStep.variables) : [];

      stepInspector.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div class="flex items-center gap-2.5 tabular-nums">
            <span class="px-3 py-1 rounded-full bg-indigo-600 text-white text-xs sm:text-sm font-bold shadow-xs">
              Step ${currentStep.stepNumber} of ${steps.length}
            </span>
            <span class="text-slate-600 text-xs sm:text-[13px] font-medium bg-indigo-50/90 px-2.5 py-1 rounded-lg border border-indigo-100">
              Line <strong class="text-indigo-800 font-mono">${escapeHtml(lineNum)}</strong>
            </span>
          </div>

          <span class="text-xs sm:text-[13px] font-mono text-indigo-800 font-semibold truncate max-w-full bg-sky-50/90 px-2.5 py-1 rounded-lg border border-sky-200/80">
            State: ${escapeHtml(formatVisualStateSummary(currentStep.visualState))}
          </span>
        </div>

        <div class="bg-gradient-to-r from-indigo-50/90 via-sky-50/75 to-violet-50/80 border-l-4 border-indigo-600 border-y border-r border-indigo-200/80 rounded-2xl px-4 py-3.5 shadow-xs">
          <div class="text-[11px] font-bold uppercase tracking-wider text-indigo-700 mb-1">
            Current Step Explanation
          </div>
          <p class="text-[16px] sm:text-[17px] text-slate-900 leading-[1.6] font-medium">
            ${escapeHtml(currentStep.explanation)}
          </p>
        </div>

        <div class="flex items-center justify-between gap-3 pt-0.5 flex-wrap">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs sm:text-[13px] font-bold text-slate-600 mr-0.5">Variables:</span>
            ${
              varEntries.length > 0
                ? varEntries
                    .map(([k, v]) => {
                      const valStr = typeof v === 'object' ? JSON.stringify(v) : String(v);
                      return `
                  <span class="inline-flex items-center gap-1.5 bg-white px-3 py-1 rounded-xl text-[14px] sm:text-[15px] font-mono border border-indigo-200 text-indigo-800 font-bold shadow-2xs">
                    <span class="text-slate-600 font-semibold">${escapeHtml(k)} =</span>
                    <span class="truncate max-w-[160px] text-slate-900">${escapeHtml(valStr)}</span>
                  </span>
                `;
                    })
                    .join('')
                : '<span class="text-xs sm:text-sm text-slate-500 font-mono">None</span>'
            }
          </div>

          <div class="hidden sm:flex items-center gap-3 text-xs font-mono text-slate-600 shrink-0 tabular-nums">
            <span>Best: <strong class="text-emerald-700">${escapeHtml(currentAlgo.bestCase)}</strong></span>
            <span>Worst: <strong class="text-amber-700">${escapeHtml(currentAlgo.worstCase)}</strong></span>
          </div>
        </div>
      `;
    }

    // Also update expanded modal code if open
    const expandedBody = container.querySelector('#learn-expanded-code-body');
    if (expandedBody) {
      expandedBody.innerHTML = renderCodeLinesHtml(true);
    }
  };

  const renderPickerListOnly = () => {
    const listHost = container.querySelector('#learn-algo-picker-list');
    if (!listHost) return;
    const currentAlgo = getCurrentAlgo();
    const q = algoSearchQuery.trim().toLowerCase();
    const categoriesToRender = selectedTopicFilter === 'All' ? TOPIC_CATEGORIES : [selectedTopicFilter];

    const sections = categoriesToRender
      .map((topic) => {
        const items = DS_ALGORITHMS.filter((algo) => {
          const inCategory =
            selectedTopicFilter === 'All'
              ? getAlgorithmPrimaryTopic(algo) === topic
              : matchesTopicCategory(algo, topic);
          if (!inCategory) return false;
          if (!q) return true;
          const dsName = DATA_STRUCTURES_CATALOG.find((d) => d.id === algo.dsId)?.name || algo.dsId;
          return (
            algo.name.toLowerCase().includes(q) ||
            algo.shortDesc.toLowerCase().includes(q) ||
            algo.explanation.toLowerCase().includes(q) ||
            topic.toLowerCase().includes(q) ||
            dsName.toLowerCase().includes(q) ||
            algo.difficulty.toLowerCase().includes(q)
          );
        });
        return { topic, items };
      })
      .filter((sec) => sec.items.length > 0);

    if (sections.length === 0) {
      listHost.innerHTML = `
        <div class="py-12 text-center space-y-3">
          <p class="text-base font-semibold text-slate-700">
            No algorithms matched &ldquo;${escapeHtml(algoSearchQuery)}&rdquo;
          </p>
          <button
            type="button"
            id="learn-picker-reset-btn"
            class="nadi-btn-secondary px-4 py-2 rounded-full text-sm font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      `;
      listHost.querySelector('#learn-picker-reset-btn')?.addEventListener('click', () => {
        algoSearchQuery = '';
        selectedTopicFilter = 'All';
        const inp = container.querySelector('#learn-algo-search-input');
        if (inp) inp.value = '';
        container.querySelector('#learn-algo-search-clear')?.classList.add('hidden');
        syncPickerTopicPills();
        renderPickerListOnly();
      });
      return;
    }

    listHost.innerHTML = sections
      .map(
        ({ topic, items }) => `
      <div class="space-y-2.5">
        <div class="flex items-center justify-between px-1">
          <h3 class="text-sm sm:text-[15px] font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-indigo-500"></span>
            <span>${escapeHtml(topic)}</span>
          </h3>
          <span class="text-xs font-mono font-semibold text-indigo-700 bg-white/90 px-2.5 py-0.5 rounded-full border border-indigo-100">
            ${items.length} ${items.length === 1 ? 'algorithm' : 'algorithms'}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          ${items
            .map((algo) => {
              const isSelected = algo.id === currentAlgo.id;
              const dsName =
                DATA_STRUCTURES_CATALOG.find((d) => d.id === algo.dsId)?.name || algo.dsId;
              return `
                <button
                  type="button"
                  data-picker-select-algo="${escapeHtml(algo.id)}"
                  class="nadi-btn-nav text-left p-3.5 rounded-2xl transition-all cursor-pointer border flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'bg-gradient-to-r from-indigo-50/95 via-white to-violet-50/95 border-indigo-400 ring-2 ring-indigo-300/60 shadow-sm'
                      : 'bg-white/90 hover:bg-white border-indigo-100/90 hover:border-indigo-300 hover:shadow-sm'
                  }"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-[15px] font-bold leading-snug ${isSelected ? 'text-indigo-800' : 'text-slate-900'}">
                          ${escapeHtml(algo.name)}
                        </span>
                        ${
                          isSelected
                            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-600 text-white shrink-0">${icon('Check', 'w-3 h-3')}<span>Selected</span></span>`
                            : ''
                        }
                      </div>
                    </div>

                    <span class="text-[11px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                      algo.difficulty === 'Easy'
                        ? 'bg-emerald-100/90 text-emerald-800'
                        : algo.difficulty === 'Medium'
                        ? 'bg-amber-100/90 text-amber-800'
                        : 'bg-rose-100/90 text-rose-800'
                    }">
                      ${escapeHtml(algo.difficulty)}
                    </span>
                  </div>

                  <p class="text-[13px] text-slate-600 line-clamp-1">${escapeHtml(algo.shortDesc)}</p>

                  <div class="flex items-center justify-between gap-2 text-[11.5px] font-mono text-slate-500 pt-1 border-t border-indigo-100/60">
                    <span class="text-indigo-700 font-sans font-semibold">${escapeHtml(dsName)}</span>
                    <span>Time: ${escapeHtml(algo.timeComplexity)}</span>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `
      )
      .join('');

    listHost.querySelectorAll('[data-picker-select-algo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const algoId = btn.getAttribute('data-picker-select-algo');
        const found = DS_ALGORITHMS.find((a) => a.id === algoId);
        if (found) handleSelectAlgorithmInternal(found);
      });
    });
  };

  const syncPickerTopicPills = () => {
    container.querySelectorAll('[data-picker-topic]').forEach((btn) => {
      const topic = btn.getAttribute('data-picker-topic');
      const isActive = selectedTopicFilter === topic;
      btn.className = `px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all border ${
        isActive
          ? 'nadi-btn-primary border-transparent text-white shadow-xs'
          : 'bg-white/90 text-slate-700 border-indigo-100 hover:bg-indigo-50/70 hover:text-indigo-700'
      }`;
    });
  };

  const renderModals = () => {
    const modalsHost = container.querySelector('#learn-modals-host');
    if (!modalsHost) return;
    const currentAlgo = getCurrentAlgo();
    const parts = [];

    if (isCodeExpanded) {
      parts.push(`
        <div class="fixed inset-0 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center z-50 p-4 select-none">
          <div class="nadi-glass rounded-3xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden my-auto border border-white">
            <div class="flex items-center justify-between px-5 py-4 border-b border-indigo-100 bg-white/85">
              <div class="flex items-center gap-2.5 truncate">
                ${icon('Code', 'w-4.5 h-4.5 text-indigo-600 shrink-0')}
                <h3 class="text-base font-bold text-slate-900 truncate">
                  ${escapeHtml(currentAlgo.name)} — ${
                    codeTab === 'pseudocode'
                      ? 'Pseudocode'
                      : `${language === 'python' ? 'Python' : 'Java'} Source`
                  }
                </h3>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  id="learn-expanded-copy-btn"
                  class="nadi-btn-secondary px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-mono flex items-center gap-1.5 cursor-pointer"
                >
                  ${copiedCode ? icon('Check', 'w-4 h-4 text-emerald-600') : icon('Copy', 'w-4 h-4')}
                  <span>${copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  id="learn-expanded-close-btn"
                  class="text-slate-500 hover:text-slate-800 p-1.5 rounded-lg hover:bg-indigo-50 cursor-pointer"
                  aria-label="Close"
                >
                  ${icon('X', 'w-4.5 h-4.5')}
                </button>
              </div>
            </div>

            <div id="learn-expanded-code-body" class="flex-1 bg-white/95 p-5 sm:p-6 font-mono text-[15.5px] leading-[1.7] text-slate-800 overflow-y-auto select-text">
              ${renderCodeLinesHtml(true)}
            </div>
          </div>
        </div>
      `);
    }

    if (showInputModal) {
      parts.push(`
        <div class="fixed inset-0 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div class="nadi-glass rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4 my-auto border border-white">
            <div class="flex items-center justify-between border-b border-indigo-100 pb-3">
              <h3 class="text-base font-bold text-slate-900 flex items-center gap-2 truncate">
                ${icon('Send', 'w-4.5 h-4.5 text-indigo-600 shrink-0')}
                <span class="truncate">Custom Input for ${escapeHtml(currentAlgo.name)}</span>
              </h3>
              <button
                type="button"
                id="learn-input-close-btn"
                class="text-slate-500 hover:text-slate-800 cursor-pointer p-1 rounded-lg hover:bg-indigo-50"
                aria-label="Close"
              >
                ${icon('X', 'w-4.5 h-4.5')}
              </button>
            </div>

            <div>
              <label class="text-sm font-medium text-slate-700 block mb-2">
                Enter Input (comma-separated values or string):
              </label>
              <input
                id="learn-custom-input-field"
                type="text"
                value="${escapeHtml(customInputText)}"
                placeholder="${escapeHtml(currentAlgo.inputExample)}"
                class="w-full bg-white/95 border border-indigo-200 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <p class="text-xs sm:text-[13px] text-slate-600 mt-2.5">
                Current default:
                <span class="font-mono text-indigo-700 font-semibold">${escapeHtml(currentAlgo.inputExample)}</span>
              </p>
            </div>

            <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-indigo-100">
              <button
                type="button"
                id="learn-input-cancel-btn"
                class="nadi-btn-secondary px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                id="learn-input-apply-btn"
                class="nadi-btn-primary px-4.5 py-2 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Apply &amp; Visualize
              </button>
            </div>
          </div>
        </div>
      `);
    }

    if (isAlgoPickerOpen) {
      parts.push(`
        <div
          id="learn-picker-backdrop"
          class="fixed inset-0 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center z-50 p-4 select-none"
        >
          <div
            id="learn-picker-card"
            class="nadi-glass rounded-3xl w-full max-w-4xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden my-auto border border-white"
          >
            <div class="px-5 sm:px-6 py-4 border-b border-indigo-100/90 bg-white/85 flex items-center justify-between gap-3 shrink-0">
              <div class="min-w-0">
                <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  ${icon('ArrowLeftRight', 'w-5 h-5 text-indigo-600 shrink-0')}
                  <span>Change Algorithm</span>
                  <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200/80">
                    ${DS_ALGORITHMS.length} Interactive
                  </span>
                </h2>
                <p class="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Switch directly to any topic or algorithm. Execution state resets automatically.
                </p>
              </div>
              <button
                type="button"
                id="learn-picker-close-btn"
                class="text-slate-500 hover:text-slate-800 p-2 rounded-xl hover:bg-indigo-50 cursor-pointer transition-all shrink-0"
                aria-label="Close Change Algorithm"
              >
                ${icon('X', 'w-5 h-5')}
              </button>
            </div>

            <div class="px-5 sm:px-6 py-3.5 bg-white/70 border-b border-indigo-100/80 space-y-3 shrink-0">
              <div class="relative">
                ${icon('Search', 'w-4.5 h-4.5 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none')}
                <input
                  id="learn-algo-search-input"
                  type="text"
                  value="${escapeHtml(algoSearchQuery)}"
                  placeholder="Search algorithms (e.g. Binary Search, Bubble Sort, BFS, Recursion, Stack)..."
                  class="w-full bg-white/95 border border-indigo-200/90 rounded-2xl pl-10 pr-20 py-2.5 text-sm sm:text-[15px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 shadow-2xs"
                />
                <button
                  type="button"
                  id="learn-algo-search-clear"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-indigo-600 hover:text-indigo-800 px-2 py-1 rounded-lg hover:bg-indigo-50 cursor-pointer ${algoSearchQuery ? '' : 'hidden'}"
                >
                  Clear
                </button>
              </div>

              <div class="flex items-center gap-1.5 flex-wrap">
                <button type="button" data-picker-topic="All">
                  All Topics (${DS_ALGORITHMS.length})
                </button>
                ${TOPIC_CATEGORIES.map((topic) => {
                  const count = DS_ALGORITHMS.filter((a) => matchesTopicCategory(a, topic)).length;
                  if (count === 0) return '';
                  return `<button type="button" data-picker-topic="${escapeHtml(topic)}">${escapeHtml(topic)} (${count})</button>`;
                }).join('')}
              </div>
            </div>

            <div id="learn-algo-picker-list" class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-gradient-to-b from-[#f8faff]/85 to-[#f1f4ff]/85"></div>
          </div>
        </div>
      `);
    }

    modalsHost.innerHTML = parts.join('');

    if (isCodeExpanded) {
      modalsHost.querySelector('#learn-expanded-close-btn')?.addEventListener('click', () => {
        isCodeExpanded = false;
        renderModals();
      });
      modalsHost.querySelector('#learn-expanded-copy-btn')?.addEventListener('click', handleCopyCode);
    }

    if (showInputModal) {
      const inp = modalsHost.querySelector('#learn-custom-input-field');
      inp?.focus();
      inp?.addEventListener('input', (e) => {
        customInputText = e.target.value;
      });
      inp?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleApplyCustomInput();
        }
      });
      modalsHost.querySelector('#learn-input-close-btn')?.addEventListener('click', () => {
        showInputModal = false;
        renderModals();
      });
      modalsHost.querySelector('#learn-input-cancel-btn')?.addEventListener('click', () => {
        showInputModal = false;
        renderModals();
      });
      modalsHost.querySelector('#learn-input-apply-btn')?.addEventListener('click', handleApplyCustomInput);
    }

    if (isAlgoPickerOpen) {
      const backdrop = modalsHost.querySelector('#learn-picker-backdrop');
      const card = modalsHost.querySelector('#learn-picker-card');
      const closeBtn = modalsHost.querySelector('#learn-picker-close-btn');
      const searchInput = modalsHost.querySelector('#learn-algo-search-input');
      const clearBtn = modalsHost.querySelector('#learn-algo-search-clear');

      const closePicker = () => {
        isAlgoPickerOpen = false;
        algoSearchQuery = '';
        selectedTopicFilter = 'All';
        renderModals();
      };

      backdrop?.addEventListener('click', closePicker);
      card?.addEventListener('click', (e) => e.stopPropagation());
      closeBtn?.addEventListener('click', closePicker);

      syncPickerTopicPills();
      renderPickerListOnly();

      setTimeout(() => searchInput?.focus(), 40);

      searchInput?.addEventListener('input', (e) => {
        algoSearchQuery = e.target.value;
        clearBtn?.classList.toggle('hidden', !algoSearchQuery);
        renderPickerListOnly();
      });

      clearBtn?.addEventListener('click', () => {
        algoSearchQuery = '';
        if (searchInput) searchInput.value = '';
        clearBtn.classList.add('hidden');
        renderPickerListOnly();
        searchInput?.focus();
      });

      modalsHost.querySelectorAll('[data-picker-topic]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedTopicFilter = btn.getAttribute('data-picker-topic');
          syncPickerTopicPills();
          renderPickerListOnly();
        });
      });
    }
  };

  const handleCopyCode = async () => {
    const activeLines = getActiveCodeLines();
    await copyTextToClipboard(activeLines.join('\n'));
    copiedCode = true;
    updateDynamicWorkspaceUI();
    if (isCodeExpanded) renderModals();
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copiedCode = false;
      updateDynamicWorkspaceUI();
      if (isCodeExpanded) renderModals();
    }, 1600);
  };

  const renderAll = () => {
    const currentDsMeta = getCurrentDsMeta();
    const structureAlgos = getStructureAlgos();
    const currentAlgo = getCurrentAlgo();

    if (viewMode === 'catalog') {
      container.innerHTML = `
        <div class="flex-1 w-full max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-7 py-4 flex flex-col gap-3.5 select-none">
          <div class="flex-1 w-full pb-6">
            <div class="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                id="learn-back-to-vis"
                class="nadi-btn-secondary px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                ${icon('ChevronLeft', 'w-4 h-4 text-indigo-600')}
                <span>Back to ${escapeHtml(currentDsMeta.name)} Visualizer</span>
              </button>
            </div>
            <div id="learn-catalog-grid-host"></div>
          </div>
          <div id="learn-modals-host"></div>
        </div>
      `;

      container.querySelector('#learn-back-to-vis')?.addEventListener('click', () => {
        viewMode = 'workspace';
        renderAll();
      });

      const gridHost = container.querySelector('#learn-catalog-grid-host');
      if (gridHost) {
        mountDSCatalogGrid(gridHost, {
          selectedDsId,
          onSelectDS: handleSelectDSFromCatalog,
          mode: 'learn',
          title: 'Select Data Structure to Visualize',
          subtitle:
            'Explore structure-specific memory layouts, pointer dynamics, traversal mechanics, and step-by-step algorithms.'
        });
      }
      renderModals();
      return;
    }

    container.innerHTML = `
      <div class="flex-1 w-full max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-7 py-4 flex flex-col gap-3.5 select-none">
        <div class="flex-1 flex flex-col gap-3.5 w-full min-w-0">
          <!-- Top Control Bar -->
          <div class="nadi-glass rounded-2xl px-4 sm:px-5 py-3.5 flex flex-col gap-3 shrink-0">
            <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div class="flex items-center gap-2.5 flex-wrap min-w-0">
                <h1 class="text-2xl sm:text-[28px] lg:text-[30px] font-extrabold text-slate-900 tracking-tight truncate leading-tight">
                  ${escapeHtml(currentAlgo.name)}
                </h1>

                <span class="px-3 py-0.5 rounded-full text-xs font-semibold bg-sky-100/90 text-sky-800 border border-sky-200/80 shrink-0">
                  ${escapeHtml(currentDsMeta.name)}
                </span>

                <span class="px-3 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${
                  currentAlgo.difficulty === 'Easy'
                    ? 'bg-emerald-100/90 text-emerald-800 border-emerald-200/80'
                    : currentAlgo.difficulty === 'Medium'
                    ? 'bg-amber-100/90 text-amber-800 border-amber-200/80'
                    : 'bg-rose-100/90 text-rose-800 border-rose-200/80'
                }">
                  ${escapeHtml(currentAlgo.difficulty)}
                </span>

                <button
                  type="button"
                  id="learn-change-algo-btn"
                  class="nadi-btn-secondary px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap text-indigo-700 border-indigo-200/90 ring-1 ring-indigo-100/80"
                  title="Switch directly to any algorithm by category or search"
                >
                  ${icon('ArrowLeftRight', 'w-3.5 h-3.5 text-indigo-600 nadi-icon-swap')}
                  <span>Change Algorithm</span>
                  ${icon('ChevronDown', 'w-3.5 h-3.5 text-indigo-500')}
                </button>

                <div class="h-5 w-px bg-indigo-200/70 hidden sm:block mx-0.5"></div>

                <div class="flex items-center gap-2 flex-wrap">
                  <button type="button" id="learn-run-btn" title="Execute full animated visualization"></button>
                  <button type="button" id="learn-dry-run-btn" title="Enter interactive manual Dry Run mode">
                    ${icon('Zap', 'w-4 h-4 text-indigo-600')}
                    <span>Dry Run</span>
                  </button>
                  <button
                    type="button"
                    id="learn-custom-input-btn"
                    class="nadi-btn-secondary px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    ${icon('Send', 'w-3.5 h-3.5 text-indigo-600')}
                    <span>Custom Input</span>
                  </button>
                </div>
              </div>

              <div class="flex items-center gap-2 shrink-0 flex-wrap">
                <div class="hidden sm:flex items-center bg-white/85 p-0.5 rounded-full border border-indigo-100 text-xs font-mono">
                  ${[
                    { label: 'Slow', ms: 1000 },
                    { label: '1x', ms: 650 },
                    { label: 'Fast', ms: 340 }
                  ]
                    .map(
                      (spd) => `
                    <button
                      type="button"
                      data-learn-speed="${spd.ms}"
                      title="Run animation speed: ${spd.label}"
                    >
                      ${spd.label}
                    </button>
                  `
                    )
                    .join('')}
                </div>

                <button
                  type="button"
                  id="learn-prev-btn"
                  class="nadi-btn-secondary px-3.5 py-2 rounded-full cursor-pointer flex items-center gap-1 font-semibold text-xs sm:text-sm whitespace-nowrap"
                >
                  ${icon('ChevronLeft', 'w-4 h-4 text-slate-600 nadi-icon-arrow-left')}
                  <span>Previous Step</span>
                </button>

                <button
                  type="button"
                  id="learn-next-btn"
                  class="nadi-btn-primary px-4 py-2 rounded-full cursor-pointer flex items-center gap-1.5 font-semibold text-xs sm:text-sm whitespace-nowrap"
                >
                  <span>Next Step</span>
                  ${icon('ArrowRight', 'w-4 h-4 nadi-icon-arrow-right')}
                </button>

                <button
                  type="button"
                  id="learn-reset-btn"
                  class="nadi-btn-secondary px-3.5 py-2 rounded-full cursor-pointer flex items-center gap-1 font-semibold text-xs sm:text-sm whitespace-nowrap"
                  title="Reset to Step 1 (R)"
                >
                  ${icon('RotateCcw', 'w-3.5 h-3.5 text-slate-500 hidden sm:inline nadi-icon-reset')}
                  <span>Reset</span>
                </button>

                <span id="learn-top-step-counter" class="text-xs sm:text-sm font-mono font-bold text-slate-800 bg-white/90 px-3.5 py-2 rounded-full border border-indigo-200/70 shadow-2xs tabular-nums"></span>

                <button
                  type="button"
                  id="learn-mobile-drawer-toggle"
                  class="lg:hidden p-2 rounded-full nadi-btn-secondary text-indigo-600 ml-auto cursor-pointer"
                  title="Browse algorithms"
                  aria-label="Browse algorithms"
                >
                  ${icon('Menu', 'w-4 h-4')}
                </button>
              </div>
            </div>

            <div class="pt-2.5 border-t border-indigo-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div class="flex items-start gap-2.5 min-w-0">
                ${icon('BookOpen', 'w-4 h-4 text-indigo-600 shrink-0 mt-1')}
                <p class="text-[15px] sm:text-[16px] text-slate-700 leading-[1.6] font-normal">
                  ${escapeHtml(currentAlgo.explanation)}
                </p>
              </div>
              <span class="text-xs font-mono text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-2.5 py-1 rounded-lg shrink-0 self-start sm:self-center">
                ${escapeHtml(getAlgorithmPrimaryTopic(currentAlgo))}
              </span>
            </div>
          </div>

          <div id="learn-complete-banner-host"></div>

          <!-- Mobile Algorithm Drawer -->
          <div id="learn-mobile-drawer" class="lg:hidden nadi-glass rounded-2xl p-3.5 space-y-2.5 ${mobileAlgoDrawerOpen ? '' : 'hidden'}">
            <div class="flex items-center justify-between pb-2 border-b border-indigo-100">
              <span class="text-xs font-bold text-slate-800">
                Select Algorithm · ${escapeHtml(currentDsMeta.name)}
              </span>
              <button
                type="button"
                id="learn-mobile-drawer-close"
                class="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-indigo-50 cursor-pointer"
                aria-label="Close"
              >
                ${icon('X', 'w-4 h-4')}
              </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto px-0.5 py-0.5">
              ${structureAlgos
                .map((item) => {
                  const isSelected = item.id === currentAlgo.id;
                  return `
                  <button
                    type="button"
                    data-learn-select-algo="${escapeHtml(item.id)}"
                    class="nadi-btn-nav text-left p-2.5 rounded-xl text-xs transition-all border cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-500 font-semibold shadow-sm'
                        : 'bg-white/80 text-slate-700 border-indigo-100 hover:bg-white'
                    }"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="truncate">${escapeHtml(item.name)}</span>
                      <span class="text-[10px] font-mono ${isSelected ? 'text-indigo-100' : 'text-slate-500'}">
                        ${escapeHtml(item.difficulty)}
                      </span>
                    </div>
                  </button>
                `;
                })
                .join('')}
            </div>
          </div>

          <!-- Main Workspace Grid -->
          <div class="flex-1 flex flex-col lg:flex-row gap-3.5 w-full min-w-0">
            <aside class="hidden lg:flex w-[276px] shrink-0 flex-col gap-3 nadi-glass-panel rounded-2xl p-3.5 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100dvh-6rem)]">
              <div class="space-y-1.5">
                <label class="text-xs font-bold uppercase tracking-wider text-slate-600 px-1 block">
                  Active Data Structure
                </label>
                <div class="relative">
                  <select
                    id="learn-ds-select"
                    class="nadi-select w-full bg-white/95 text-slate-900 border border-white rounded-xl px-3.5 py-2.5 text-sm font-bold appearance-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/80 shadow-xs pr-8"
                  >
                    ${DATA_STRUCTURES_CATALOG.map(
                      (ds) =>
                        `<option value="${escapeHtml(ds.id)}" ${ds.id === selectedDsId ? 'selected' : ''}>${escapeHtml(ds.name)} (${ds.algorithmCount})</option>`
                    ).join('')}
                  </select>
                  ${icon('ChevronDown', 'w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none')}
                </div>
              </div>

              <div class="flex-1 overflow-y-auto space-y-1.5 px-1 py-0.5 min-h-0">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-600 px-1 pt-1 flex items-center justify-between">
                  <span>${escapeHtml(currentDsMeta.name)}</span>
                  <span class="font-mono tabular-nums">${structureAlgos.length}</span>
                </div>

                ${structureAlgos
                  .map((item) => {
                    const isSelected = item.id === currentAlgo.id;
                    return `
                    <button
                      type="button"
                      data-learn-select-algo="${escapeHtml(item.id)}"
                      class="nadi-btn-nav w-full text-left px-3 py-2.5 rounded-xl flex flex-col gap-1 transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-white/95 border-indigo-200 text-slate-900 shadow-[0_6px_18px_-6px_rgba(99,102,241,0.22)] ring-1 ring-indigo-300/60'
                          : 'border-transparent text-slate-700 hover:bg-white/85 hover:border-white'
                      }"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[14.5px] font-bold truncate ${isSelected ? 'text-indigo-700' : 'text-slate-900'}">
                          ${escapeHtml(item.name)}
                        </span>
                        <span class="text-[11px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                          item.difficulty === 'Easy'
                            ? 'bg-emerald-100/90 text-emerald-800'
                            : item.difficulty === 'Medium'
                            ? 'bg-amber-100/90 text-amber-800'
                            : 'bg-rose-100/90 text-rose-800'
                        }">
                          ${escapeHtml(item.difficulty)}
                        </span>
                      </div>
                      <span class="text-[12.5px] text-slate-600 line-clamp-1">${escapeHtml(item.shortDesc)}</span>
                    </button>
                  `;
                  })
                  .join('')}
              </div>

              <button
                type="button"
                id="learn-all-structures-btn"
                class="nadi-btn-secondary w-full py-2.5 px-3.5 rounded-xl text-sm font-semibold text-indigo-700 flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                ${icon('LayoutGrid', 'w-4 h-4 text-indigo-600')}
                <span>All Structures</span>
                ${icon('ArrowRight', 'w-4 h-4 nadi-icon-arrow-right')}
              </button>
            </aside>

            <div class="flex-1 min-w-0 grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
              <!-- Live Visualization Stage -->
              <div class="xl:col-span-6 nadi-glass rounded-2xl p-4 flex flex-col justify-between relative overflow-x-clip min-h-[430px] sm:min-h-[500px]">
                <svg
                  class="absolute bottom-0 inset-x-0 w-full h-32 pointer-events-none opacity-55"
                  viewBox="0 0 600 120"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M0,78 C155,22 330,110 600,34 L600,120 L0,120 Z" fill="rgba(224,231,255,0.48)" />
                  <path d="M0,96 C210,56 395,116 600,66 L600,120 L0,120 Z" fill="rgba(221,214,254,0.34)" />
                </svg>

                <div class="relative z-10 flex items-center justify-between text-xs sm:text-[13px] pb-2.5 mb-2 border-b border-indigo-100/80 gap-2">
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-slate-900 text-sm sm:text-[15px]">Live Visualization Canvas</span>
                    <span id="learn-vis-status-badge"></span>
                  </div>
                  <span class="font-mono text-xs sm:text-[13px] text-indigo-700 font-medium">
                    Time: ${escapeHtml(currentAlgo.timeComplexity)} · Space: ${escapeHtml(currentAlgo.spaceComplexity)}
                  </span>
                </div>

                <div id="learn-vis-canvas" class="w-full flex-1 relative z-10 overflow-x-auto overflow-y-visible flex items-center justify-center py-2"></div>

                <div class="relative z-10 pt-2.5 mt-2 border-t border-indigo-100/80 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] text-slate-600 font-mono">
                  <span id="learn-vis-footer-hint"></span>
                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      id="learn-bookmark-btn"
                      title="Bookmark algorithm in your Flask SQLite workspace"
                    ></button>
                    <button
                      type="button"
                      id="learn-try-practice-btn"
                      class="font-sans font-semibold text-indigo-700 hover:text-indigo-900 px-2.5 py-1 rounded-lg hover:bg-indigo-50/90 inline-flex items-center gap-1 cursor-pointer transition-all"
                    >
                      <span>Try in Practice</span>
                      ${icon('ArrowRight', 'w-3.5 h-3.5 nadi-icon-arrow-right')}
                    </button>
                  </div>
                </div>
              </div>

              <!-- Code & Dry Run Card -->
              <div class="xl:col-span-6 nadi-glass rounded-2xl overflow-x-clip flex flex-col min-h-[430px] sm:min-h-[500px]">
                <div class="flex flex-wrap items-center justify-between px-4 py-2.5 bg-white/75 border-b border-indigo-100/90 text-xs sm:text-sm gap-2 shrink-0">
                  <div class="flex items-center gap-1.5">
                    <button type="button" id="learn-tab-source">
                      ${icon('Code', 'w-4 h-4')}
                      <span>Code</span>
                    </button>
                    <button type="button" id="learn-tab-pseudocode">
                      ${icon('FileCode', 'w-4 h-4')}
                      <span>Pseudocode</span>
                    </button>
                  </div>

                  <div class="flex items-center gap-1.5">
                    <div id="learn-lang-switch" class="flex items-center bg-white/90 p-0.5 rounded-full border border-indigo-100 shadow-2xs">
                      <button type="button" id="learn-lang-python">Python</button>
                      <button type="button" id="learn-lang-java">Java</button>
                    </div>

                    <button
                      type="button"
                      id="learn-copy-btn"
                      class="p-2 text-slate-600 hover:text-indigo-700 rounded-lg hover:bg-white/95 border border-transparent hover:border-indigo-100 cursor-pointer transition-all"
                      title="Copy Code"
                    ></button>

                    <button
                      type="button"
                      id="learn-expand-btn"
                      class="p-2 text-slate-600 hover:text-indigo-700 rounded-lg hover:bg-white/95 border border-transparent hover:border-indigo-100 cursor-pointer transition-all"
                      title="Expand Code"
                    >
                      ${icon('Maximize2', 'w-4 h-4')}
                    </button>
                  </div>
                </div>

                <div id="learn-code-box" class="flex-1 bg-gradient-to-b from-[#f8faff]/95 to-[#f2f5ff]/95 p-4 font-mono text-[15px] leading-[1.65] text-slate-800 overflow-x-auto min-h-[240px] select-text"></div>

                <div id="learn-step-inspector" class="p-4 sm:p-5 bg-white/90 border-t border-indigo-200/70 space-y-3.5 shrink-0"></div>
              </div>
            </div>
          </div>
        </div>
        <div id="learn-modals-host"></div>
      </div>
    `;

    container.querySelector('#learn-change-algo-btn')?.addEventListener('click', (e) => {
      e.currentTarget?.blur?.();
      isAlgoPickerOpen = true;
      renderModals();
    });
    container.querySelector('#learn-run-btn')?.addEventListener('click', handleRunAlgorithm);
    container.querySelector('#learn-dry-run-btn')?.addEventListener('click', handleStartDryRun);
    container.querySelector('#learn-custom-input-btn')?.addEventListener('click', () => {
      showInputModal = true;
      renderModals();
    });

    container.querySelectorAll('[data-learn-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        runSpeedMs = Number(btn.getAttribute('data-learn-speed'));
        updateDynamicWorkspaceUI();
        if (isRunning && executionMode === 'run') {
          scheduleRunTick();
        }
      });
    });

    container.querySelector('#learn-prev-btn')?.addEventListener('click', (e) => {
      e.currentTarget?.blur?.();
      stepBackward();
    });
    container.querySelector('#learn-next-btn')?.addEventListener('click', (e) => {
      e.currentTarget?.blur?.();
      stepForward();
    });
    container.querySelector('#learn-reset-btn')?.addEventListener('click', (e) => {
      e.currentTarget?.blur?.();
      resetSteps();
    });

    container.querySelector('#learn-mobile-drawer-toggle')?.addEventListener('click', () => {
      mobileAlgoDrawerOpen = !mobileAlgoDrawerOpen;
      container.querySelector('#learn-mobile-drawer')?.classList.toggle('hidden', !mobileAlgoDrawerOpen);
    });
    container.querySelector('#learn-mobile-drawer-close')?.addEventListener('click', () => {
      mobileAlgoDrawerOpen = false;
      container.querySelector('#learn-mobile-drawer')?.classList.add('hidden');
    });

    container.querySelector('#learn-ds-select')?.addEventListener('change', (e) => {
      handleSelectDSFromCatalog(e.target.value);
    });

    container.querySelectorAll('[data-learn-select-algo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-learn-select-algo');
        const found = DS_ALGORITHMS.find((a) => a.id === id);
        if (found) handleSelectAlgorithmInternal(found);
      });
    });

    container.querySelector('#learn-all-structures-btn')?.addEventListener('click', () => {
      viewMode = 'catalog';
      renderAll();
    });

    container.querySelector('#learn-bookmark-btn')?.addEventListener('click', () => {
      if (!getAuthState().isAuthenticated) {
        window.dispatchEvent(new CustomEvent('nadi-open-auth', { detail: { mode: 'login' } }));
        return;
      }
      const algo = getCurrentAlgo();
      const nextBookmarked = !Boolean(progressByAlgo[algo.id]?.bookmarked);
      syncProgressForCurrentAlgo({ bookmarked: nextBookmarked });
      updateDynamicWorkspaceUI();
    });

    container.querySelector('#learn-try-practice-btn')?.addEventListener('click', () => {
      onNavigate('practice');
    });

    container.querySelector('#learn-tab-source')?.addEventListener('click', () => {
      codeTab = 'source';
      updateDynamicWorkspaceUI();
    });
    container.querySelector('#learn-tab-pseudocode')?.addEventListener('click', () => {
      codeTab = 'pseudocode';
      updateDynamicWorkspaceUI();
    });
    container.querySelector('#learn-lang-python')?.addEventListener('click', () => {
      language = 'python';
      updateDynamicWorkspaceUI();
    });
    container.querySelector('#learn-lang-java')?.addEventListener('click', () => {
      language = 'java';
      updateDynamicWorkspaceUI();
    });
    container.querySelector('#learn-copy-btn')?.addEventListener('click', handleCopyCode);
    container.querySelector('#learn-expand-btn')?.addEventListener('click', () => {
      isCodeExpanded = true;
      renderModals();
    });

    updateDynamicWorkspaceUI();
    renderModals();
  };

  // Single-mount keyboard listener
  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && isAlgoPickerOpen) {
      e.preventDefault();
      isAlgoPickerOpen = false;
      algoSearchQuery = '';
      selectedTopicFilter = 'All';
      renderModals();
      return;
    }

    if (showInputModal || isAlgoPickerOpen || isEditableElement(e.target)) return;

    if (e.key === 'Escape' && isCodeExpanded) {
      isCodeExpanded = false;
      renderModals();
      return;
    }

    if (viewMode !== 'workspace' || isCodeExpanded) return;

    const isSpace = e.key === ' ' || e.code === 'Space';

    if (dryRunCompleted) {
      if (isSpace && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    if (isSpace) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const canStepWithSpace =
        executionMode === 'dry-run' &&
        !isRunning &&
        steps.length > 0 &&
        currentStepIndex < steps.length - 1;

      if (!canStepWithSpace) return;

      e.preventDefault();
      e.stopPropagation();

      if (e.repeat || spaceKeyDown) return;
      spaceKeyDown = true;
      stepForward();
      return;
    }

    if (e.repeat) return;

    if (e.key === 'ArrowRight') {
      if (steps.length > 0 && currentStepIndex < steps.length - 1) {
        e.preventDefault();
        e.stopPropagation();
        stepForward();
      }
    } else if (e.key === 'ArrowLeft') {
      if (steps.length > 0 && currentStepIndex > 0) {
        e.preventDefault();
        e.stopPropagation();
        stepBackward();
      }
    } else if (e.key === 'r' || e.key === 'R' || e.key === 'Escape') {
      if (steps.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        resetSteps();
      }
    }
  };

  const handleKeyUp = (e) => {
    if (e.key === ' ' || e.code === 'Space') {
      const wasSpaceDown = spaceKeyDown;
      spaceKeyDown = false;
      if (
        (wasSpaceDown || dryRunCompleted) &&
        viewMode === 'workspace' &&
        !showInputModal &&
        !isAlgoPickerOpen &&
        !isCodeExpanded &&
        executionMode === 'dry-run' &&
        !isRunning &&
        !isEditableElement(e.target)
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
  };

  const handleWindowBlur = () => {
    spaceKeyDown = false;
  };

  const unsubscribeAuth = subscribeAuth(() => {
    loadUserProgress();
  });

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleWindowBlur);

  renderAll();
  if (getAuthState().isAuthenticated) {
    loadUserProgress();
  }

  return {
    update({ selectedAlgorithmId: nextAlgoId }) {
      if (nextAlgoId && nextAlgoId !== currentAlgoId) {
        applyInitialSelectedId(nextAlgoId);
        isAdvancing = false;
        spaceKeyDown = false;
        stopRunTimer();
        isRunning = false;
        runCompleted = false;
        dryRunCompleted = false;
        executionMode = 'dry-run';
        customInputText = '';
        activeCustomInput = undefined;
        currentStepIndex = 0;
        initStepsForCurrentAlgo();
        renderAll();
        syncProgressForCurrentAlgo({ lastStepIndex: 0 });
      }
    },
    destroy() {
      destroyed = true;
      unsubscribeAuth();
      stopRunTimer();
      if (advanceTimer) clearTimeout(advanceTimer);
      if (copyTimer) clearTimeout(copyTimer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    }
  };
}
