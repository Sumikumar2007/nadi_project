import { escapeHtml } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { DATA_STRUCTURES_CATALOG } from '../data/dsCatalog.js';

const DS_DIFFICULTY_MAP = {
  arrays: 'Beginner',
  strings: 'Beginner',
  stacks: 'Beginner',
  queues: 'Beginner',
  'linked-lists': 'Intermediate',
  'circular-queues': 'Intermediate',
  'hash-tables': 'Intermediate',
  'binary-trees': 'Intermediate',
  bst: 'Intermediate',
  heaps: 'Advanced',
  graphs: 'Advanced',
  tries: 'Advanced'
};

function getDSIcon(id) {
  switch (id) {
    case 'arrays':
      return { svg: icon('Rows', 'w-4.5 h-4.5 text-sky-600'), bg: 'bg-sky-100/90 border-sky-200/80' };
    case 'strings':
      return { svg: icon('Type', 'w-4.5 h-4.5 text-teal-600'), bg: 'bg-teal-100/90 border-teal-200/80' };
    case 'linked-lists':
      return { svg: icon('Link2', 'w-4.5 h-4.5 text-emerald-600'), bg: 'bg-emerald-100/90 border-emerald-200/80' };
    case 'stacks':
      return { svg: icon('Layers', 'w-4.5 h-4.5 text-amber-600'), bg: 'bg-amber-100/90 border-amber-200/80' };
    case 'queues':
      return { svg: icon('ArrowRightLeft', 'w-4.5 h-4.5 text-indigo-600'), bg: 'bg-indigo-100/90 border-indigo-200/80' };
    case 'circular-queues':
      return { svg: icon('Repeat', 'w-4.5 h-4.5 text-orange-600'), bg: 'bg-orange-100/90 border-orange-200/80' };
    case 'hash-tables':
      return { svg: icon('Hash', 'w-4.5 h-4.5 text-pink-600'), bg: 'bg-pink-100/90 border-pink-200/80' };
    case 'binary-trees':
      return { svg: icon('GitBranch', 'w-4.5 h-4.5 text-emerald-600'), bg: 'bg-emerald-100/90 border-emerald-200/80' };
    case 'bst':
      return { svg: icon('Search', 'w-4.5 h-4.5 text-indigo-600'), bg: 'bg-indigo-100/90 border-indigo-200/80' };
    case 'heaps':
      return { svg: icon('ArrowUpCircle', 'w-4.5 h-4.5 text-amber-600'), bg: 'bg-amber-100/90 border-amber-200/80' };
    case 'graphs':
      return { svg: icon('Share2', 'w-4.5 h-4.5 text-violet-600'), bg: 'bg-violet-100/90 border-violet-200/80' };
    case 'tries':
      return { svg: icon('FolderTree', 'w-4.5 h-4.5 text-cyan-600'), bg: 'bg-cyan-100/90 border-cyan-200/80' };
    default:
      return { svg: icon('Sparkles', 'w-4.5 h-4.5 text-indigo-600'), bg: 'bg-indigo-100/90 border-indigo-200/80' };
  }
}

