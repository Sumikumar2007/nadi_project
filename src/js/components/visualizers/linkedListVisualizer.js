import { escapeHtml } from '../../utils/dom.js';
import { icon } from '../../utils/icons.js';

const overrideTypeByContainer = new WeakMap();

export function renderLinkedListVisualizer(container, state) {
  const {
    listType: originalListType,
    nodes = [],
    headId,
    tailId,
    activeNodeId,
    highlightedNodeIds = [],
    pointers = [],
    newNode
  } = state || {};

  const overrideType = overrideTypeByContainer.get(container) ?? null;
  const effectiveListType = overrideType ?? originalListType ?? 'singly';

  const isDoubly = effectiveListType === 'doubly' || effectiveListType === 'circular-doubly';
  const isCircular = effectiveListType === 'circular' || effectiveListType === 'circular-doubly';

  const resolvedHeadId = headId || nodes[0]?.id || null;
  const resolvedTailId = tailId || (nodes.length > 0 ? nodes[nodes.length - 1]?.id : null);

  const modes = [
    { id: 'singly', label: 'Singly', showIcon: false },
    { id: 'doubly', label: 'Doubly', showIcon: false },
    { id: 'circular', label: 'Circular', showIcon: true },
    { id: 'circular-doubly', label: 'Circ-DLL', showIcon: true }
  ];

  const nodesChainHtml =
    nodes.length === 0
      ? `
        <div class="flex flex-col items-center justify-center text-slate-600 font-mono text-sm py-10">
          <span class="text-slate-800 font-semibold font-sans mb-1 text-base">Linked list is empty</span>
          <span class="text-slate-500">head = null</span>
        </div>
      `
      : `
        <div class="relative flex flex-col items-center">
          <div class="relative flex items-center gap-2.5 py-6 px-4 min-w-max">
            ${
              isDoubly
                ? `
              <div class="flex items-center gap-2 mr-1 font-mono text-xs sm:text-sm">
                <div class="px-3 py-1.5 rounded-xl bg-white border border-indigo-300 text-slate-600 font-bold shadow-2xs">
                  NULL
                </div>
                <div class="flex items-center text-sky-700">
                  ${icon('ArrowLeft', 'w-4.5 h-4.5')}
                  <span class="text-xs font-bold">prev</span>
                </div>
              </div>
            `
                : ''
            }

            ${nodes
              .map((node, idx) => {
                const isHead = node.id === resolvedHeadId;
                const isTail = node.id === resolvedTailId;
                const isActive = node.id === activeNodeId;
                const isHighlighted = highlightedNodeIds.includes(node.id);
                const nodePtrs = pointers.filter((p) => p.nodeId === node.id);

                let cardStyle = 'bg-white border-indigo-300 text-slate-900';
                let glowStyle = 'shadow-[0_10px_24px_-6px_rgba(79,70,229,0.18)]';

                if (isActive) {
                  cardStyle = 'bg-gradient-to-b from-sky-50 to-indigo-100 border-indigo-600 text-indigo-950';
                  glowStyle = 'ring-2 ring-indigo-400/80 shadow-[0_12px_28px_-4px_rgba(99,102,241,0.34)]';
                } else if (isHighlighted) {
                  cardStyle = 'bg-gradient-to-b from-violet-50 to-purple-100 border-violet-500 text-violet-950';
                  glowStyle = 'ring-2 ring-violet-300 shadow-[0_10px_24px_-4px_rgba(139,92,246,0.3)]';
                }

                const hexAddr = String(node.id || '').replace(/[^0-9]/g, '') || idx;

                const connectorHtml =
                  idx < nodes.length - 1
                    ? `
                    <div class="flex flex-col items-center justify-center px-1.5 w-16 shrink-0">
                      ${
                        isDoubly
                          ? `
                        <div class="flex flex-col gap-2.5 w-full">
                          <div class="flex items-center text-indigo-600 w-full">
                            <div class="h-[2.5px] flex-1 bg-indigo-500"></div>
                            ${icon('ArrowRight', 'w-4.5 h-4.5 -ml-1 shrink-0')}
                          </div>
                          <div class="flex items-center text-sky-600 w-full">
                            ${icon('ArrowLeft', 'w-4.5 h-4.5 -mr-1 shrink-0')}
                            <div class="h-[2.5px] flex-1 bg-sky-500"></div>
                          </div>
                        </div>
                      `
                          : `
                        <div class="flex items-center text-indigo-600 w-full">
                          <div class="h-[2.5px] flex-1 bg-indigo-500"></div>
                          ${icon('ArrowRight', 'w-5 h-5 -ml-1 shrink-0')}
                        </div>
                      `
                      }
                    </div>
                  `
                    : !isCircular
                    ? `
                    <div class="flex items-center gap-1.5 ml-1 font-mono text-xs sm:text-sm">
                      <div class="flex items-center text-indigo-600">
                        <div class="w-4 h-[2.5px] bg-indigo-500"></div>
                        ${icon('ArrowRight', 'w-4.5 h-4.5 -ml-1')}
                      </div>
                      <div class="px-3 py-1.5 rounded-xl bg-white border border-indigo-300 text-slate-600 font-bold shadow-2xs">
                        NULL
                      </div>
                    </div>
                  `
                    : `
                    <div class="flex items-center gap-1.5 text-violet-700 font-mono text-xs sm:text-sm pl-2">
                      ${icon('RotateCw', 'w-4.5 h-4.5')}
                      <span class="font-bold">↺ TO HEAD</span>
                    </div>
                  `;

                return `
                  <div class="flex flex-col items-center relative group">
                    <div class="h-8 mb-1.5 flex items-center gap-1.5 text-xs font-mono font-bold">
                      ${isHead ? '<span class="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white shadow-2xs">HEAD</span>' : ''}
                      ${isTail ? '<span class="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white shadow-2xs">TAIL</span>' : ''}
                      ${nodePtrs
                        .map(
                          (p) =>
                            `<span class="px-2.5 py-0.5 rounded-lg bg-sky-100 text-sky-900 border border-sky-300">${escapeHtml(p.name)}</span>`
                        )
                        .join('')}
                    </div>

                    <div class="rounded-2xl border-2 flex overflow-hidden transition-all duration-200 transform group-hover:-translate-y-1 ${cardStyle} ${glowStyle}">
                      ${
                        isDoubly
                          ? `
                        <div class="w-12 h-[72px] bg-indigo-50/90 border-r border-indigo-200 flex flex-col items-center justify-center font-mono text-[11px] text-sky-800">
                          <span class="font-bold uppercase">prev</span>
                          <div class="w-3 h-3 mt-1 rounded-full bg-sky-200 border border-sky-500 flex items-center justify-center">
                            <div class="w-1.5 h-1.5 rounded-full bg-sky-700"></div>
                          </div>
                        </div>
                      `
                          : ''
                      }
                      <div class="min-w-[68px] px-3.5 h-[72px] flex flex-col items-center justify-center font-mono font-bold">
                        <span class="text-slate-950 text-lg sm:text-xl tabular-nums">${escapeHtml(node.val)}</span>
                        <span class="text-[11px] font-medium text-slate-500 -mt-0.5">data</span>
                      </div>
                      <div class="w-12 h-[72px] bg-indigo-50/90 border-l border-indigo-200 flex flex-col items-center justify-center font-mono text-[11px] text-indigo-800">
                        <span class="font-bold uppercase">next</span>
                        <div class="w-3 h-3 mt-1 rounded-full bg-indigo-200 border border-indigo-500 flex items-center justify-center">
                          <div class="w-1.5 h-1.5 rounded-full bg-indigo-700"></div>
                        </div>
                      </div>
                    </div>

                    <div class="mt-2 flex flex-col items-center font-mono text-xs text-slate-600 leading-tight">
                      <span class="font-semibold text-slate-700">node_${idx}</span>
                      <span class="text-[11px] text-slate-500">0x${escapeHtml(hexAddr)}</span>
                    </div>
                  </div>
                  ${connectorHtml}
                `;
              })
              .join('')}

            ${
              newNode
                ? `
              <div class="ml-6 pl-4 border-l-2 border-dashed border-emerald-500 flex flex-col items-center">
                <span class="text-xs font-mono text-emerald-800 font-bold mb-1.5">New Node</span>
                <div class="rounded-2xl border-2 border-emerald-500 bg-emerald-50 flex overflow-hidden shadow-md">
                  ${
                    isDoubly
                      ? '<div class="w-11 h-16 bg-emerald-100/80 border-r border-emerald-300 flex items-center justify-center font-mono text-[11px] font-semibold text-emerald-800">prev</div>'
                      : ''
                  }
                  <div class="w-16 h-16 flex items-center justify-center font-mono font-bold text-lg text-emerald-900">
                    ${escapeHtml(newNode.val)}
                  </div>
                  <div class="w-11 h-16 bg-emerald-100/80 border-l border-emerald-300 flex items-center justify-center font-mono text-[11px] font-semibold text-emerald-800">
                    next
                  </div>
                </div>
              </div>
            `
                : ''
            }
          </div>

          ${
            isCircular && nodes.length > 1
              ? `
            <div class="w-full flex flex-col items-center -mt-2 mb-2">
              <div class="w-[90%] max-w-2xl h-10 border-b-2 border-l-2 border-r-2 border-dashed border-violet-500/80 rounded-b-2xl relative flex items-center justify-center">
                <div class="px-3.5 py-1 rounded-xl bg-white border border-violet-300 text-xs font-mono text-violet-800 flex items-center gap-1.5 shadow-xs">
                  ${icon('RotateCw', 'w-3.5 h-3.5 text-violet-600')}
                  <span>Circular Link: ${isDoubly ? 'tail.next ⇄ head.prev' : 'tail.next → head'}</span>
                </div>
              </div>
            </div>
          `
              : ''
          }
        </div>
      `;

  container.innerHTML = `
    <div class="w-full h-full flex flex-col items-center justify-between p-2.5 select-none overflow-x-auto ds-3d-perspective">
      <div class="w-full shrink-0 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white/85 border border-indigo-200 shadow-xs text-xs sm:text-sm font-mono">
        <div class="flex items-center gap-2.5 max-w-full overflow-x-auto">
          <span class="text-slate-600 font-sans font-semibold shrink-0 text-xs sm:text-sm">Mode:</span>
          <div class="flex items-center gap-1 bg-indigo-50/90 p-1 rounded-xl border border-indigo-200 shrink-0">
            ${modes
              .map(
                (m) => `
              <button
                type="button"
                data-ll-mode="${m.id}"
                class="px-3 py-1 rounded-lg text-xs font-sans font-semibold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  effectiveListType === m.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-indigo-700'
                }"
              >
                ${m.showIcon ? icon('RotateCw', 'w-3.5 h-3.5') : ''}
                <span>${m.label}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="flex items-center gap-3 text-xs text-slate-700">
          ${
            isDoubly
              ? `<div class="flex items-center gap-2"><span class="text-indigo-700 font-bold">next →</span><span class="text-slate-300">·</span><span class="text-sky-700 font-bold">← prev</span></div>`
              : `<span class="text-indigo-700 font-semibold">next → pointer chain</span>`
          }
        </div>
      </div>

      <div class="w-full flex-1 flex flex-col items-center justify-center relative min-h-[240px] py-4 px-2 overflow-x-auto">
        ${nodesChainHtml}
      </div>

      <div class="w-full shrink-0 flex items-center justify-between text-xs sm:text-[13px] font-mono text-slate-700 px-4 py-2.5 rounded-xl bg-white/85 border border-indigo-200 tabular-nums">
        <div>
          Nodes: <strong class="text-slate-950">${nodes.length}</strong> · Head:
          <span class="text-indigo-700 font-semibold">
            ${resolvedHeadId ? `node_0 (${escapeHtml(nodes[0]?.val)})` : 'null'}
          </span>
        </div>
        <div class="text-slate-600 hidden sm:block font-sans">
          ${isDoubly ? 'Bidirectional O(1) Prev & Next traversals' : 'Forward O(1) Next traversal only'}
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-ll-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      overrideTypeByContainer.set(container, btn.getAttribute('data-ll-mode'));
      renderLinkedListVisualizer(container, state);
    });
  });
}
