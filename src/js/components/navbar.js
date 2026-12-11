import { escapeHtml } from '../utils/dom.js';
import { icon, renderNadiLogo } from '../utils/icons.js';
import { DS_ALGORITHMS } from '../data/dsAlgorithms.js';
import { DATA_STRUCTURES_CATALOG } from '../data/dsCatalog.js';
import { ALL_ALGORITHMS } from '../data/library/index.js';
import {
  getAuthState,
  loginUser,
  registerUser,
  logoutUser,
  subscribeAuth
} from '../utils/apiClient.js';

export function createNavbarController(headerContainer, modalContainer, actions) {
  let showAuthModal = null; // 'login' | 'signup' | null
  let showSearchModal = false;
  let showQuickPopover = false;
  let globalQuery = '';
  let email = '';
  let password = '';
  let displayName = '';
  let authError = null;
  let authLoading = false;
  let authSuccess = false;
  let currentState = { currentPage: 'home', showAboutModal: false, vividAmbient: false };

  const getUserInitials = (user) => {
    const src = (user?.display_name || user?.email || 'NA').trim();
    const parts = src.split(/[\s@._-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return src.slice(0, 2).toUpperCase() || 'NA';
  };

  const getSearchResults = (query) => {
    const q = (query || '').trim().toLowerCase();
    const visualizers = DS_ALGORITHMS.filter(
      (a) =>
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.shortDesc.toLowerCase().includes(q) ||
        a.dsId.toLowerCase().includes(q)
    ).slice(0, 6);

    const guides = ALL_ALGORITHMS.filter(
      (a) =>
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.shortDesc.toLowerCase().includes(q)
    ).slice(0, 6);

    const structures = DATA_STRUCTURES_CATALOG.filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q)
    ).slice(0, 4);

    return { visualizers, guides, structures };
  };

  const renderSearchResultsHtml = () => {
    const { visualizers, guides, structures } = getSearchResults(globalQuery);
    const parts = [];

    if (visualizers.length > 0) {
      parts.push(`
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-indigo-600 px-2 mb-1.5 flex items-center gap-1.5">
            ${icon('Play', 'w-3 h-3')}
            Interactive Visualizers (Learn DSA)
          </div>
          <div class="space-y-1">
            ${visualizers
              .map(
                (algo) => `
              <button
                type="button"
                data-search-vis="${escapeHtml(algo.id)}"
                class="nadi-btn-nav w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50/90 flex items-center justify-between gap-2 transition-all cursor-pointer"
              >
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-slate-900 truncate">${escapeHtml(algo.name)}</div>
                  <div class="text-[11px] text-slate-500 truncate">${escapeHtml(algo.shortDesc)}</div>
                </div>
                <span class="text-[10px] font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg shrink-0">
                  ${escapeHtml(algo.difficulty)}
                </span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `);
    }

    if (structures.length > 0) {
      parts.push(`
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-violet-600 px-2 mb-1.5 flex items-center gap-1.5">
            ${icon('Code2', 'w-3 h-3')}
            Practice Playgrounds
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${structures
              .map(
                (ds) => `
              <button
                type="button"
                data-search-ds="${escapeHtml(ds.id)}"
                class="nadi-btn-nav text-left px-3 py-2 rounded-xl bg-white/80 hover:bg-indigo-50/90 border border-indigo-100 flex items-center justify-between gap-2 transition-all cursor-pointer"
              >
                <span class="text-xs font-semibold text-slate-800 truncate">${escapeHtml(ds.name)}</span>
                ${icon('ArrowRight', 'w-3.5 h-3.5 text-indigo-500 shrink-0 nadi-icon-arrow-right')}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `);
    }

    if (guides.length > 0) {
      parts.push(`
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-sky-600 px-2 mb-1.5 flex items-center gap-1.5">
            ${icon('BookOpen', 'w-3 h-3')}
            Algorithm Reference Guides
          </div>
          <div class="space-y-1">
            ${guides
              .map(
                (guide) => `
              <button
                type="button"
                data-search-guide="${escapeHtml(guide.id)}"
                class="nadi-btn-nav w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50/90 flex items-center justify-between gap-2 transition-all cursor-pointer"
              >
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-slate-900 truncate">${escapeHtml(guide.name)}</div>
                  <div class="text-[11px] text-slate-500 truncate">${escapeHtml(guide.category)}</div>
                </div>
                <span class="text-[11px] text-indigo-600 font-semibold shrink-0">Guide →</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `);
    }

    if (visualizers.length === 0 && guides.length === 0 && structures.length === 0) {
      parts.push(`
        <div class="py-8 text-center text-xs text-slate-500">
          No matching algorithms or data structures found for &ldquo;${escapeHtml(globalQuery)}&rdquo;.
        </div>
      `);
    }

    return parts.join('');
  };

  const bindSearchResultsEvents = (resultsEl) => {
    if (!resultsEl) return;
    resultsEl.querySelectorAll('[data-search-vis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-search-vis');
        actions.onSelectAlgorithm(id);
        actions.onNavigate('learn');
        showSearchModal = false;
        renderModals();
      });
    });

    resultsEl.querySelectorAll('[data-search-ds]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-search-ds');
        actions.onSelectPracticeDS(id);
        showSearchModal = false;
        renderModals();
      });
    });

    resultsEl.querySelectorAll('[data-search-guide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-search-guide');
        actions.onSelectGuide(id);
        actions.onNavigate('algorithms');
        showSearchModal = false;
        renderModals();
      });
    });
  };

  const renderHeader = () => {
    const { currentPage, vividAmbient } = currentState;
    const navItems = [
      { id: 'home', label: 'Home' },
      { id: 'learn', label: 'Learn DSA' },
      { id: 'practice', label: 'Practice' },
      { id: 'algorithms', label: 'Algorithms' }
    ];
    const showTopNavLinks = currentPage === 'learn' || currentPage === 'algorithms';

    headerContainer.innerHTML = `
      <header class="sticky top-0 z-30 w-full h-[64px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-white/75 bg-white/45 backdrop-blur-xl select-none shrink-0">
        <div class="flex items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            data-nav-open-mobile-sidebar
            aria-label="Open Navigation Sidebar"
            class="lg:hidden p-2 rounded-xl text-slate-700 hover:text-indigo-700 bg-white/85 hover:bg-white border border-white/95 hover:border-indigo-200/80 shadow-xs transition-all cursor-pointer shrink-0"
          >
            ${icon('Menu', 'w-4 h-4')}
          </button>

          <div class="lg:hidden shrink-0">
            <button
              type="button"
              data-nav-go="home"
              class="cursor-pointer rounded-xl px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              ${renderNadiLogo('sm', true, 'nadiLogoNavbar')}
            </button>
          </div>

          ${
            showTopNavLinks
              ? `
            <nav class="hidden md:flex items-center gap-5 lg:gap-7 text-[16px] font-medium ml-1">
              ${navItems
                .map((item) => {
                  const isActive = currentPage === item.id;
                  return `
                  <button
                    type="button"
                    data-nav-go="${item.id}"
                    class="relative px-2.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      isActive
                        ? 'text-indigo-700 font-bold bg-white/75'
                        : 'text-slate-700 hover:text-indigo-700 hover:bg-white/75'
                    }"
                  >
                    <span>${item.label}</span>
                    ${
                      isActive
                        ? '<span class="absolute inset-x-2 -bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500"></span>'
                        : ''
                    }
                  </button>
                `;
                })
                .join('')}
              <button
                type="button"
                data-nav-about
                class="px-2.5 py-1.5 rounded-xl text-slate-700 hover:text-indigo-700 hover:bg-white/75 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                About
              </button>
            </nav>
          `
              : `
            <button
              type="button"
              data-nav-open-search
              class="nadi-btn-nav hidden sm:flex items-center justify-between w-full max-w-[380px] bg-white/85 hover:bg-white border border-white/95 hover:border-indigo-200/80 rounded-2xl px-4 py-2 text-sm text-slate-500 shadow-[0_4px_16px_-6px_rgba(99,102,241,0.14)] transition-all cursor-pointer"
            >
              <span class="flex items-center gap-2.5 truncate">
                ${icon('Search', 'w-4 h-4 text-slate-500 shrink-0')}
                <span class="truncate text-slate-600">Search algorithms, topics..</span>
              </span>
              <span class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-indigo-50/90 border border-indigo-100 text-[11px] font-mono font-semibold text-indigo-700 shrink-0">
                Ctrl + K
              </span>
            </button>
          `
          }
        </div>

        <div class="flex items-center gap-2 sm:gap-2.5 shrink-0 relative">
          ${
            showTopNavLinks
              ? `
            <button
              type="button"
              data-nav-open-search
              title="Search algorithms & data structures (Ctrl+K)"
              aria-label="Search algorithms"
              class="w-9 h-9 rounded-full bg-white/85 hover:bg-white border border-white/95 hover:border-indigo-200/80 flex items-center justify-center text-slate-600 hover:text-indigo-700 shadow-xs transition-all cursor-pointer"
            >
              ${icon('Search', 'w-4 h-4')}
            </button>
          `
              : ''
          }

          <button
            type="button"
            data-nav-toggle-ambient
            title="${vividAmbient ? 'Switch to Soft Pastel glow' : 'Switch to Vivid Aura glow'}"
            aria-label="Toggle pastel aura intensity"
            class="w-9 h-9 rounded-full bg-white/85 hover:bg-white border border-white/95 hover:border-indigo-200/80 flex items-center justify-center text-slate-600 hover:text-indigo-700 shadow-xs transition-all cursor-pointer"
          >
            ${icon('Sparkles', 'w-4 h-4 nadi-icon-sparkle')}
          </button>

          <div class="relative">
            <button
              type="button"
              data-nav-toggle-quick
              title="Quick Links & Keyboard Shortcuts"
              aria-label="Quick Links & Shortcuts"
              class="w-9 h-9 rounded-full bg-white/85 hover:bg-white border border-white/95 hover:border-indigo-200/80 flex items-center justify-center text-slate-600 hover:text-indigo-700 shadow-xs transition-all cursor-pointer relative"
            >
              ${icon('Bell', 'w-4 h-4')}
              <span class="w-2 h-2 rounded-full bg-indigo-500 ring-2 ring-white absolute top-1.5 right-2"></span>
            </button>

            ${
              showQuickPopover
                ? `
              <div class="absolute right-0 mt-2 w-72 nadi-glass rounded-2xl p-3.5 shadow-2xl z-50 border border-white">
                <div class="flex items-center justify-between pb-2 mb-2 border-b border-indigo-100">
                  <span class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    ${icon('Keyboard', 'w-3.5 h-3.5 text-indigo-600')}
                    Quick Jump &amp; Shortcuts
                  </span>
                  <button
                    type="button"
                    data-quick-close
                    class="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Close popover"
                  >
                    ${icon('X', 'w-3.5 h-3.5')}
                  </button>
                </div>

                <div class="space-y-1.5 text-xs">
                  <button
                    type="button"
                    data-quick-bubble
                    class="nadi-btn-nav w-full text-left px-2.5 py-2 rounded-xl hover:bg-indigo-50/90 text-slate-700 hover:text-indigo-700 flex items-center justify-between cursor-pointer transition-all"
                  >
                    <span>Bubble Sort Visualizer</span>
                    ${icon('ArrowRight', 'w-3.5 h-3.5 nadi-icon-arrow-right')}
                  </button>
                  <button
                    type="button"
                    data-quick-normal
                    class="nadi-btn-nav w-full text-left px-2.5 py-2 rounded-xl hover:bg-indigo-50/90 text-slate-700 hover:text-indigo-700 flex items-center justify-between cursor-pointer transition-all"
                  >
                    <span>Normal Java Sandbox</span>
                    ${icon('ArrowRight', 'w-3.5 h-3.5 nadi-icon-arrow-right')}
                  </button>
                  <button
                    type="button"
                    data-quick-about
                    class="nadi-btn-nav w-full text-left px-2.5 py-2 rounded-xl hover:bg-indigo-50/90 text-slate-700 hover:text-indigo-700 flex items-center justify-between cursor-pointer transition-all"
                  >
                    <span>About NADI Platform</span>
                    ${icon('ArrowRight', 'w-3.5 h-3.5 nadi-icon-arrow-right')}
                  </button>
                </div>

                <div class="mt-2.5 pt-2 border-t border-indigo-100 text-[11px] text-slate-500 flex items-center justify-between font-mono">
                  <span>Step: ← / →</span>
                  <span>Reset: R</span>
                  <span>Search: ⌘K</span>
                </div>
              </div>
            `
                : ''
            }
          </div>

          ${(() => {
            const { isAuthenticated, user } = getAuthState();
            const badgeText = isAuthenticated ? getUserInitials(user) : 'NA';
            const labelText = isAuthenticated ? user.display_name || user.email : 'Workspace';
            return `
          <button
            type="button"
            data-nav-open-auth
            class="flex items-center gap-2 bg-white/85 hover:bg-white border border-white/95 hover:border-indigo-200/80 rounded-full pl-1.5 pr-3 py-1 shadow-xs transition-all cursor-pointer"
          >
            <span class="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-[11px] font-bold flex items-center justify-center shadow-xs">
              ${escapeHtml(badgeText)}
            </span>
            <span class="hidden sm:inline text-xs font-semibold text-slate-800 whitespace-nowrap max-w-[120px] truncate">
              ${escapeHtml(labelText)}
            </span>
          </button>`;
          })()}
        </div>
      </header>
    `;

    headerContainer.querySelector('[data-nav-open-mobile-sidebar]')?.addEventListener('click', () => {
      actions.onOpenMobileSidebar();
    });
    headerContainer.querySelectorAll('[data-nav-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        actions.onNavigate(btn.getAttribute('data-nav-go'));
      });
    });
    headerContainer.querySelector('[data-nav-about]')?.addEventListener('click', () => {
      actions.setShowAboutModal(true);
    });
    headerContainer.querySelectorAll('[data-nav-open-search]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showSearchModal = true;
        renderModals();
      });
    });
    headerContainer.querySelector('[data-nav-toggle-ambient]')?.addEventListener('click', () => {
      actions.onToggleAmbient();
    });
    headerContainer.querySelector('[data-nav-toggle-quick]')?.addEventListener('click', () => {
      showQuickPopover = !showQuickPopover;
      renderHeader();
    });
    headerContainer.querySelector('[data-quick-close]')?.addEventListener('click', () => {
      showQuickPopover = false;
      renderHeader();
    });
    headerContainer.querySelector('[data-quick-bubble]')?.addEventListener('click', () => {
      actions.onSelectAlgorithm('array-bubble-sort');
      actions.onNavigate('learn');
      showQuickPopover = false;
      renderHeader();
    });
    headerContainer.querySelector('[data-quick-normal]')?.addEventListener('click', () => {
      actions.onSelectPracticeDS('normal');
      showQuickPopover = false;
      renderHeader();
    });
    headerContainer.querySelector('[data-quick-about]')?.addEventListener('click', () => {
      actions.setShowAboutModal(true);
      showQuickPopover = false;
      renderHeader();
    });
    headerContainer.querySelector('[data-nav-open-auth]')?.addEventListener('click', () => {
      authError = null;
      showAuthModal = 'login';
      renderModals();
    });
  };

  const renderModals = () => {
    const parts = [];

    if (showSearchModal) {
      parts.push(`
        <div
          id="nadi-search-backdrop"
          class="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 p-4"
        >
          <div
            id="nadi-search-card"
            class="nadi-glass w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl border border-white"
          >
            <div class="flex items-center gap-3 px-4 py-3.5 border-b border-indigo-100 bg-white/85">
              ${icon('Search', 'w-4 h-4 text-indigo-600 shrink-0')}
              <input
                id="nadi-global-search-input"
                type="text"
                value="${escapeHtml(globalQuery)}"
                placeholder="Search algorithms, data structures, or topics..."
                class="flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                id="nadi-search-close-btn"
                class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-indigo-50 cursor-pointer"
                aria-label="Close search"
              >
                ${icon('X', 'w-4 h-4')}
              </button>
            </div>

            <div id="nadi-search-results" class="max-h-[60vh] overflow-y-auto p-3 space-y-4 bg-white/75">
              ${renderSearchResultsHtml()}
            </div>

            <div class="px-4 py-2.5 bg-indigo-50/70 border-t border-indigo-100 flex items-center justify-between text-[11px] text-slate-500">
              <span class="flex items-center gap-1">
                ${icon('Command', 'w-3 h-3 text-indigo-600')}
                Jump directly to any visualizer, guide, or editor
              </span>
              <span class="font-mono">ESC to close</span>
            </div>
          </div>
        </div>
      `);
    }

    if (showAuthModal) {
      const { isAuthenticated, user } = getAuthState();
      parts.push(`
        <div
          id="nadi-auth-backdrop"
          class="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            id="nadi-auth-card"
            class="nadi-glass w-full max-w-sm rounded-3xl p-6 relative shadow-2xl my-auto border border-white"
          >
            <button
              type="button"
              id="nadi-auth-close-btn"
              class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-indigo-50 transition-all cursor-pointer"
              aria-label="Close"
            >
              ${icon('X', 'w-4 h-4')}
            </button>

            <div class="text-center mb-5">
              <div class="inline-flex justify-center mb-2">
                ${renderNadiLogo('md', false, 'nadiLogoAuth')}
              </div>
              <h3 class="text-lg font-bold text-slate-900">
                ${
                  isAuthenticated
                    ? 'NADI Workspace Account'
                    : showAuthModal === 'login'
                    ? 'Welcome back to NADI'
                    : 'Join NADI'
                }
              </h3>
              <p class="text-xs text-slate-500 mt-1">
                ${
                  isAuthenticated
                    ? 'Your saved snippets, progress & preferences sync with SQLite'
                    : showAuthModal === 'login'
                    ? 'Sign in to sync snippets, learning progress & run history'
                    : 'Create your workspace account backed by Flask & SQLite'
                }
              </p>
            </div>

            ${
              isAuthenticated && user
                ? `
              <div class="space-y-4">
                <div class="bg-white/85 border border-indigo-100 rounded-2xl p-4 flex items-center gap-3">
                  <span class="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
                    ${escapeHtml(getUserInitials(user))}
                  </span>
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(user.display_name)}</div>
                    <div class="text-xs text-slate-500 truncate">${escapeHtml(user.email)}</div>
                  </div>
                </div>

                <div class="bg-emerald-50/90 border border-emerald-200 text-emerald-700 text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-2 font-medium">
                  ${icon('Database', 'w-4 h-4 text-emerald-600 shrink-0')}
                  <span>Connected to Python Flask + SQLite Workspace</span>
                </div>

                <button
                  type="button"
                  id="nadi-auth-logout-btn"
                  class="w-full nadi-btn-secondary text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer text-rose-700 hover:bg-rose-50"
                >
                  <span>Sign Out</span>
                </button>
              </div>
            `
                : authSuccess
                ? `
              <div class="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs p-4 rounded-2xl flex items-center justify-center gap-2 font-medium">
                ${icon('Check', 'w-4 h-4 text-emerald-600')}
                <span>Workspace ready. Happy coding!</span>
              </div>
            `
                : `
              <form id="nadi-auth-form" class="space-y-3.5">
                ${
                  authError
                    ? `
                  <div class="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2.5 rounded-xl font-medium">
                    ${escapeHtml(authError)}
                  </div>
                `
                    : ''
                }

                ${
                  showAuthModal === 'signup'
                    ? `
                  <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1.5">
                      Display Name
                    </label>
                    <input
                      id="nadi-auth-name"
                      type="text"
                      value="${escapeHtml(displayName)}"
                      placeholder="Ada Lovelace"
                      class="w-full bg-white/90 border border-indigo-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                `
                    : ''
                }

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="nadi-auth-email"
                    type="email"
                    required
                    value="${escapeHtml(email)}"
                    placeholder="learner@nadi.dev"
                    class="w-full bg-white/90 border border-indigo-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    id="nadi-auth-password"
                    type="password"
                    required
                    minlength="6"
                    value="${escapeHtml(password)}"
                    placeholder="Enter password (min 6 chars)"
                    class="w-full bg-white/90 border border-indigo-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <button
                  type="submit"
                  ${authLoading ? 'disabled' : ''}
                  class="w-full nadi-btn-primary text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <span>${
                    authLoading
                      ? 'Please wait...'
                      : showAuthModal === 'login'
                      ? 'Continue to Workspace'
                      : 'Create Workspace'
                  }</span>
                  ${icon('ArrowRight', 'w-3.5 h-3.5 nadi-icon-arrow-right')}
                </button>

                <div class="text-center pt-1">
                  <button
                    type="button"
                    id="nadi-auth-switch-btn"
                    class="text-xs text-indigo-600 hover:text-indigo-800 px-2.5 py-1 rounded-lg hover:bg-indigo-50 font-medium cursor-pointer"
                  >
                    ${showAuthModal === 'login' ? 'New to NADI? Create workspace' : 'Already registered? Sign in'}
                  </button>
                </div>
              </form>
            `
            }
          </div>
        </div>
      `);
    }

    if (currentState.showAboutModal) {
      parts.push(`
        <div
          id="nadi-about-backdrop"
          class="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            id="nadi-about-card"
            class="bg-white/92 backdrop-blur-2xl w-full max-w-[440px] rounded-3xl p-6 sm:p-7 relative shadow-[0_24px_60px_-12px_rgba(79,70,229,0.28)] border border-white my-auto"
          >
            <button
              type="button"
              id="nadi-about-close-btn"
              class="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-indigo-50 transition-all cursor-pointer"
              aria-label="Close"
            >
              ${icon('X', 'w-4 h-4')}
            </button>

            <div class="flex items-center gap-3 mb-3.5">
              ${renderNadiLogo('md', false, 'nadiLogoAbout')}
              <h3 class="text-2xl font-extrabold text-slate-900 tracking-tight">About NADI</h3>
            </div>

            <p class="text-[16px] text-slate-700 leading-relaxed mb-5">
              NADI is an interactive platform to learn DSA with visualizations, practice problems, and step-by-step explanations.
            </p>

            <div class="space-y-3 mb-6">
              ${[
                'Visualize algorithms in action',
                'Practice with real code & live dry runs',
                'Inspect variables, pointers & call stacks'
              ]
                .map(
                  (item) => `
                <div class="flex items-center gap-3 text-[15.5px] font-medium text-slate-800">
                  <span class="w-5.5 h-5.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
                    ${icon('Check', 'w-3.5 h-3.5 stroke-[2.7]')}
                  </span>
                  <span>${item}</span>
                </div>
              `
                )
                .join('')}
            </div>

            <div class="pt-4 border-t border-indigo-100/90 flex items-center justify-between gap-3">
              <span class="text-sm text-slate-600">
                Built with <span class="text-rose-500">♥</span> for developers and learners.
              </span>
              <button
                type="button"
                id="nadi-about-gotit-btn"
                class="nadi-btn-primary text-sm font-semibold px-5 py-2.5 rounded-2xl cursor-pointer shrink-0"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      `);
    }

    modalContainer.innerHTML = parts.join('');

    // Search Modal bindings
    if (showSearchModal) {
      const backdrop = modalContainer.querySelector('#nadi-search-backdrop');
      const card = modalContainer.querySelector('#nadi-search-card');
      const searchInput = modalContainer.querySelector('#nadi-global-search-input');
      const resultsEl = modalContainer.querySelector('#nadi-search-results');
      const closeBtn = modalContainer.querySelector('#nadi-search-close-btn');

      backdrop?.addEventListener('click', () => {
        showSearchModal = false;
        renderModals();
      });
      card?.addEventListener('click', (e) => e.stopPropagation());
      closeBtn?.addEventListener('click', () => {
        showSearchModal = false;
        renderModals();
      });

      searchInput?.focus();
      searchInput?.addEventListener('input', (e) => {
        globalQuery = e.target.value;
        if (resultsEl) {
          resultsEl.innerHTML = renderSearchResultsHtml();
          bindSearchResultsEvents(resultsEl);
        }
      });

      bindSearchResultsEvents(resultsEl);
    }

    // Auth Modal bindings
    if (showAuthModal) {
      modalContainer.querySelector('#nadi-auth-backdrop')?.addEventListener('click', () => {
        showAuthModal = null;
        authError = null;
        renderModals();
      });
      modalContainer.querySelector('#nadi-auth-card')?.addEventListener('click', (e) => e.stopPropagation());
      modalContainer.querySelector('#nadi-auth-close-btn')?.addEventListener('click', () => {
        showAuthModal = null;
        authError = null;
        renderModals();
      });
      modalContainer.querySelector('#nadi-auth-name')?.addEventListener('input', (e) => {
        displayName = e.target.value;
      });
      modalContainer.querySelector('#nadi-auth-email')?.addEventListener('input', (e) => {
        email = e.target.value;
      });
      modalContainer.querySelector('#nadi-auth-password')?.addEventListener('input', (e) => {
        password = e.target.value;
      });
      modalContainer.querySelector('#nadi-auth-switch-btn')?.addEventListener('click', () => {
        authError = null;
        showAuthModal = showAuthModal === 'login' ? 'signup' : 'login';
        renderModals();
      });
      modalContainer.querySelector('#nadi-auth-logout-btn')?.addEventListener('click', async () => {
        await logoutUser();
        password = '';
        showAuthModal = null;
        renderHeader();
        renderModals();
      });
      modalContainer.querySelector('#nadi-auth-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (authLoading) return;
        authError = null;
        authLoading = true;
        renderModals();

        const result =
          showAuthModal === 'signup'
            ? await registerUser({ email, password, displayName })
            : await loginUser({ email, password });

        authLoading = false;
        if (!result.ok) {
          authError = result.error || 'Authentication failed.';
          renderModals();
          return;
        }

        password = '';
        authSuccess = true;
        renderHeader();
        renderModals();
        setTimeout(() => {
          authSuccess = false;
          showAuthModal = null;
          renderModals();
        }, 900);
      });
    }

    // About Modal bindings
    if (currentState.showAboutModal) {
      modalContainer.querySelector('#nadi-about-backdrop')?.addEventListener('click', () => {
        actions.setShowAboutModal(false);
      });
      modalContainer.querySelector('#nadi-about-card')?.addEventListener('click', (e) => e.stopPropagation());
      modalContainer.querySelector('#nadi-about-close-btn')?.addEventListener('click', () => {
        actions.setShowAboutModal(false);
      });
      modalContainer.querySelector('#nadi-about-gotit-btn')?.addEventListener('click', () => {
        actions.setShowAboutModal(false);
      });
    }
  };

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      showSearchModal = !showSearchModal;
      renderModals();
    }
    if (e.key === 'Escape') {
      let changed = false;
      if (showSearchModal) {
        showSearchModal = false;
        changed = true;
      }
      if (showQuickPopover) {
        showQuickPopover = false;
        renderHeader();
      }
      if (currentState.showAboutModal) {
        actions.setShowAboutModal(false);
      }
      if (showAuthModal) {
        showAuthModal = null;
        changed = true;
      }
      if (changed) renderModals();
    }
  };
  const onOpenAuthEvent = (e) => {
    authError = null;
    showAuthModal = e?.detail?.mode === 'signup' ? 'signup' : 'login';
    renderModals();
  };
  const unsubscribeAuth = subscribeAuth(() => {
    renderHeader();
    if (showAuthModal) renderModals();
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('nadi-open-auth', onOpenAuthEvent);

  return {
    update(nextState) {
      currentState = nextState;
      renderHeader();
      renderModals();
    },
    destroy() {
      unsubscribeAuth();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('nadi-open-auth', onOpenAuthEvent);
    }
  };
}
