import { escapeHtml } from '../../utils/dom.js';
import { icon } from '../../utils/icons.js';

const heapTypeOverrideByContainer = new WeakMap();

export function renderHeapVisualizer(container, state) {
  const {
    heapType = 'max',
    array = [],
    comparingIndices = [],
    swappedIndices = [],
    activeAction
  } = state || {};

  const userHeapType = heapTypeOverrideByContainer.get(container) ?? null;
  const effectiveHeapType = userHeapType ?? heapType;

  const treeDepth = array.length === 0 ? 0 : Math.floor(Math.log2(array.length)) + 1;

  let nodes = [];
  let edges = [];
  let svgWidth = 560;
  let svgHeight = 180;

  if (array.length > 0) {
    const D = treeDepth;
    const leavesAtBottom = Math.pow(2, Math.max(0, D - 1));
    const minLeafSpacing = D <= 3 ? 82 : 66;
    const computedWidth = Math.max(580, leavesAtBottom * minLeafSpacing + 56);
    const levelStep = 64;
    const computedHeight = D <= 1 ? 156 : 52 + (D - 1) * levelStep + 42;

    const getCoords = (idx, depth, leftBound, rightBound) => {
      if (idx >= array.length) return;
      const x = Math.round((leftBound + rightBound) / 2);
      const y = D <= 1 ? Math.round(computedHeight / 2) : 52 + depth * levelStep;

      nodes.push({ idx, val: array[idx], x, y, isRoot: idx === 0 });

      const leftIdx = 2 * idx + 1;
      const rightIdx = 2 * idx + 2;

      if (leftIdx < array.length) {
        const leftX = Math.round((leftBound + x) / 2);
        const leftY = D <= 1 ? Math.round(computedHeight / 2) : 52 + (depth + 1) * levelStep;
        edges.push({ x1: x, y1: y, x2: leftX, y2: leftY });
        getCoords(leftIdx, depth + 1, leftBound, x);
      }

      if (rightIdx < array.length) {
        const rightX = Math.round((x + rightBound) / 2);
        const rightY = D <= 1 ? Math.round(computedHeight / 2) : 52 + (depth + 1) * levelStep;
        edges.push({ x1: x, y1: y, x2: rightX, y2: rightY });
        getCoords(rightIdx, depth + 1, x, rightBound);
      }
    };

    getCoords(0, 0, 28, computedWidth - 28);
    svgWidth = computedWidth;
    svgHeight = computedHeight;
  }

  const violatingIndices = [];
  if (array.length > 1) {
    for (let i = 1; i < array.length; i++) {
      const parentIdx = Math.floor((i - 1) / 2);
      if (effectiveHeapType === 'min') {
        if (array[parentIdx] > array[i]) violatingIndices.push(i);
      } else {
        if (array[parentIdx] < array[i]) violatingIndices.push(i);
      }
    }
  }
  const isPropertySatisfied = violatingIndices.length === 0;
  const isHeapifying = comparingIndices.length > 0 || swappedIndices.length > 0;

  let statusBadgeHtml = '';
  if (activeAction) {
    statusBadgeHtml = `<span class="text-indigo-800 font-semibold px-2.5 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200">${escapeHtml(activeAction)}</span>`;
  } else if (isHeapifying) {
    statusBadgeHtml = `
      <span class="text-amber-800 font-semibold flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-50 border border-amber-200">
        ${icon('AlertTriangle', 'w-4 h-4 text-amber-600')}
        <span>Heapify Swap in Progress</span>
      </span>
    `;
  } else if (isPropertySatisfied) {
    statusBadgeHtml = `
      <span class="text-emerald-800 font-semibold flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200">
        ${icon('CheckCircle2', 'w-4 h-4 text-emerald-600')}
        <span>Heap Property Satisfied</span>
      </span>
    `;
  } else {
    statusBadgeHtml = `
      <span class="text-rose-800 font-semibold flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-rose-50 border border-rose-200">
        ${icon('AlertTriangle', 'w-4 h-4 text-rose-600')}
        <span>Violates heap at [${escapeHtml(violatingIndices.join(', '))}]</span>
      </span>
    `;
  }

  const treeAreaHtml =
    array.length === 0
      ? `
        <div class="flex flex-col items-center justify-center text-slate-500 font-sans text-sm py-8 gap-1">
          ${icon('Layers', 'w-7 h-7 text-indigo-300 mb-1')}
          <span class="text-slate-700 font-semibold">Heap is empty</span>
          <span class="text-slate-500 text-xs">Insert elements or run code to populate the heap tree.</span>
        </div>
      `
      : `
        <svg
          class="w-full h-auto transition-all duration-300"
          viewBox="0 0 ${svgWidth} ${svgHeight}"
          style="max-width: ${svgWidth}px; min-width: ${Math.min(svgWidth, 260)}px; max-height: 100%;"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <filter id="heap-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#4f46e5" flood-opacity="0.22" />
            </filter>
            <filter id="heap-glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#3b82f6" flood-opacity="0.45" />
            </filter>
            <filter id="heap-glow-orange" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#f97316" flood-opacity="0.45" />
            </filter>
            <radialGradient id="heap-node-normal" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#ffffff" />
              <stop offset="100%" stop-color="#e0e7ff" />
            </radialGradient>
            <radialGradient id="heap-node-root" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#818cf8" />
              <stop offset="60%" stop-color="#4f46e5" />
              <stop offset="100%" stop-color="#3730a3" />
            </radialGradient>
            <radialGradient id="heap-node-comparing" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#7dd3fc" />
              <stop offset="60%" stop-color="#3b82f6" />
              <stop offset="100%" stop-color="#1d4ed8" />
            </radialGradient>
            <radialGradient id="heap-node-swapped" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#fdba74" />
              <stop offset="60%" stop-color="#f97316" />
              <stop offset="100%" stop-color="#c2410c" />
            </radialGradient>
            <radialGradient id="heap-node-violating" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#fda4af" />
              <stop offset="60%" stop-color="#f43f5e" />
              <stop offset="100%" stop-color="#be123c" />
            </radialGradient>
          </defs>
          ${edges
            .map(
              (e) =>
                `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round" />`
            )
            .join('')}
          ${nodes
            .map((node) => {
              const isComparing = comparingIndices.includes(node.idx);
              const isSwapped = swappedIndices.includes(node.idx);
              const isViolating = violatingIndices.includes(node.idx);

              let gradUrl = node.isRoot ? 'url(#heap-node-root)' : 'url(#heap-node-normal)';
              let strokeColor = node.isRoot ? '#4338ca' : '#6366f1';
              let textColor = node.isRoot ? '#ffffff' : '#1e1b4b';
              let filterUrl = 'url(#heap-shadow)';

              if (isSwapped) {
                gradUrl = 'url(#heap-node-swapped)';
                strokeColor = '#ea580c';
                textColor = '#ffffff';
                filterUrl = 'url(#heap-glow-orange)';
              } else if (isComparing) {
                gradUrl = 'url(#heap-node-comparing)';
                strokeColor = '#1d4ed8';
                textColor = '#ffffff';
                filterUrl = 'url(#heap-glow-cyan)';
              } else if (isViolating) {
                gradUrl = 'url(#heap-node-violating)';
                strokeColor = '#e11d48';
                textColor = '#ffffff';
              }

              return `
                <g class="transition-all duration-200">
                  ${
                    isComparing || isSwapped
                      ? `<circle cx="${node.x}" cy="${node.y}" r="27.5" fill="none" stroke="${isSwapped ? '#f97316' : '#3b82f6'}" stroke-width="2.2" opacity="0.85" />`
                      : ''
                  }
                  <circle
                    cx="${node.x}"
                    cy="${node.y}"
                    r="21.5"
                    fill="${gradUrl}"
                    stroke="${strokeColor}"
                    stroke-width="${node.isRoot || isComparing || isSwapped ? 2.5 : 2}"
                    filter="${filterUrl}"
                  />
                  <ellipse cx="${node.x - 6}" cy="${node.y - 7}" rx="6.5" ry="3" fill="rgba(255, 255, 255, 0.45)" />
                  <text
                    x="${node.x}"
                    y="${node.y + 5}"
                    text-anchor="middle"
                    fill="${textColor}"
                    font-size="14.5"
                    font-weight="bold"
                    font-family="JetBrains Mono, monospace"
                  >${escapeHtml(node.val)}</text>
                  <text
                    x="${node.x}"
                    y="${node.y - 26.5}"
                    text-anchor="middle"
                    fill="${node.isRoot ? '#4338ca' : '#475569'}"
                    font-size="11.5"
                    font-weight="bold"
                    font-family="JetBrains Mono, monospace"
                  >${node.isRoot ? '[0] ROOT' : `[${node.idx}]`}</text>
                </g>
              `;
            })
            .join('')}
        </svg>
      `;

  const arrayCellsHtml = array
    .map((val, idx) => {
      const isComparing = comparingIndices.includes(idx);
      const isSwapped = swappedIndices.includes(idx);
      const isViolating = violatingIndices.includes(idx);

      let bgClass = 'bg-white border-indigo-200 text-slate-900';
      if (isSwapped) {
        bgClass = 'bg-gradient-to-b from-orange-400 to-amber-500 border-orange-500 text-white -translate-y-0.5';
      } else if (isComparing) {
        bgClass = 'bg-gradient-to-b from-sky-400 to-blue-600 border-sky-500 text-white -translate-y-0.5';
      } else if (isViolating) {
        bgClass = 'bg-gradient-to-b from-rose-400 to-rose-600 border-rose-500 text-white';
      } else if (idx === 0) {
        bgClass = 'bg-gradient-to-b from-indigo-500 to-violet-600 border-indigo-500 text-white';
      }

      const parentIdx = idx > 0 ? Math.floor((idx - 1) / 2) : null;
      const titleAttr = idx === 0 ? 'Root Element' : `Index ${idx}, Parent is Index ${parentIdx}`;

      return `
        <div class="flex flex-col items-center gap-1 shrink-0">
          <div class="w-12 h-12 rounded-xl border-2 flex flex-col items-center justify-center font-mono font-bold text-sm sm:text-[15px] transition-all shadow-2xs ${bgClass}" title="${escapeHtml(titleAttr)}">
            <span class="tabular-nums">${escapeHtml(val)}</span>
          </div>
          <div class="flex flex-col items-center leading-tight tabular-nums">
            <span class="font-mono text-xs font-bold text-slate-700">${idx}</span>
            ${
              idx > 0
                ? `<span class="font-mono text-[10px] text-slate-500">p:${parentIdx}</span>`
                : `<span class="font-mono text-[10px] text-indigo-700 font-bold">root</span>`
            }
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="w-full h-full flex flex-col justify-between p-2 select-none ds-3d-perspective">
      <div class="w-full shrink-0 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white/90 border border-indigo-200/80 mb-2 shadow-2xs text-xs sm:text-[13px] font-mono">
        <div class="flex items-center gap-2.5">
          <button
            type="button"
            data-heap-toggle
            class="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold border border-indigo-200 flex items-center gap-1.5 transition-all cursor-pointer"
            title="Click to toggle between Max-Heap and Min-Heap mode"
          >
            <span>${effectiveHeapType === 'max' ? 'Max-Heap' : 'Min-Heap'}</span>
            ${icon('ArrowUpDown', 'w-3.5 h-3.5 text-indigo-600')}
          </button>

          <span class="text-slate-600 hidden sm:inline">
            Property: parent ${effectiveHeapType === 'max' ? '≥' : '≤'} child
          </span>

          ${
            array.length > 0
              ? `<span class="text-slate-600 hidden md:inline tabular-nums">· Root: <strong class="text-slate-900 text-sm">${escapeHtml(array[0])}</strong></span>`
              : ''
          }
        </div>

        <div class="flex items-center gap-2">
          ${statusBadgeHtml}
        </div>
      </div>

      <div class="w-full flex-1 min-h-0 overflow-auto flex items-center justify-center relative p-2 rounded-2xl bg-white/65 border border-indigo-100">
        ${treeAreaHtml}
      </div>

      <div class="w-full shrink-0 mt-2.5 pt-2.5 border-t border-indigo-200/70 flex flex-col items-center">
        <div class="w-full flex items-center justify-between text-xs font-mono text-slate-600 mb-2 px-1">
          <span class="font-sans font-bold text-slate-800">
            Synchronized Array Storage [0 .. ${Math.max(0, array.length - 1)}]
          </span>
          <span class="hidden sm:inline text-slate-500">
            Parent: ⌊(i-1)/2⌋ · Left: 2i+1 · Right: 2i+2
          </span>
        </div>

        <div class="w-full flex items-center gap-2.5 overflow-x-auto pb-1.5 px-1 max-w-full">
          ${arrayCellsHtml}
        </div>
      </div>
    </div>
  `;

  const toggleBtn = container.querySelector('[data-heap-toggle]');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      heapTypeOverrideByContainer.set(container, effectiveHeapType === 'max' ? 'min' : 'max');
      renderHeapVisualizer(container, state);
    });
  }
}
