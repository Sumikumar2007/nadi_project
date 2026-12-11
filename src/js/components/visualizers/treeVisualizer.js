import { escapeHtml } from '../../utils/dom.js';
import { icon } from '../../utils/icons.js';

const zoomByContainer = new WeakMap();

export function renderTreeVisualizer(container, state) {
  const {
    nodes = {},
    rootId,
    activeNodeId,
    visitedNodeIds = [],
    pathNodeIds = [],
    traversalResult,
    currentAction
  } = state || {};

  let zoomLevel = zoomByContainer.get(container) ?? 1;

  const computeLayout = () => {
    if (!rootId || !nodes[rootId]) return { nodeCoords: {}, edges: [], viewBox: '0 0 500 200' };

    const getDepth = (id) => {
      if (!id || !nodes[id]) return 0;
      return 1 + Math.max(getDepth(nodes[id].leftId), getDepth(nodes[id].rightId));
    };

    const maxDepth = Math.max(1, getDepth(rootId));
    const nodeRadius = maxDepth <= 2 ? 22 : maxDepth === 3 ? 20 : 17;
    const levelSpacing = maxDepth <= 2 ? 68 : maxDepth === 3 ? 58 : 50;
    const totalWidth = 640;

    const coords = {};
    const edges = [];

    const assignCoords = (nodeId, depth, leftBound, rightBound) => {
      if (!nodeId || !nodes[nodeId]) return;
      const node = nodes[nodeId];
      const x = Math.round((leftBound + rightBound) / 2);
      const y = Math.round(36 + depth * levelSpacing);
      coords[nodeId] = { x, y, val: node.val, r: nodeRadius };

      if (node.leftId && nodes[node.leftId]) {
        assignCoords(node.leftId, depth + 1, leftBound, x);
        const childCoord = coords[node.leftId];
        if (childCoord) {
          edges.push({
            from: { x, y },
            to: { x: childCoord.x, y: childCoord.y },
            isPath: pathNodeIds.includes(nodeId) && pathNodeIds.includes(node.leftId)
          });
        }
      }

      if (node.rightId && nodes[node.rightId]) {
        assignCoords(node.rightId, depth + 1, x, rightBound);
        const childCoord = coords[node.rightId];
        if (childCoord) {
          edges.push({
            from: { x, y },
            to: { x: childCoord.x, y: childCoord.y },
            isPath: pathNodeIds.includes(nodeId) && pathNodeIds.includes(node.rightId)
          });
        }
      }
    };

    assignCoords(rootId, 0, 36, totalWidth - 36);

    const allCoords = Object.values(coords);
    if (allCoords.length === 0) return { nodeCoords: {}, edges: [], viewBox: '0 0 560 220' };

    const minX = Math.min(...allCoords.map((c) => c.x));
    const maxX = Math.max(...allCoords.map((c) => c.x));
    const minY = Math.min(...allCoords.map((c) => c.y));
    const maxY = Math.max(...allCoords.map((c) => c.y));

    const padX = nodeRadius + 28;
    const padY = nodeRadius + 22;

    return {
      nodeCoords: coords,
      edges,
      viewBox: `${Math.round(minX - padX)} ${Math.round(minY - padY)} ${Math.round(maxX - minX + padX * 2)} ${Math.round(maxY - minY + padY * 2)}`,
      nodeRadius
    };
  };

  const layout = computeLayout();

  const edgesSvg = layout.edges
    .map(
      (e) => `
      <line
        x1="${e.from.x}"
        y1="${e.from.y}"
        x2="${e.to.x}"
        y2="${e.to.y}"
        stroke="${e.isPath ? '#4f46e5' : '#94a3b8'}"
        stroke-width="${e.isPath ? 3.2 : 2.2}"
        stroke-dasharray="${e.isPath ? '5 3' : 'none'}"
        stroke-linecap="round"
      />
    `
    )
    .join('');

  const nodesSvg = Object.entries(layout.nodeCoords)
    .map(([id, coord]) => {
      const isActive = id === activeNodeId;
      const isVisited = visitedNodeIds.includes(id);
      const isPath = pathNodeIds.includes(id);

      let gradUrl = 'url(#tree-node-normal)';
      let strokeColor = '#6366f1';
      let textColor = '#1e1b4b';

      if (isActive) {
        gradUrl = 'url(#tree-node-active)';
        strokeColor = '#1d4ed8';
        textColor = '#ffffff';
      } else if (isVisited) {
        gradUrl = 'url(#tree-node-visited)';
        strokeColor = '#047857';
        textColor = '#ffffff';
      } else if (isPath) {
        gradUrl = 'url(#tree-node-path)';
        strokeColor = '#6d28d9';
        textColor = '#ffffff';
      }

      const r = coord.r || 20;

      return `
        <g>
          ${
            isActive
              ? `<circle cx="${coord.x}" cy="${coord.y}" r="${r + 6}" fill="none" stroke="#3b82f6" stroke-width="2.2" opacity="0.85" />`
              : ''
          }
          <circle
            cx="${coord.x}"
            cy="${coord.y}"
            r="${r}"
            fill="${gradUrl}"
            stroke="${strokeColor}"
            stroke-width="${isActive ? 2.6 : 2}"
            filter="${isActive ? 'url(#active-glow)' : 'url(#tree-shadow)'}"
          />
          <ellipse
            cx="${coord.x - r * 0.3}"
            cy="${coord.y - r * 0.35}"
            rx="${r * 0.32}"
            ry="${r * 0.18}"
            fill="rgba(255, 255, 255, 0.45)"
          />
          <text
            x="${coord.x}"
            y="${coord.y + 5}"
            text-anchor="middle"
            fill="${textColor}"
            font-size="${r <= 17 ? 13 : 14.5}"
            font-weight="bold"
            font-family="JetBrains Mono, monospace"
          >${escapeHtml(coord.val)}</text>
        </g>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="w-full h-full flex flex-col items-center justify-between p-2 select-none ds-3d-perspective relative">
      <div class="w-full flex items-center justify-between text-xs sm:text-[13px] font-mono px-3.5 py-2 rounded-xl bg-white/90 border border-indigo-200/80 shadow-2xs gap-2 shrink-0">
        <div class="flex items-center gap-2 truncate">
          <span class="text-slate-600 font-semibold">Action:</span>
          <span class="text-indigo-800 font-bold px-2.5 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 truncate">
            ${escapeHtml(currentAction || 'Tree Traversal / Search')}
          </span>
        </div>

        <div class="flex items-center gap-2.5 shrink-0">
          ${
            traversalResult && traversalResult.length > 0
              ? `
            <div class="hidden sm:flex items-center gap-1.5">
              <span class="text-slate-600 font-semibold">Order:</span>
              <span class="text-emerald-800 font-bold px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200">
                [${escapeHtml(traversalResult.join(', '))}]
              </span>
            </div>
          `
              : ''
          }

          <div class="flex items-center gap-1 bg-indigo-50/80 p-1 rounded-lg border border-indigo-200/70">
            <button type="button" data-tree-zoom="out" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Zoom Out">
              ${icon('ZoomOut', 'w-3.5 h-3.5')}
            </button>
            <button type="button" data-tree-zoom="fit" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Fit to Screen">
              ${icon('Maximize2', 'w-3.5 h-3.5')}
            </button>
            <button type="button" data-tree-zoom="in" class="p-1 text-slate-600 hover:text-indigo-700 rounded hover:bg-white cursor-pointer" title="Zoom In">
              ${icon('ZoomIn', 'w-3.5 h-3.5')}
            </button>
          </div>
        </div>
      </div>

      <div class="w-full flex-1 flex items-center justify-center relative overflow-hidden my-1.5">
        ${
          !rootId || Object.keys(nodes).length === 0
            ? '<div class="text-slate-500 font-mono text-sm">Tree is empty</div>'
            : `
          <div data-tree-zoom-target class="w-full h-full flex items-center justify-center transition-transform duration-200" style="transform: scale(${zoomLevel}); transform-origin: center center;">
            <svg class="w-full h-full max-h-full" viewBox="${layout.viewBox}" preserveAspectRatio="xMidYMid meet">
              <defs>
                <filter id="tree-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#4f46e5" flood-opacity="0.22" />
                </filter>
                <filter id="active-glow" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#3b82f6" flood-opacity="0.45" />
                </filter>
                <radialGradient id="tree-node-normal" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stop-color="#ffffff" />
                  <stop offset="100%" stop-color="#e0e7ff" />
                </radialGradient>
                <radialGradient id="tree-node-active" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stop-color="#7dd3fc" />
                  <stop offset="60%" stop-color="#3b82f6" />
                  <stop offset="100%" stop-color="#1d4ed8" />
                </radialGradient>
                <radialGradient id="tree-node-visited" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stop-color="#6ee7b7" />
                  <stop offset="60%" stop-color="#10b981" />
                  <stop offset="100%" stop-color="#047857" />
                </radialGradient>
                <radialGradient id="tree-node-path" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stop-color="#d8b4fe" />
                  <stop offset="60%" stop-color="#8b5cf6" />
                  <stop offset="100%" stop-color="#5b21b6" />
                </radialGradient>
              </defs>
              ${edgesSvg}
              ${nodesSvg}
            </svg>
          </div>
        `
        }
      </div>

      <div class="flex items-center justify-center gap-5 text-xs sm:text-[13px] font-mono font-semibold text-slate-700 px-4 py-1.5 rounded-xl bg-white/90 border border-indigo-200/80 shrink-0">
        <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-blue-600"></span><span>Active</span></div>
        <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-emerald-600"></span><span>Visited</span></div>
        <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-violet-600"></span><span>Path</span></div>
      </div>
    </div>
  `;

  const zoomTarget = container.querySelector('[data-tree-zoom-target]');
  container.querySelectorAll('[data-tree-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-tree-zoom');
      if (action === 'out') zoomLevel = Math.max(0.7, zoomLevel - 0.15);
      else if (action === 'in') zoomLevel = Math.min(1.8, zoomLevel + 0.15);
      else zoomLevel = 1;
      zoomByContainer.set(container, zoomLevel);
      if (zoomTarget) zoomTarget.style.transform = `scale(${zoomLevel})`;
    });
  });
}
