import { escapeHtml } from '../../utils/dom.js';
import { icon } from '../../utils/icons.js';

export function renderStackVisualizer(container, state) {
  const {
    items = [],
    topIndex,
    maxCapacity = 6,
    poppedItem,
    pushedItem,
    statusMessage,
    isOverflow,
    isUnderflow
  } = state || {};

  const stackItemsHtml =
    items.length === 0
      ? `
        <div class="w-full h-full flex flex-col items-center justify-center text-sm text-slate-600 font-sans gap-1.5">
          ${icon('Layers', 'w-7 h-7 text-indigo-400 mb-1')}
          <span class="font-semibold text-slate-700">Stack is Empty</span>
          <span class="text-xs text-slate-500">Push elements onto stack</span>
        </div>
      `
      : items
          .map((val, idx) => {
            const isTop = idx === topIndex;
            return `
              <div class="w-full h-12 rounded-xl flex items-center justify-between px-4 font-mono font-bold text-base sm:text-[17px] transition-all duration-300 relative overflow-hidden ${
                isTop
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_8px_20px_-4px_rgba(99,102,241,0.45)] -translate-y-0.5'
                  : 'bg-white border border-indigo-300 text-slate-900 shadow-xs'
              }">
                <div class="flex items-center gap-2">
                  <span class="tabular-nums">${escapeHtml(val)}</span>
                </div>
                <div class="flex items-center gap-2">
                  ${
                    isTop
                      ? `<span class="text-[11px] px-2 py-0.5 rounded bg-white/25 text-white uppercase font-bold">TOP</span>`
                      : ''
                  }
                  <span class="text-xs font-medium tabular-nums ${isTop ? 'text-indigo-100' : 'text-slate-500'}">
                    [${idx}]
                  </span>
                </div>
              </div>
            `;
          })
          .join('');

  const pct = Math.min(100, (items.length / Math.max(1, maxCapacity)) * 100);

  container.innerHTML = `
    <div class="w-full h-full flex flex-col sm:flex-row items-center justify-center p-3 gap-7 select-none ds-3d-perspective overflow-y-auto">
      <div class="flex flex-col items-center shrink-0">
        <div class="mb-2 text-xs sm:text-[13px] font-mono text-indigo-800 flex items-center gap-1.5 font-bold">
          ${icon('ArrowDown', 'w-4 h-4 text-indigo-600')}
          <span>TOP OF STACK (LIFO)</span>
        </div>

        <div class="w-56 sm:w-64 h-64 sm:h-72 border-l-2 border-r-2 border-b-2 border-indigo-400 rounded-b-2xl bg-gradient-to-b from-white/60 to-indigo-50/90 flex flex-col-reverse justify-start p-3 gap-2 relative ds-3d-chamber overflow-hidden">
          ${stackItemsHtml}
        </div>

        <div class="w-64 sm:w-72 h-3 bg-gradient-to-r from-indigo-200 via-violet-300 to-indigo-200 rounded-b-lg shadow-xs mt-0.5"></div>
        <div class="mt-2 text-xs font-mono text-slate-600 font-medium">
          Base of Stack (idx: 0)
        </div>
      </div>

      <div class="flex flex-col gap-3.5 max-w-sm w-full">
        <div class="p-4 sm:p-5 rounded-2xl bg-white/90 border border-indigo-200 shadow-xs space-y-3">
          <div class="text-sm font-bold text-slate-900 flex items-center justify-between">
            <span class="flex items-center gap-2">
              ${icon('Layers', 'w-4.5 h-4.5 text-indigo-600')}
              <span>Stack Inspector</span>
            </span>
            <span class="font-mono text-indigo-800 text-sm font-bold px-2.5 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 tabular-nums">
              TOP = ${escapeHtml(topIndex)}
            </span>
          </div>

          <div class="flex items-center justify-between text-sm text-slate-700 font-mono tabular-nums">
            <span>Elements:</span>
            <span><strong class="text-slate-950 text-base">${items.length}</strong> / ${escapeHtml(maxCapacity)}</span>
          </div>

          <div class="w-full h-3 bg-indigo-50 rounded-full overflow-hidden p-0.5 border border-indigo-200">
            <div class="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 rounded-full transition-all duration-300" style="width: ${pct}%"></div>
          </div>
        </div>

        ${
          poppedItem !== undefined && poppedItem !== null
            ? `
          <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-sm font-mono flex items-center gap-2.5 shadow-xs">
            ${icon('ArrowLeft', 'w-4.5 h-4.5 text-rose-600 shrink-0')}
            <span>Popped from TOP: <strong class="text-rose-950 text-base font-bold">${escapeHtml(poppedItem)}</strong></span>
          </div>
        `
            : ''
        }

        ${
          pushedItem !== undefined && pushedItem !== null
            ? `
          <div class="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-mono flex items-center gap-2.5 shadow-xs">
            ${icon('ArrowDown', 'w-4.5 h-4.5 text-emerald-600 shrink-0')}
            <span>Pushed to TOP: <strong class="text-emerald-950 text-base font-bold">${escapeHtml(pushedItem)}</strong></span>
          </div>
        `
            : ''
        }

        ${
          isOverflow
            ? `
          <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-sm font-mono flex items-center gap-2 shadow-xs">
            ${icon('AlertCircle', 'w-4.5 h-4.5 text-rose-600 shrink-0')}
            <span>Stack Overflow! Max capacity reached.</span>
          </div>
        `
            : ''
        }

        ${
          isUnderflow
            ? `
          <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-sm font-mono flex items-center gap-2 shadow-xs">
            ${icon('AlertCircle', 'w-4.5 h-4.5 text-amber-600 shrink-0')}
            <span>Stack Underflow! Stack is empty.</span>
          </div>
        `
            : ''
        }

        ${
          statusMessage
            ? `
          <div class="text-sm text-slate-800 bg-white/90 border border-indigo-200 p-3.5 rounded-2xl font-mono shadow-2xs leading-relaxed">
            ${escapeHtml(statusMessage)}
          </div>
        `
            : ''
        }
      </div>
    </div>
  `;
}
