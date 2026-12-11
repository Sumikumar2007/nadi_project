import { escapeHtml } from '../../utils/dom.js';

const animStateByContainer = new WeakMap();

export function renderArrayVisualizer(container, state) {
  const {
    items = [],
    pointers = [],
    highlightedIndices = [],
    comparingIndices = [],
    swappedIndices = [],
    sortedIndices = [],
    range
  } = state || {};

  // Cancel any pending animation timers/rafs on this container
  const prevAnim = animStateByContainer.get(container);
  if (prevAnim) {
    if (prevAnim.raf1) cancelAnimationFrame(prevAnim.raf1);
    if (prevAnim.raf2) cancelAnimationFrame(prevAnim.raf2);
    if (prevAnim.timerId) clearTimeout(prevAnim.timerId);
  }

  if (!items || items.length === 0) {
    animStateByContainer.delete(container);
    container.innerHTML = `
      <div class="w-full h-full flex flex-col items-center justify-center p-6 select-none ds-3d-perspective">
        <div class="flex flex-col items-center justify-center gap-4 py-8">
          <div class="flex items-center gap-3.5">
            ${[0, 1, 2, 3, 4]
              .map(
                (i) => `
              <div class="flex flex-col items-center gap-2">
                <div class="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl border-2 border-dashed border-indigo-300 bg-white/75 flex items-center justify-center font-mono text-slate-500 text-sm font-medium">
                  null
                </div>
                <div class="font-mono text-sm text-slate-600 font-semibold">[${i}]</div>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="text-sm font-mono text-slate-700 px-4 py-2.5 rounded-xl bg-white/85 border border-indigo-200 shadow-xs">
            Array initialized (0 elements) · Ready for operations
          </div>
        </div>
      </div>
    `;
    return;
  }

  // Check if we need a swap animation
  let shouldAnimate = false;
  let i1 = -1;
  let i2 = -1;
  if (swappedIndices && swappedIndices.length >= 2) {
    const rawA = swappedIndices[0];
    const rawB = swappedIndices[1];
    if (typeof rawA === 'number' && typeof rawB === 'number' && rawA !== rawB) {
      i1 = Math.min(rawA, rawB);
      i2 = Math.max(rawA, rawB);
      if (i1 >= 0 && i2 < items.length) {
        shouldAnimate = true;
      }
    }
  }

  const pointersHtml = items
    .map((_, idx) => {
      const ptrs = pointers.filter((p) => p.index === idx);
      return `
        <div class="w-16 sm:w-[70px] flex flex-col items-center justify-end shrink-0">
          ${ptrs
            .map((p) => {
              const color = p.color && p.color !== '#38bdf8' ? p.color : '#4338ca';
              return `
                <div class="flex flex-col items-center text-xs sm:text-[13px] font-mono font-bold" style="color: ${escapeHtml(color)}">
                  <span class="px-2.5 py-0.5 rounded-lg bg-white border border-indigo-300 shadow-xs leading-tight whitespace-nowrap text-indigo-800">
                    ${escapeHtml(p.name)}
                  </span>
                  <span class="text-sm -mt-0.5 font-black text-indigo-600">▼</span>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    })
    .join('');

  const boxesHtml = items
    .map((val, idx) => {
      const isComparing = comparingIndices.includes(idx);
      const isSwapped = swappedIndices.includes(idx);
      const isSorted = sortedIndices.includes(idx);
      const isHighlighted = highlightedIndices.includes(idx);

      let bgClass = 'bg-gradient-to-b from-white to-indigo-50 border-indigo-300 text-slate-900';
      let shadowClass = 'shadow-[0_10px_22px_-6px_rgba(79,70,229,0.18),inset_0_1px_1px_rgba(255,255,255,0.95)]';
      let elevationClass = 'hover:-translate-y-1';

      if (isSwapped) {
        bgClass = 'bg-gradient-to-b from-orange-500 to-amber-600 border-orange-600 text-white';
        shadowClass = 'ring-2 ring-orange-300 shadow-[0_12px_26px_-4px_rgba(249,115,22,0.42)]';
        elevationClass = 'scale-105';
      } else if (isComparing) {
        bgClass = 'bg-gradient-to-b from-sky-500 to-blue-600 border-blue-600 text-white';
        shadowClass = 'ring-2 ring-sky-300 shadow-[0_12px_24px_-4px_rgba(59,130,246,0.4)]';
        elevationClass = '-translate-y-1.5 scale-105';
      } else if (isSorted) {
        bgClass = 'bg-gradient-to-b from-emerald-500 to-teal-600 border-emerald-600 text-white';
        shadowClass = 'shadow-[0_10px_22px_-4px_rgba(16,185,129,0.36)]';
        elevationClass = 'hover:-translate-y-1';
      } else if (isHighlighted) {
        bgClass = 'bg-gradient-to-b from-indigo-500 to-violet-600 border-indigo-600 text-white';
        shadowClass = 'ring-2 ring-violet-300 shadow-[0_10px_22px_-4px_rgba(124,58,237,0.38)]';
        elevationClass = 'hover:-translate-y-1';
      }

      return `
        <div data-array-item="${idx}" class="flex flex-col items-center gap-2 relative shrink-0">
          <div
            data-array-box="${idx}"
            class="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl border-2 flex flex-col items-center justify-center font-mono font-bold transform relative overflow-hidden will-change-transform ${bgClass} ${shadowClass} ${elevationClass}"
          >
            <div class="absolute inset-x-0 top-0 h-2 bg-gradient-to-b from-white/45 to-transparent pointer-events-none"></div>
            <span class="text-xl sm:text-[22px] select-none tabular-nums">${escapeHtml(val)}</span>
          </div>
          <div class="font-mono text-sm text-slate-600 font-semibold flex items-center justify-center tabular-nums">
            [${idx}]
          </div>
        </div>
      `;
    })
    .join('');

  const rangeHtml = range
    ? `
      <div class="mt-2 px-4 py-2 rounded-xl bg-white/90 border border-indigo-200 text-sm font-mono text-indigo-800 shadow-xs flex items-center gap-2 tabular-nums">
        <span>Active Window / Range: <strong>[${escapeHtml(range[0])} ... ${escapeHtml(range[1])}]</strong></span>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="w-full h-full flex flex-col items-center justify-center p-2.5 select-none ds-3d-perspective">
      <div class="overflow-x-auto max-w-full flex flex-col items-center py-3 px-2">
        <div class="flex items-end justify-center gap-4 h-12 mb-2 shrink-0">
          ${pointersHtml}
        </div>
        <div class="flex items-center justify-center gap-4 py-4 px-4 relative min-h-[144px] shrink-0">
          ${boxesHtml}
        </div>
      </div>
      ${rangeHtml}
    </div>
  `;

  if (shouldAnimate) {
    const boxA = container.querySelector(`[data-array-box="${i1}"]`);
    const boxB = container.querySelector(`[data-array-box="${i2}"]`);
    if (boxA && boxB) {
      let dx = (i2 - i1) * 70;
      const rectA = boxA.getBoundingClientRect();
      const rectB = boxB.getBoundingClientRect();
      if (rectA.width > 0 && rectB.width > 0) {
        dx = rectB.left - rectA.left;
      }

      boxA.style.transform = `translate3d(${dx}px, -24px, 0)`;
      boxA.style.transition = 'none';
      boxA.style.zIndex = '40';

      boxB.style.transform = `translate3d(${-dx}px, 24px, 0)`;
      boxB.style.transition = 'none';
      boxB.style.zIndex = '35';

      const animMeta = { raf1: 0, raf2: 0, timerId: 0 };
      animMeta.raf1 = requestAnimationFrame(() => {
        animMeta.raf2 = requestAnimationFrame(() => {
          boxA.style.transform = 'translate3d(0, 0, 0)';
          boxA.style.transition = 'transform 600ms cubic-bezier(0.25, 1, 0.5, 1)';
          boxA.style.zIndex = '40';

          boxB.style.transform = 'translate3d(0, 0, 0)';
          boxB.style.transition = 'transform 600ms cubic-bezier(0.25, 1, 0.5, 1)';
          boxB.style.zIndex = '35';
        });
      });

      animMeta.timerId = setTimeout(() => {
        boxA.style.transform = 'translate3d(0, 0, 0)';
        boxA.style.transition = 'none';
        boxA.style.zIndex = '10';
        boxB.style.transform = 'translate3d(0, 0, 0)';
        boxB.style.transition = 'none';
        boxB.style.zIndex = '10';
      }, 650);

      animStateByContainer.set(container, animMeta);
    }
  }
}
