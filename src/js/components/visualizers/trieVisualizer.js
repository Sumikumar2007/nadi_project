import { escapeHtml } from '../../utils/dom.js';
import { icon } from '../../utils/icons.js';

const zoomByContainer = new WeakMap();

export function renderTrieVisualizer(container, state) {
  const {
    root,
    activePathIds = [],
    searchWord,
    searchResult,
    insertedWords = []
  } = state || {};

  let zoomLevel = zoomByContainer.get(container) ?? 1;

  const nodes = [];
  const edges = [];

  if (root) {
    const traverse = (node, depth, leftBound, rightBound) => {
      const x = Math.round((leftBound + rightBound) / 2);
      const y = Math.round(36 + depth * 58);
      nodes.push({ id: node.id, char: node.char, isEndOfWord: node.isEndOfWord, x, y });

      const childrenKeys = Object.keys(node.children || {});
      const count = childrenKeys.length;
      if (count === 0) return;

      const step = (rightBound - leftBound) / count;
      childrenKeys.forEach((key, idx) => {
        const child = node.children[key];
        const cLeft = leftBound + idx * step;
        const cRight = cLeft + step;
        const childX = Math.round((cLeft + cRight) / 2);
        const childY = Math.round(36 + (depth + 1) * 58);

        const isEdgeActive = activePathIds.includes(node.id) && activePathIds.includes(child.id);
        edges.push({
          from: { x, y },
          to: { x: childX, y: childY },
          char: key,
          isActive: isEdgeActive
        });

        traverse(child, depth + 1, cLeft, cRight);
      });
    };

    traverse(root, 0, 36, 604);
  }

  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const minX = Math.min(...xs, 260);
  const maxX = Math.max(...xs, 380);
  const minY = Math.min(...ys, 36);
  const maxY = Math.max(...ys, 120);

  const padX = 36;
  const padY = 28;
  const vbX = minX - padX;
  const vbY = minY - padY;
  const vbW = Math.max(380, maxX - minX + padX * 2);
  const vbH = Math.max(200, maxY - minY + padY * 2);
  const viewBox = `${vbX} ${vbY} ${vbW} ${vbH}`;

  const edgesSvg = edges
    .map(
      (e) => `
      <g>
        <line
          x1="${e.from.x}"
          y1="${e.from.y}"
          x2="${e.to.x}"
          y2="${e.to.y}"
          stroke="${e.isActive ? '#4f46e5' : '#94a3b8'}"
          stroke-width="${e.isActive ? 3.2 : 2.2}"
          stroke-linecap="round"
        />
        <rect
          x="${(e.from.x + e.to.x) / 2 - 9}"
          y="${(e.from.y + e.to.y) / 2 - 9}"
          width="18"
          height="16"
          rx="4"
          fill="#ffffff"
          stroke="${e.isActive ? '#4f46e5' : '#94a3b8'}"
          stroke-width="1.3"
        />
        <text
          x="${(e.from.x + e.to.x) / 2}"
          y="${(e.from.y + e.to.y) / 2 + 2.5}"
          fill="${e.isActive ? '#3730a3' : '#1e293b'}"
          font-size="11.5"
          font-family="JetBrains Mono, monospace"
          font-weight="bold"
          text-anchor="middle"
        >${escapeHtml(e.char)}</text>
      </g>
    `
    )
    .join('');

  const nodesSvg = nodes
    .map((node) => {
      const isActive = activePathIds.includes(node.id);
      const isRoot = node.id === 'root';
      const gradUrl = isActive ? 'url(#trie-node-active)' : 'url(#trie-node-normal)';
      const stroke = node.isEndOfWord ? '#059669' : isActive ? '#1d4ed8' : '#6366f1';
      const textColor = isActive ? '#ffffff' : '#1e1b4b';
      const r = 19;

      return `
        <g>
          ${
            isActive
              ? `<circle cx="${node.x}" cy="${node.y}" r="${r + 5.5}" fill="none" stroke="#3b82f6" stroke-width="2.2" opacity="0.85" />`
              : ''
          }
          <circle
            cx="${node.x}"
            cy="${node.y}"
            r="${r}"
            fill="${gradUrl}"
            stroke="${stroke}"
            stroke-width="${node.isEndOfWord ? 2.6 : isActive ? 2.4 : 2}"
            filter="${isActive ? 'url(#trie-glow)' : 'url(#trie-shadow)'}"
          />
          <ellipse cx="${node.x - 5}" cy="${node.y - 5}" rx="5" ry="2.2" fill="rgba(255, 255, 255, 0.45)" />
          <text
            x="${node.x}"
            y="${node.y + 4.8}"
            text-anchor="middle"
            fill="${textColor}"
            font-size="13.5"
            font-weight="bold"
            font-family="JetBrains Mono, monospace"
          >${isRoot ? '•' : escapeHtml(node.char)}</text>
          ${
            node.isEndOfWord
              ? `<circle cx="${node.x + 13}" cy="${node.y - 13}" r="4.5" fill="#10b981" stroke="#ffffff" stroke-width="1.3" />`
              : ''
          }
        </g>
      `;
    })
    .join('');

  const searchBadgeHtml = searchResult
    ? `
      <span class="px-2 py-0.5 rounded-lg text-xs font-bold border ${
        searchResult === 'found'
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
          : searchResult === 'prefix-match'
          ? 'bg-sky-50 text-sky-800 border-sky-200'
          : 'bg-rose-50 text-rose-800 border-rose-200'
      }">
        ${searchResult === 'found' ? '✓ Found' : searchResult === 'prefix-match' ? '✓ Prefix' : '✗ Miss'}
      </span>
    `
    : '';

  container.innerHTML = `
    <div class="w-full h-full flex flex-col items-center justify-between p-2 select-none ds-3d-perspective relative">
      <div class="w-full flex items-center justify-between text-xs sm:text-[13px] font-mono px-3.5 py-2 rounded-xl bg-white/90 border border-indigo-200/80 shadow-2xs gap-2 shrink-0">
        <div class="flex items-center gap-2 truncate">
          <span class="text-slate-600 font-semibold">Stored Words:</span>
          <span class="text-indigo-800 font-bold px-2.5 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 truncate">
            [${escapeHtml(insertedWords.join(', ') || 'empty')}]
          </span>
        </div>

        <div class="flex items-center gap-2.5 shrink-0">
          ${
            searchWord
              ? `
            <div class="flex items-center gap-1.5 text-xs">
              <span class="text-slate-600">Query: <strong class="text-indigo-800">"${escapeHtml(searchWord)}"</strong></span>
              ${searchBadgeHtml}
            </div>
          `
              : ''
          }

          <div class="flex items-center gap-1 bg-indigo-50/80 p-1 rounded-lg border border-indigo-200/70">
            <button type="button" data-trie-zoom="out" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Zoom Out">
              ${icon('ZoomOut', 'w-3.5 h-3.5')}
            </button>
            <button type="button" data-trie-zoom="fit" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Fit to Screen">
              ${icon('Maximize2', 'w-3.5 h-3.5')}
            </button>
            <button type="button" data-trie-zoom="in" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Zoom In">
              ${icon('ZoomIn', 'w-3.5 h-3.5')}
            </button>
          </div>
        </div>
      </div>

      <div class="w-full flex-1 flex items-center justify-center relative overflow-hidden my-1">
        <div data-trie-zoom-target class="w-full h-full flex items-center justify-center transition-transform duration-200" style="transform: scale(${zoomLevel}); transform-origin: center center;">
          <svg class="w-full h-full max-h-full" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet">
            <defs>
              <filter id="trie-shadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#4f46e5" flood-opacity="0.22" />
              </filter>
              <filter id="trie-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#3b82f6" flood-opacity="0.45" />
              </filter>
              <radialGradient id="trie-node-normal" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#ffffff" />
                <stop offset="100%" stop-color="#e0e7ff" />
              </radialGradient>
              <radialGradient id="trie-node-active" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#7dd3fc" />
                <stop offset="60%" stop-color="#3b82f6" />
                <stop offset="100%" stop-color="#1d4ed8" />
              </radialGradient>
            </defs>
            ${edgesSvg}
            ${nodesSvg}
          </svg>
        </div>
      </div>

      <div class="flex items-center justify-center gap-5 text-xs sm:text-[13px] font-mono font-semibold text-slate-700 px-4 py-1.5 rounded-xl bg-white/90 border border-indigo-200/80 shrink-0">
        <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-emerald-600"></span><span>End of Word</span></div>
        <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-blue-600"></span><span>Active Path</span></div>
      </div>
    </div>
  `;

  const zoomTarget = container.querySelector('[data-trie-zoom-target]');
  container.querySelectorAll('[data-trie-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-trie-zoom');
      if (action === 'out') zoomLevel = Math.max(0.7, zoomLevel - 0.15);
      else if (action === 'in') zoomLevel = Math.min(1.8, zoomLevel + 0.15);
      else zoomLevel = 1;
      zoomByContainer.set(container, zoomLevel);
      if (zoomTarget) zoomTarget.style.transform = `scale(${zoomLevel})`;
    });
  });
}
