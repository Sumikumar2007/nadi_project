import { escapeHtml } from '../../utils/dom.js';
import { icon } from '../../utils/icons.js';

export function renderHashTableVisualizer(container, state) {
  const { mode, buckets = [], currentOperation } = state || {};

  const bucketsHtml = buckets
    .map((b) => {
      const isTargetBucket = currentOperation && currentOperation.computedIndex === b.index;
      const isProbed = currentOperation?.probingIndices?.includes(b.index);

      const entriesHtml =
        b.entries.length === 0
          ? '<span class="text-sm font-mono text-slate-500 px-2">empty bucket</span>'
          : b.entries
              .map(
                (entry, eIdx) => `
              ${eIdx > 0 ? icon('ArrowRight', 'w-4 h-4 text-indigo-600 shrink-0') : ''}
              <div class="px-3.5 py-2 rounded-xl bg-white border border-indigo-300 flex items-center gap-2 font-mono text-sm text-slate-900 shadow-2xs shrink-0">
                <span class="text-indigo-700 font-bold">${escapeHtml(entry.key)}</span>
                <span class="text-slate-400">:</span>
                <span class="text-emerald-700 font-bold">${escapeHtml(entry.val)}</span>
              </div>
            `
              )
              .join('');

      return `
        <div class="flex items-center gap-3.5 p-3 rounded-2xl transition-all duration-300 ${
          isTargetBucket
            ? 'bg-gradient-to-r from-sky-50 to-indigo-50 border-2 border-indigo-500 shadow-md -translate-y-0.5'
            : isProbed
            ? 'bg-amber-50 border border-amber-300 shadow-xs'
            : 'bg-white/90 border border-indigo-200 hover:border-indigo-300 shadow-2xs'
        }">
          <div class="w-28 sm:w-32 h-13 rounded-xl border flex flex-col items-center justify-center font-mono font-bold text-sm shrink-0 ${
            isTargetBucket
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'bg-indigo-50 border-indigo-200 text-indigo-800'
          }">
            <span>Bucket [${escapeHtml(b.index)}]</span>
            <span class="text-xs font-medium ${isTargetBucket ? 'text-indigo-100' : 'text-slate-600'}">
              ${b.entries.length} items
            </span>
          </div>

          <div class="flex items-center gap-2.5 overflow-x-auto py-1">
            ${entriesHtml}
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="w-full h-full flex flex-col p-2.5 select-none overflow-y-auto ds-3d-perspective">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-white/90 border border-indigo-200 shadow-xs">
        <div class="flex items-center gap-2">
          ${icon('Hash', 'w-4.5 h-4.5 text-indigo-600')}
          <span class="text-sm font-bold text-slate-900 font-mono">
            ${mode === 'chaining' ? 'Separate Chaining (Linked Buckets)' : 'Open Addressing (Linear Probing)'}
          </span>
        </div>

        ${
          currentOperation
            ? `
          <div class="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-mono">
            ${
              currentOperation.hashFormula
                ? `
              <span class="px-3 py-1 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
                Formula: ${escapeHtml(currentOperation.hashFormula)}
              </span>
            `
                : ''
            }
            ${
              currentOperation.computedIndex !== undefined
                ? `
              <span class="px-3 py-1 rounded-xl bg-indigo-600 text-white font-bold shadow-xs">
                Target: Bucket [${escapeHtml(currentOperation.computedIndex)}]
              </span>
            `
                : ''
            }
            ${
              currentOperation.collisionOccurred
                ? `
              <span class="px-3 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 font-bold flex items-center gap-1.5">
                ${icon('Zap', 'w-4 h-4 text-amber-600')}
                Collision Handled
              </span>
            `
                : ''
            }
          </div>
        `
            : ''
        }
      </div>

      <div class="flex-1 space-y-3 overflow-y-auto pr-1">
        ${bucketsHtml}
      </div>
    </div>
  `;
}