export function mountDSCatalogGrid(container, options) {
  const {
    selectedDsId,
    onSelectDS,
    title = 'Select Data Structure',
    subtitle = 'Choose from 12 specialized data structure visualizers with interactive step-by-step animation.',
    mode = 'learn'
  } = options;

  let filter = 'all';
  let diffFilter = 'All';
  let categoryFilter = 'all';
  let searchTerm = '';

  const totalAlgorithmsCount = DATA_STRUCTURES_CATALOG.reduce((sum, ds) => sum + ds.algorithmCount, 0);

  const getFiltered = () =>
    DATA_STRUCTURES_CATALOG.filter((ds) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        ds.name.toLowerCase().includes(q) ||
        ds.description.toLowerCase().includes(q) ||
        ds.category.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (categoryFilter !== 'all' && ds.id !== categoryFilter) return false;
      if (diffFilter !== 'All' && DS_DIFFICULTY_MAP[ds.id] !== diffFilter) return false;

      if (filter === 'linear') {
        return ['arrays', 'strings', 'linked-lists', 'stacks', 'queues', 'circular-queues'].includes(ds.id);
      }
      if (filter === 'trees') {
        return ['binary-trees', 'bst', 'heaps', 'tries'].includes(ds.id);
      }
      if (filter === 'non-linear') {
        return ['graphs', 'hash-tables'].includes(ds.id);
      }
      return true;
    });

  const renderGridOnly = () => {
    const gridHost = container.querySelector('#ds-catalog-cards-host');
    if (!gridHost) return;
    const filteredCatalog = getFiltered();

    if (filteredCatalog.length === 0) {
      gridHost.innerHTML = `
        <div class="nadi-glass rounded-2xl p-10 text-center space-y-3">
          <p class="text-base font-semibold text-slate-800">No matching data structures</p>
          <button
            type="button"
            data-ds-reset-filters
            class="nadi-btn-primary px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      `;
      gridHost.querySelector('[data-ds-reset-filters]')?.addEventListener('click', () => {
        filter = 'all';
        diffFilter = 'All';
        categoryFilter = 'all';
        searchTerm = '';
        renderFull();
      });
      return;
    }

    gridHost.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        ${filteredCatalog
          .map((ds) => {
            const isSelected = selectedDsId === ds.id;
            const iconMeta = getDSIcon(ds.id);

            return `
              <div
                data-ds-card="${escapeHtml(ds.id)}"
                class="nadi-glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between cursor-pointer group ${
                  isSelected ? 'ring-2 ring-indigo-500 border-indigo-300 bg-white/95' : ''
                }"
              >
                <div>
                  <div class="flex items-start justify-between gap-2 mb-3">
                    <div class="w-11 h-11 rounded-xl border flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs ${iconMeta.bg}">
                      ${iconMeta.svg}
                    </div>
                    ${icon('ArrowRight', 'w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors')}
                  </div>

                  <h3 class="text-[17px] font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    ${escapeHtml(ds.name)}
                  </h3>
                  <div class="text-xs font-semibold text-sky-700 mt-0.5">
                    ${escapeHtml(ds.category)}
                  </div>

                  <p class="text-[14.5px] text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    ${escapeHtml(ds.description)}
                  </p>
                </div>

                <div class="pt-4 mt-4">
                  <button
                    type="button"
                    data-ds-open="${escapeHtml(ds.id)}"
                    class="nadi-btn-nav w-full py-2.5 px-3.5 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'nadi-btn-primary'
                        : 'bg-sky-50/95 hover:bg-gradient-to-r hover:from-indigo-600 hover:to-violet-600 text-indigo-700 hover:text-white border border-indigo-200/80 hover:border-indigo-500'
                    }"
                  >
                    <span>Open Visualizer</span>
                    ${icon('ArrowRight', 'w-4 h-4 nadi-icon-arrow-right')}
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    gridHost.querySelectorAll('[data-ds-card]').forEach((card) => {
      card.addEventListener('click', () => {
        onSelectDS(card.getAttribute('data-ds-card'));
      });
    });

    gridHost.querySelectorAll('[data-ds-open]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectDS(btn.getAttribute('data-ds-open'));
      });
    });
  };

  const renderControlsAndSidebar = () => {
    // Update active states for sidebar difficulty, categories, tabs without touching search input if already mounted
    container.querySelectorAll('[data-ds-diff]').forEach((btn) => {
      const diff = btn.getAttribute('data-ds-diff');
      const isSelected = diffFilter === diff;
      btn.className = `text-xs sm:text-[13px] px-2.5 py-2 rounded-xl font-semibold transition-all cursor-pointer border ${
        isSelected
          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
          : 'bg-white/90 text-slate-700 border-white hover:text-indigo-700 hover:bg-white'
      }`;
    });

    const allCatBtn = container.querySelector('[data-ds-cat="all"]');
    if (allCatBtn) {
      allCatBtn.className = `nadi-btn-nav w-full text-left text-sm px-3 py-2 rounded-xl flex items-center justify-between transition-all cursor-pointer ${
        categoryFilter === 'all'
          ? 'bg-indigo-100/85 text-indigo-800 font-bold border border-white shadow-2xs'
          : 'text-slate-700 hover:text-indigo-700 hover:bg-white/80'
      }`;
    }

    container.querySelectorAll('[data-ds-cat]').forEach((btn) => {
      const cat = btn.getAttribute('data-ds-cat');
      if (cat === 'all') return;
      const isSelected = categoryFilter === cat;
      btn.className = `nadi-btn-nav w-full text-left text-[13.5px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer ${
        isSelected
          ? 'bg-indigo-600 text-white font-semibold shadow-xs'
          : 'text-slate-700 hover:text-indigo-700 hover:bg-white/80'
      }`;
      const countSpan = btn.querySelector('[data-ds-cat-count]');
      if (countSpan) {
        countSpan.className = `text-xs font-mono tabular-nums shrink-0 ${
          isSelected ? 'text-indigo-100' : 'text-slate-500'
        }`;
      }
    });

    container.querySelectorAll('[data-ds-tab]').forEach((btn) => {
      const tabId = btn.getAttribute('data-ds-tab');
      btn.className = `px-3.5 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap shrink-0 text-xs sm:text-[13px] ${
        filter === tabId
          ? 'nadi-btn-primary text-white font-semibold'
          : 'text-slate-600 hover:text-indigo-700'
      }`;
    });
  };

  const renderFull = () => {
    container.innerHTML = `
      <div class="w-full flex flex-col lg:flex-row gap-4 py-1">
        <aside class="hidden lg:flex w-[244px] shrink-0 flex-col gap-3.5">
          <div class="nadi-glass-panel rounded-2xl p-4 space-y-2.5">
            <div class="text-xs font-bold uppercase tracking-wider text-slate-600 px-0.5">
              Difficulty
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              ${['All', 'Beginner', 'Intermediate', 'Advanced']
                .map(
                  (diff) => `
                <button type="button" data-ds-diff="${diff}">
                  ${diff}
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="nadi-glass-panel rounded-2xl p-4 flex-1 flex flex-col gap-1.5">
            <div class="text-xs font-bold uppercase tracking-wider text-slate-600 px-0.5 pb-1 flex items-center justify-between">
              <span>Categories (12)</span>
            </div>

            <button type="button" data-ds-cat="all">
              <span class="truncate">All Categories</span>
              <span class="text-xs font-mono text-indigo-700 tabular-nums font-semibold">
                ${totalAlgorithmsCount}
              </span>
            </button>

            <div class="space-y-1 max-h-[360px] overflow-y-auto px-0.5 py-0.5">
              ${DATA_STRUCTURES_CATALOG.map((ds) => {
                const iconMeta = getDSIcon(ds.id);
                return `
                  <button type="button" data-ds-cat="${escapeHtml(ds.id)}">
                    <span class="flex items-center gap-2 min-w-0">
                      <span class="shrink-0 opacity-90">${iconMeta.svg}</span>
                      <span class="truncate">${escapeHtml(ds.name)}</span>
                    </span>
                    <span data-ds-cat-count>${ds.algorithmCount}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </aside>

        <div class="flex-1 min-w-0 flex flex-col gap-4">
          <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-3 pb-3.5 border-b border-indigo-200/60">
            <div>
              <div class="flex items-center gap-2 text-xs font-bold tracking-wide text-indigo-700 mb-1 uppercase">
                <span>12 Data Structures</span>
                <span class="text-slate-300" aria-hidden="true">·</span>
                <span class="text-slate-600 font-semibold normal-case">
                  ${mode === 'learn' ? 'Learn & Visualize Algorithms' : 'Interactive Playground & Dry Run'}
                </span>
              </div>
              <h2 class="text-[22px] sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                ${escapeHtml(title)}
              </h2>
              <p class="text-[15.5px] sm:text-[16px] text-slate-600 mt-1 max-w-2xl leading-relaxed">
                ${escapeHtml(subtitle)}
              </p>
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div class="flex items-center bg-white/80 backdrop-blur-md border border-white rounded-full p-1 text-xs sm:text-sm font-medium overflow-x-auto shadow-2xs">
                ${[
                  { id: 'all', label: 'All (12)' },
                  { id: 'linear', label: 'Linear' },
                  { id: 'trees', label: 'Trees & Heaps' }
                ]
                  .map(
                    (tab) => `
                  <button type="button" data-ds-tab="${tab.id}">
                    ${tab.label}
                  </button>
                `
                  )
                  .join('')}
              </div>

              <div class="relative w-full sm:w-52">
                ${icon('Search', 'w-4 h-4 text-slate-400 absolute left-3.5 top-2.5 pointer-events-none')}
                <input
                  id="ds-catalog-search-input"
                  type="text"
                  placeholder="Search data structure..."
                  value="${escapeHtml(searchTerm)}"
                  class="bg-white/90 backdrop-blur-md border border-white text-sm text-slate-800 placeholder-slate-400 rounded-full pl-9 pr-8 py-2 focus:outline-none focus:border-indigo-400 w-full shadow-2xs"
                />
                <button
                  type="button"
                  id="ds-catalog-clear-search"
                  class="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer ${searchTerm ? '' : 'hidden'}"
                  aria-label="Clear search"
                >
                  ${icon('X', 'w-4 h-4')}
                </button>
              </div>
            </div>
          </div>

          <div id="ds-catalog-cards-host"></div>
        </div>
      </div>
    `;

    renderControlsAndSidebar();
    renderGridOnly();

    container.querySelectorAll('[data-ds-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        diffFilter = btn.getAttribute('data-ds-diff');
        renderControlsAndSidebar();
        renderGridOnly();
      });
    });

    container.querySelectorAll('[data-ds-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-ds-cat');
        if (cat === 'all') {
          categoryFilter = 'all';
        } else {
          categoryFilter = categoryFilter === cat ? 'all' : cat;
        }
        renderControlsAndSidebar();
        renderGridOnly();
      });
    });

    container.querySelectorAll('[data-ds-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filter = btn.getAttribute('data-ds-tab');
        categoryFilter = 'all';
        renderControlsAndSidebar();
        renderGridOnly();
      });
    });

    const searchInput = container.querySelector('#ds-catalog-search-input');
    const clearBtn = container.querySelector('#ds-catalog-clear-search');

    searchInput?.addEventListener('input', (e) => {
      searchTerm = e.target.value;
      clearBtn?.classList.toggle('hidden', !searchTerm);
      renderGridOnly();
    });

    clearBtn?.addEventListener('click', () => {
      searchTerm = '';
      if (searchInput) searchInput.value = '';
      clearBtn.classList.add('hidden');
      renderGridOnly();
      searchInput?.focus();
    });
  };

  renderFull();
}
