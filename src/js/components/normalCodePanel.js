import { escapeHtml } from '../utils/dom.js';
import { icon } from '../utils/icons.js';

function getEventStyle(kind, condResult) {
  switch (kind) {
    case 'condition':
      return condResult
        ? { badge: 'Condition · True', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
        : { badge: 'Condition · False', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'call':
      return { badge: 'Method Call', cls: 'bg-violet-50 text-violet-700 border-violet-200' };
    case 'return':
      return { badge: 'Return', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'output':
      return { badge: 'Stdout', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
    case 'input-wait':
      return { badge: 'Waiting for Input', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'input-read':
      return { badge: 'Input Read', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'assign':
      return { badge: 'Variable Update', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'complete':
      return { badge: 'Completed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    default:
      return { badge: 'Execution', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}

export function renderNormalCodePanel(container, { activeTab, dryRunSteps, currentStepIdx, waitingPrompt }) {
  const activeStep =
    dryRunSteps.length > 0 && currentStepIdx < dryRunSteps.length
      ? dryRunSteps[currentStepIdx]
      : null;

  const changedSet = new Set(activeStep?.normalTrace?.changedVars || []);

  if (activeTab === 'variables') {
    const entries = activeStep ? Object.entries(activeStep.variables || {}) : [];
    container.innerHTML = `
      <div class="w-full h-full p-3 font-mono text-[14px] sm:text-[15px]">
        ${
          entries.length > 0
            ? `
          <div class="rounded-2xl border border-indigo-200/80 bg-white/90 overflow-hidden shadow-xs">
            <div class="grid grid-cols-12 px-4 py-3 bg-indigo-50/80 border-b border-indigo-100 font-semibold text-slate-700 text-xs sm:text-sm font-sans">
              <div class="col-span-4">Variable</div>
              <div class="col-span-6">Current Value</div>
              <div class="col-span-2 text-right">State</div>
            </div>
            <div class="divide-y divide-indigo-50">
              ${entries
                .map(([name, val]) => {
                  const isChanged = changedSet.has(name);
                  return `
                  <div class="grid grid-cols-12 px-4 py-3 items-center transition-colors ${
                    isChanged ? 'bg-indigo-50/85' : 'hover:bg-indigo-50/40'
                  }">
                    <div class="col-span-4 text-indigo-800 font-bold truncate">${escapeHtml(name)}</div>
                    <div class="col-span-6 text-emerald-800 font-semibold break-all">${escapeHtml(val)}</div>
                    <div class="col-span-2 text-right">
                      ${
                        isChanged
                          ? '<span class="text-xs font-sans font-bold text-indigo-700">Updated</span>'
                          : '<span class="text-xs text-slate-400">—</span>'
                      }
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>
          </div>
        `
            : `
          <div class="h-full min-h-[260px] flex items-center justify-center text-sm sm:text-base text-slate-500 text-center px-4 font-sans">
            ${
              activeStep
                ? 'No variables currently in scope at this step.'
                : 'Click Dry Run to inspect live variables at every step.'
            }
          </div>
        `
        }
      </div>
    `;
    return;
  }

  if (activeTab === 'stack') {
    const stack = activeStep?.callStack || [];
    container.innerHTML = `
      <div class="w-full h-full p-4 font-mono text-[14px] sm:text-[15px] space-y-3">
        <div class="flex items-center justify-between font-sans">
          <span class="text-sm text-slate-700 font-semibold">
            Method / Function Call Stack
          </span>
          ${
            activeStep
              ? `
            <span class="text-xs sm:text-[13px] font-mono text-violet-800 bg-violet-50 border border-violet-200 px-3 py-1 rounded-lg font-bold tabular-nums">
              Depth: ${stack.length}
            </span>
          `
              : ''
          }
        </div>
        ${
          activeStep && stack.length > 0
            ? `
          <div class="space-y-2.5">
            ${[...stack]
              .reverse()
              .map((frame, revIdx) => {
                const actualIdx = stack.length - revIdx;
                const isTop = revIdx === 0;
                return `
                  <div class="p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                    isTop
                      ? 'bg-gradient-to-r from-indigo-50 to-violet-50 border-indigo-300 text-indigo-950 shadow-sm'
                      : 'bg-white/90 border-indigo-100 text-slate-700'
                  }">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <span class="font-bold truncate">${escapeHtml(frame)}</span>
                    </div>
                    <span class="text-xs font-sans font-semibold px-2.5 py-1 rounded-lg shrink-0 ${
                      isTop ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                    }">
                      ${isTop ? 'Active Frame' : `Frame #${actualIdx}`}
                    </span>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
            : `
          <div class="min-h-[240px] flex items-center justify-center text-sm sm:text-base text-slate-500 text-center px-4 font-sans">
            No active call stack frames. Click Dry Run to trace method calls and recursion.
          </div>
        `
        }
      </div>
    `;
    return;
  }

  // Default Tab: Execution Flow & Live Memory Inspector
  if (!activeStep) {
    container.innerHTML = `
      <div class="w-full h-full min-h-[340px] flex flex-col items-center justify-center p-6 text-center">
        <div class="w-13 h-13 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mb-4 shadow-xs">
          ${icon('Code2', 'w-6.5 h-6.5 text-indigo-600')}
        </div>
        <h3 class="text-lg font-bold text-slate-900">Normal Code Execution Inspector</h3>
        <p class="text-[15.5px] sm:text-base text-slate-600 max-w-md mt-2 leading-relaxed">
          Write any general-purpose program in Java, Python, C++, or C with functions,
          variables, loops, conditions, arrays, and custom <code class="text-indigo-700 font-mono bg-indigo-50 px-1.5 py-0.5 rounded">stdin</code> input.
          Click <strong class="text-indigo-700">Run</strong> to execute or
          <strong class="text-violet-700">Dry Run</strong> to trace execution.
        </p>
      </div>
    `;
    return;
  }

  const eventStyle = getEventStyle(
    activeStep.normalTrace?.kind,
    activeStep.normalTrace?.conditionResult
  );
  const varEntries = Object.entries(activeStep.variables || {});
  const arraysEntries = Object.entries(activeStep.normalTrace?.arraysSnapshot || {});
  const historySlice = dryRunSteps.slice(Math.max(0, currentStepIdx - 5), currentStepIdx + 1);

  container.innerHTML = `
    <div class="w-full h-full p-2.5 sm:p-3.5 flex flex-col gap-3.5 font-mono text-sm overflow-y-auto">
      <div class="p-4 rounded-2xl bg-gradient-to-r from-white/95 via-indigo-50/70 to-sky-50/60 border-l-4 border-indigo-600 border-y border-r border-indigo-200/80 shadow-xs space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="px-3 py-0.5 rounded-lg text-xs font-sans font-bold border ${eventStyle.cls}">
            ${escapeHtml(eventStyle.badge)}
          </span>
          <span class="text-xs sm:text-[13px] text-slate-600 tabular-nums font-semibold">
            Line <strong class="text-indigo-800">${escapeHtml(activeStep.activeLine)}</strong> · Frame
            <strong class="text-violet-800">
              ${escapeHtml((activeStep.callStack && activeStep.callStack[activeStep.callStack.length - 1]) || 'main()')}
            </strong>
          </span>
        </div>

        <div class="text-[16px] sm:text-[17px] text-slate-900 font-semibold font-sans leading-[1.6]">
          ${escapeHtml(activeStep.explanation)}
        </div>

        ${
          activeStep.normalTrace?.kind === 'condition'
            ? `
          <div class="flex items-center gap-2 pt-0.5 text-xs sm:text-sm font-sans">
            ${
              activeStep.normalTrace.conditionResult
                ? `
              <span class="inline-flex items-center gap-1.5 text-emerald-800 font-semibold">
                ${icon('CheckCircle2', 'w-4 h-4 text-emerald-600')}
                Branch condition is true — entering body
              </span>
            `
                : `
              <span class="inline-flex items-center gap-1.5 text-amber-800 font-semibold">
                ${icon('XCircle', 'w-4 h-4 text-amber-600')}
                Branch condition is false — skipping/exiting
              </span>
            `
            }
          </div>
        `
            : ''
        }

        ${
          waitingPrompt
            ? `
          <div class="mt-1 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-sans flex items-center gap-2">
            ${icon('Keyboard', 'w-4 h-4 text-amber-600 shrink-0')}
            <span>
              Paused waiting for runtime input (${escapeHtml(waitingPrompt.scannerMethod)}() at Line ${escapeHtml(waitingPrompt.line)}) — submit input above to continue.
            </span>
          </div>
        `
            : ''
        }
      </div>

      <div class="rounded-2xl bg-white/85 border border-indigo-200/70 overflow-hidden">
        <div class="px-4 py-2.5 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between font-sans">
          <span class="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
            ${icon('Terminal', 'w-4 h-4 text-indigo-600')}
            Live Scope Variables (${varEntries.length})
          </span>
          ${
            changedSet.size > 0
              ? `
            <span class="text-xs text-indigo-700 font-mono font-semibold">
              Updated: ${escapeHtml(Array.from(changedSet).join(', '))}
            </span>
          `
              : ''
          }
        </div>
        ${
          varEntries.length > 0
            ? `
          <div class="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${varEntries
              .map(([name, val]) => {
                const isChanged = changedSet.has(name);
                return `
                <div class="px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-[14px] sm:text-[15px] transition-colors ${
                  isChanged
                    ? 'bg-indigo-50 border-indigo-300 text-slate-900 shadow-2xs'
                    : 'bg-white/95 border-indigo-100 text-slate-700'
                }">
                  <span class="text-indigo-800 font-bold truncate">${escapeHtml(name)}</span>
                  <span class="text-emerald-800 font-bold truncate max-w-[60%]" title="${escapeHtml(val)}">
                    ${escapeHtml(val)}
                  </span>
                </div>
              `;
              })
              .join('')}
          </div>
        `
            : `
          <div class="px-4 py-3.5 text-sm text-slate-500 font-sans">
            No local variables declared yet.
          </div>
        `
        }
      </div>

      ${
        arraysEntries.length > 0
          ? `
        <div class="rounded-2xl bg-white/85 border border-indigo-200/70 overflow-hidden">
          <div class="px-4 py-2.5 bg-indigo-50/70 border-b border-indigo-100 flex items-center gap-1.5 text-xs sm:text-sm font-bold font-sans text-slate-800">
            ${icon('Box', 'w-4 h-4 text-emerald-600')}
            <span>Arrays in Memory</span>
          </div>
          <div class="p-3.5 space-y-3">
            ${arraysEntries
              .map(([arrName, arrData]) => {
                const items = Array.isArray(arrData) ? arrData : [];
                return `
                <div class="space-y-2">
                  <div class="text-xs sm:text-sm text-indigo-800 font-bold">
                    ${escapeHtml(arrName)} <span class="text-slate-500 font-normal">(length: ${items.length})</span>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    ${items
                      .map(
                        (el, idx) => `
                      <div class="flex flex-col items-center rounded-xl bg-gradient-to-b from-white to-indigo-50/85 border border-indigo-200 px-3 py-1.5 min-w-[46px] shadow-2xs">
                        <span class="text-[15px] font-bold text-slate-900">${escapeHtml(el)}</span>
                        <span class="text-[11px] text-slate-500 font-semibold">[${idx}]</span>
                      </div>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      <div class="rounded-2xl bg-white/85 border border-indigo-200/70 overflow-hidden">
        <div class="px-4 py-2.5 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between font-sans">
          <span class="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
            ${icon('GitBranch', 'w-4 h-4 text-violet-600')}
            <span>Execution Flow History</span>
          </span>
          <span class="text-xs text-slate-600 flex items-center gap-1 font-mono">
            ${icon('Layers', 'w-3.5 h-3.5')}
            ${escapeHtml((activeStep.callStack || []).join(' → '))}
          </span>
        </div>
        <div class="divide-y divide-indigo-50">
          ${historySlice
            .map((s) => {
              const isCurrent = s.stepNumber === activeStep.stepNumber;
              const kind = s.normalTrace?.kind;
              return `
              <div class="px-4 py-2.5 flex items-center justify-between gap-2 text-[13.5px] sm:text-sm ${
                isCurrent ? 'bg-indigo-50/90 text-slate-950 font-semibold' : 'text-slate-600'
              }">
                <div class="flex items-center gap-2 min-w-0 font-sans">
                  <span class="text-xs font-mono text-slate-500 tabular-nums shrink-0">#${s.stepNumber}</span>
                  ${kind === 'call' ? icon('ArrowUpRight', 'w-3.5 h-3.5 text-violet-600 shrink-0') : ''}
                  ${kind === 'return' ? icon('CornerDownLeft', 'w-3.5 h-3.5 text-indigo-600 shrink-0') : ''}
                  <span class="truncate">${escapeHtml(s.explanation)}</span>
                </div>
                <span class="text-xs text-indigo-700 font-mono tabular-nums shrink-0 font-semibold">L${escapeHtml(s.activeLine)}</span>
              </div>
            `;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;
}
