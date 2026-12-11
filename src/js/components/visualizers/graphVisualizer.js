import { escapeHtml } from '../../utils/dom.js';
import { icon } from '../../utils/icons.js';

const zoomByContainer = new WeakMap();

export function renderGraphVisualizer(container, state) {
  const {
    isDirected,
    vertices = [],
    edges = [],
    activeVertexId,
    visitedVertexIds = [],
    traversalQueueOrStack,
    distances,
    traversalOrder
  } = state || {};

  let zoomLevel = zoomByContainer.get(container) ?? 1;

  let viewBox = '0 0 540 260';
  let nodeRadius = 20;

  if (vertices.length > 0) {
    const xs = vertices.map((v) => v.x);
    const ys = vertices.map((v) => v.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const r = vertices.length > 8 ? 17 : 20;
    const padX = r + 34;
    const padY = r + 28;

    const vbX = Math.round(minX - padX);
    const vbY = Math.round(minY - padY);
    const vbW = Math.max(360, Math.round(maxX - minX + padX * 2));
    const vbH = Math.max(220, Math.round(maxY - minY + padY * 2));

    viewBox = `${vbX} ${vbY} ${vbW} ${vbH}`;
    nodeRadius = r;
  }

  const edgesSvg = edges
    .map((e) => {
      const vFrom = vertices.find((v) => v.id === e.from);
      const vTo = vertices.find((v) => v.id === e.to);
      if (!vFrom || !vTo) return '';

      const isEdgeHighlighted = Boolean(e.isHighlighted);
      const strokeColor = isEdgeHighlighted ? '#4f46e5' : '#94a3b8';

      return `
        <g>
          <line
            x1="${vFrom.x}"
            y1="${vFrom.y}"
            x2="${vTo.x}"
            y2="${vTo.y}"
            stroke="${strokeColor}"
            stroke-width="${isEdgeHighlighted ? 3.2 : 2.2}"
            ${isDirected ? 'marker-end="url(#arrowhead)"' : ''}
            stroke-linecap="round"
          />
          ${
            e.weight !== undefined
              ? `
            <g>
              <rect
                x="${(vFrom.x + vTo.x) / 2 - 12}"
                y="${(vFrom.y + vTo.y) / 2 - 14}"
                width="24"
                height="18"
                rx="4"
                fill="#ffffff"
                stroke="${isEdgeHighlighted ? '#4f46e5' : '#94a3b8'}"
                stroke-width="1.3"
              />
              <text
                x="${(vFrom.x + vTo.x) / 2}"
                y="${(vFrom.y + vTo.y) / 2 - 1.5}"
                fill="${isEdgeHighlighted ? '#3730a3' : '#1e293b'}"
                font-size="11.5"
                font-family="JetBrains Mono, monospace"
                font-weight="bold"
                text-anchor="middle"
              >${escapeHtml(e.weight)}</text>
            </g>
          `
              : ''
          }
        </g>
      `;
    })
    .join('');

  const verticesSvg = vertices
    .map((v) => {
      const isActive = v.id === activeVertexId;
      const isVisited = visitedVertexIds.includes(v.id);

      let gradUrl = 'url(#graph-node-normal)';
      let stroke = '#6366f1';
      let textColor = '#1e1b4b';

      if (isActive) {
        gradUrl = 'url(#graph-node-active)';
        stroke = '#1d4ed8';
        textColor = '#ffffff';
      } else if (isVisited) {
        gradUrl = 'url(#graph-node-visited)';
        stroke = '#047857';
        textColor = '#ffffff';
      }

      const r = nodeRadius;

      return `
        <g>
          ${
            isActive
              ? `<circle cx="${v.x}" cy="${v.y}" r="${r + 6}" fill="none" stroke="#3b82f6" stroke-width="2.2" opacity="0.85" />`
              : ''
          }
          <circle
            cx="${v.x}"
            cy="${v.y}"
            r="${r}"
            fill="${gradUrl}"
            stroke="${stroke}"
            stroke-width="${isActive ? 2.6 : 2}"
            filter="url(#graph-shadow)"
          />
          <ellipse cx="${v.x - r * 0.28}" cy="${v.y - r * 0.35}" rx="${r * 0.3}" ry="${r * 0.16}" fill="rgba(255, 255, 255, 0.45)" />
          <text
            x="${v.x}"
            y="${v.y + 4.8}"
            text-anchor="middle"
            fill="${textColor}"
            font-size="${r <= 17 ? 13 : 14.5}"
            font-weight="bold"
            font-family="JetBrains Mono, monospace"
          >${escapeHtml(v.label)}</text>
        </g>
      `;
    })
    .join('');

  const distancesEntries = distances ? Object.entries(distances) : [];
  const distancesHtml =
    distancesEntries.length > 0
      ? `
      <div class="w-44 bg-white/90 rounded-2xl border border-indigo-200/80 p-3 flex flex-col justify-between font-mono text-xs sm:text-[13px] shadow-2xs shrink-0 tabular-nums">
        <div class="font-bold text-slate-800 font-sans text-xs sm:text-[13px] border-b border-indigo-100 pb-2 flex items-center justify-between">
          <span>Distances</span>
          <span class="text-indigo-700">Min</span>
        </div>
        <div class="space-y-1.5 divide-y divide-indigo-50 overflow-y-auto py-1">
          ${distancesEntries
            .map(
              ([node, dist]) => `
            <div class="flex items-center justify-between pt-1.5">
              <span class="text-indigo-800 font-bold px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-xs">${escapeHtml(node)}</span>
              <span class="text-slate-900 font-bold text-xs sm:text-[13px]">${escapeHtml(dist)}</span>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="text-xs font-sans font-medium text-slate-500 pt-2 border-t border-indigo-100 text-center">
          Shortest Path
        </div>
      </div>
    `
      : '';

  container.innerHTML = `
    <div class="w-full h-full flex flex-col p-2 select-none ds-3d-perspective relative">
      <div class="w-full flex items-center justify-between text-xs sm:text-[13px] font-mono px-3.5 py-2 rounded-xl bg-white/90 border border-indigo-200/80 shadow-2xs gap-2 mb-2 shrink-0">
        <div class="flex items-center gap-2.5 truncate">
          <span class="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 font-bold border border-indigo-200 text-xs">
            ${isDirected ? 'Directed' : 'Undirected'}
          </span>
          ${
            activeVertexId
              ? `<span class="text-slate-600">Active: <strong class="text-indigo-800 font-bold">${escapeHtml(activeVertexId)}</strong></span>`
              : ''
          }
          ${
            traversalQueueOrStack && traversalQueueOrStack.length > 0
              ? `<span class="hidden sm:inline text-slate-600 text-xs">Q: <strong class="text-indigo-800">[${escapeHtml(traversalQueueOrStack.join(', '))}]</strong></span>`
              : ''
          }
        </div>

        <div class="flex items-center gap-2.5 shrink-0">
          ${
            traversalOrder && traversalOrder.length > 0
              ? `
            <div class="hidden md:flex items-center gap-1.5 text-xs">
              <span class="text-slate-600 font-semibold">Order:</span>
              <span class="text-emerald-800 font-bold">[${escapeHtml(traversalOrder.join(' → '))}]</span>
            </div>
          `
              : ''
          }

          <div class="flex items-center gap-1 bg-indigo-50/80 p-1 rounded-lg border border-indigo-200/70">
            <button type="button" data-graph-zoom="out" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Zoom Out">
              ${icon('ZoomOut', 'w-3.5 h-3.5')}
            </button>
            <button type="button" data-graph-zoom="fit" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Fit to Screen">
              ${icon('Maximize2', 'w-3.5 h-3.5')}
            </button>
            <button type="button" data-graph-zoom="in" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Zoom In">
              ${icon('ZoomIn', 'w-3.5 h-3.5')}
            </button>
          </div>
        </div>
      </div>

      <div class="flex-1 flex gap-3 overflow-hidden min-h-0">
        <div class="flex-1 relative bg-white/65 rounded-2xl border border-indigo-100 flex items-center justify-center overflow-hidden">
          ${
            vertices.length === 0
              ? `
            <div class="flex flex-col items-center justify-center text-slate-500 font-sans text-sm py-4 gap-1">
              ${icon('Share2', 'w-7 h-7 text-indigo-300 mb-1')}
              <span class="text-slate-700 font-semibold">Graph is empty</span>
            </div>
          `
              : `
            <div data-graph-zoom-target class="w-full h-full flex items-center justify-center transition-transform duration-200" style="transform: scale(${zoomLevel}); transform-origin: center center;">
              <svg class="w-full h-full max-h-full" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <filter id="graph-shadow" x="-25%" y="-25%" width="150%" height="150%">
                    <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#4f46e5" flood-opacity="0.2" />
                  </filter>
                  <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="${nodeRadius + 7}" refY="3" orient="auto">
                    <polygon points="0 0, 8 3, 0 6" fill="#4f46e5" />
                  </marker>
                  <radialGradient id="graph-node-normal" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stop-color="#ffffff" />
                    <stop offset="100%" stop-color="#e0e7ff" />
                  </radialGradient>
                  <radialGradient id="graph-node-active" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stop-color="#7dd3fc" />
                    <stop offset="60%" stop-color="#3b82f6" />
                    <stop offset="100%" stop-color="#1d4ed8" />
                  </radialGradient>
                  <radialGradient id="graph-node-visited" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stop-color="#6ee7b7" />
                    <stop offset="60%" stop-color="#10b981" />
                    <stop offset="100%" stop-color="#047857" />
                  </radialGradient>
                </defs>
                ${edgesSvg}
                ${verticesSvg}
              </svg>
            </div>
          `
          }
        </div>
        ${distancesHtml}
      </div>
    </div>
  `;

  const zoomTarget = container.querySelector('[data-graph-zoom-target]');
  container.querySelectorAll('[data-graph-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-graph-zoom');
      if (action === 'out') zoomLevel = Math.max(0.7, zoomLevel - 0.15);
      else if (action === 'in') zoomLevel = Math.min(1.8, zoomLevel + 0.15);
      else zoomLevel = 1;
      zoomByContainer.set(container, zoomLevel);
      if (zoomTarget) zoomTarget.style.transform = `scale(${zoomLevel})`;
    });
  });
}
