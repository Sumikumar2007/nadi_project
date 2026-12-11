import { escapeHtml } from '../../utils/dom.js';

export function renderStringVisualizer(container, state) {
  const {
    characters = [],
    pointers = [],
    highlightedIndices = [],
    windowRange,
    comparison,
    frequencyMap
  } = state || {};

  const pointersHtml = characters
    .map((_, idx) => {
      const ptrs = pointers.filter((p) => p.index === idx);
      return `
        <div class="w-14 sm:w-[60px] flex flex-col items-center justify-end shrink-0">
          ${ptrs
            .map(
              (p) => `
            <div class="flex flex-col items-center text-xs sm:text-[13px] font-mono font-bold text-indigo-800">
              <span class="px-2.5 py-0.5 rounded-lg bg-white border border-indigo-300 shadow-xs whitespace-nowrap">
                ${escapeHtml(p.name)}
              </span>
              <span class="text-sm -mt-1 font-black text-indigo-600">▼</span>
            </div>
          `
            )
            .join('')}
        </div>
      `;
    })
    .join('');

  const charsHtml = characters
    .map((ch, idx) => {
      const isInWindow = windowRange && idx >= windowRange[0] && idx <= windowRange[1];
      const isHighlighted = highlightedIndices.includes(idx);

      let bgClass = 'bg-gradient-to-b from-white to-indigo-50 border-indigo-300 text-slate-900';
      let shadowClass = 'shadow-[0_10px_22px_-6px_rgba(79,70,229,0.16),inset_0_1px_1px_rgba(255,255,255,0.95)]';
      let elevationClass = 'hover:-translate-y-1';

      if (comparison && (comparison.idx1 === idx || comparison.idx2 === idx)) {
        if (comparison.match) {
          bgClass = 'bg-gradient-to-b from-emerald-500 to-teal-600 border-emerald-600 text-white';
          shadowClass = 'ring-2 ring-emerald-300 shadow-[0_12px_24px_-4px_rgba(16,185,129,0.4)] -translate-y-1.5 scale-105';
        } else {
          bgClass = 'bg-gradient-to-b from-orange-500 to-rose-600 border-rose-600 text-white';
          shadowClass = 'ring-2 ring-rose-300 shadow-[0_12px_24px_-4px_rgba(244,63,94,0.4)] -translate-y-1.5 scale-105';
        }
      } else if (isInWindow) {
        bgClass = 'bg-gradient-to-b from-violet-500 to-purple-600 border-purple-600 text-white';
        shadowClass = 'ring-2 ring-purple-300 shadow-[0_10px_22px_-4px_rgba(147,51,234,0.36)] -translate-y-1';
      } else if (isHighlighted) {
        bgClass = 'bg-gradient-to-b from-sky-500 to-blue-600 border-blue-600 text-white';
        shadowClass = 'ring-2 ring-sky-300 shadow-[0_10px_22px_-4px_rgba(59,130,246,0.36)] -translate-y-1';
      }

      const displayChar = ch === ' ' ? '␣' : ch;

      return `
        <div class="flex flex-col items-center gap-2 transition-all duration-300 shrink-0">
          <div class="w-14 h-16 sm:w-[60px] sm:h-[68px] rounded-2xl border-2 flex flex-col items-center justify-center font-mono font-bold text-xl sm:text-[22px] transition-all duration-300 transform relative overflow-hidden ${bgClass} ${shadowClass} ${elevationClass}">
            <div class="absolute inset-x-0 top-0 h-2 bg-gradient-to-b from-white/40 to-transparent pointer-events-none"></div>
            <span>${escapeHtml(displayChar)}</span>
          </div>
          <div class="font-mono text-sm text-slate-600 font-semibold tabular-nums">
            ${idx}
          </div>
        </div>
      `;
    })
    .join('');

  const freqEntries = frequencyMap ? Object.entries(frequencyMap) : [];
  const freqHtml =
    freqEntries.length > 0
      ? `
        <div class="mt-4 p-4 rounded-2xl bg-white/85 border border-indigo-200 flex flex-wrap gap-2.5 items-center justify-center shadow-xs">
          <span class="text-sm font-semibold text-slate-700 mr-1">Frequency Map:</span>
          ${freqEntries
            .map(
              ([char, count]) => `
            <div class="px-3.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-sm font-mono text-slate-800 flex items-center gap-1.5">
              <span class="font-bold text-indigo-700">'${escapeHtml(char)}'</span>:
              <span class="text-emerald-700 font-bold text-base tabular-nums">${escapeHtml(count)}</span>
            </div>
          `
            )
            .join('')}
        </div>
      `
      : '';

  const comparisonHtml = comparison
    ? `
      <div class="mt-4 px-4 py-2 rounded-xl text-sm font-mono font-bold flex items-center gap-2 border shadow-xs ${
        comparison.match
          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
          : 'bg-rose-50 text-rose-800 border-rose-300'
      }">
        <span>${comparison.match ? '✓ Symmetric Match' : '✗ Character Mismatch'}</span>
        <span class="font-normal opacity-85">(idx ${escapeHtml(comparison.idx1)} vs ${escapeHtml(comparison.idx2)})</span>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="w-full h-full flex flex-col items-center justify-center p-2.5 select-none overflow-y-auto ds-3d-perspective">
      <div class="overflow-x-auto max-w-full flex flex-col items-center py-2.5 px-2">
        <div class="flex items-end justify-center gap-3.5 h-11 mb-2 shrink-0">
          ${pointersHtml}
        </div>
        <div class="flex items-center justify-center gap-3.5 pb-3 px-2 shrink-0">
          ${charsHtml}
        </div>
      </div>
      ${freqHtml}
      ${comparisonHtml}
    </div>
  `;
}
