import { escapeHtml } from '../../utils/dom.js';
import { icon } from '../../utils/icons.js';

export function renderQueueVisualizer(container, state) {
  const { isCircular, slots = [], front, rear, capacity, activeAction, lastProcessedVal } = state || {};

  const slotsHtml = slots
    .map((val, idx) => {
      const isFront = idx === front && val !== null;
      const isRear = idx === rear && val !== null;
      const isEmpty = val === null;

      return `
        <div class="flex flex-col items-center gap-2">
          <div class="h-7 flex items-center gap-1 text-[11px] font-mono font-bold">
            ${
              isFront
                ? `<span class="px-2 py-0.5 rounded-lg bg-rose-600 text-white shadow-2xs font-bold">FRONT</span>`
                : ''
            }
            ${
              isRear
                ? `<span class="px-2 py-0.5 rounded-lg bg-indigo-600 text-white shadow-2xs font-bold">REAR</span>`
                : ''
            }
          </div>

          <div class="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-2xl border-2 flex flex-col items-center justify-center font-mono font-bold text-lg sm:text-xl transition-all duration-300 relative overflow-hidden ${
            isEmpty
              ? 'bg-indigo-50/50 border-dashed border-indigo-300 text-slate-400'
              : isFront
              ? 'bg-gradient-to-b from-sky-500 to-blue-600 border-blue-600 text-white shadow-md -translate-y-0.5'
              : isRear
              ? 'bg-gradient-to-b from-indigo-500 to-violet-600 border-indigo-600 text-white shadow-md -translate-y-0.5'
              : 'bg-white border-indigo-300 text-slate-900 shadow-xs'
          }">
            ${
              !isEmpty
                ? '<div class="absolute inset-x-0 top-0 h-2 bg-gradient-to-b from-white/35 to-transparent pointer-events-none"></div>'
                : ''
            }
            <span class="tabular-nums">${isEmpty ? '—' : escapeHtml(val)}</span>
          </div>

          <div class="font-mono text-xs sm:text-[13px] text-slate-600 font-semibold tabular-nums">
            [${idx}]
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="w-full h-full flex flex-col items-center justify-center p-2.5 select-none overflow-x-auto ds-3d-perspective">
      <div class="mb-3.5 flex flex-wrap items-center gap-2.5">
        <span class="px-4 py-1.5 rounded-xl text-sm font-semibold bg-white/90 text-indigo-800 border border-indigo-200 shadow-xs">
          ${isCircular ? 'Circular Queue (Ring Buffer)' : 'Linear Queue (FIFO)'}
        </span>
        ${
          isCircular
            ? `
          <span class="text-xs sm:text-sm text-slate-700 flex items-center gap-1.5 font-mono px-3 py-1.5 rounded-xl bg-white/85 border border-indigo-200">
            ${icon('RotateCw', 'w-4 h-4 text-indigo-600')}
            rear = (rear + 1) % ${escapeHtml(capacity)}
          </span>
        `
            : ''
        }
      </div>

      <div class="flex items-center gap-4 max-w-full pb-3 px-2">
        <div class="flex flex-col items-center text-xs font-mono text-rose-700 font-bold gap-1.5">
          <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-300 shadow-xs">
            ${icon('ArrowRight', 'w-5 h-5 text-rose-600')}
          </div>
          <span class="text-[11px] tracking-wider uppercase text-rose-700 font-bold">FRONT (DEQUEUE)</span>
        </div>

        <div class="relative p-4 sm:p-5 bg-white/80 border-2 border-indigo-300 rounded-3xl shadow-[0_12px_28px_-8px_rgba(99,102,241,0.18)] flex items-center gap-3.5">
          ${slotsHtml}
        </div>

        <div class="flex flex-col items-center text-xs font-mono text-emerald-700 font-bold gap-1.5">
          <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 shadow-xs">
            ${icon('ArrowRight', 'w-5 h-5 text-emerald-600')}
          </div>
          <span class="text-[11px] tracking-wider uppercase text-emerald-700 font-bold">REAR (ENQUEUE)</span>
        </div>
      </div>

      <div class="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm font-mono text-slate-700 bg-white/90 border border-indigo-200 px-5 py-2.5 rounded-2xl shadow-xs tabular-nums">
        <div>FRONT: <strong class="text-rose-600 font-bold text-base">[${escapeHtml(front)}]</strong></div>
        <span class="text-slate-300">·</span>
        <div>REAR: <strong class="text-indigo-700 font-bold text-base">[${escapeHtml(rear)}]</strong></div>
        <span class="text-slate-300">·</span>
        <div>Capacity: <strong class="text-slate-950 font-bold">${escapeHtml(capacity)}</strong></div>
        ${
          lastProcessedVal !== undefined && lastProcessedVal !== null
            ? `
          <span class="text-slate-300">·</span>
          <div class="flex items-center gap-1.5 text-emerald-800">
            ${icon('Sparkles', 'w-4 h-4 text-emerald-600')}
            <span>${activeAction === 'enqueue' ? 'Enqueued:' : 'Dequeued:'} <strong class="text-emerald-950 text-base">${escapeHtml(lastProcessedVal)}</strong></span>
          </div>
        `
            : ''
        }
      </div>
    </div>
  `;
}
