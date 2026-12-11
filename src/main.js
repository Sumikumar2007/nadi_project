import './styles/main.css';
import { mountSidebar } from './js/components/sidebar.js';
import { createNavbarController } from './js/components/navbar.js';
import { mountLandingPage } from './js/pages/landingPage.js';
import { mountLearnPage } from './js/pages/learnPage.js';
import { mountPracticePage } from './js/pages/practicePage.js';
import { mountAlgorithmsPage } from './js/pages/algorithmsPage.js';
import { getAuthState, subscribeAuth, updatePreferences } from './js/utils/apiClient.js';

const FOOTER_ITEMS = [
  { id: 'home', label: '1. Learning' },
  { id: 'learn', label: '2. Learn DSA' },
  { id: 'practice', label: '3. Practice' },
  { id: 'algorithms', label: '4. Algorithms' }
];

function renderAmbientLayerHtml(vividAmbient) {
  return `
    <div
      class="absolute -top-32 -left-24 w-[500px] h-[500px] rounded-full blur-3xl nadi-orb-1 transition-all duration-500 ${
        vividAmbient ? 'bg-blue-400/38' : 'bg-sky-200/45'
      }"
    ></div>
    <div
      class="absolute top-10 -right-24 w-[560px] h-[560px] rounded-full blur-3xl nadi-orb-2 transition-all duration-500 ${
        vividAmbient ? 'bg-violet-400/40' : 'bg-violet-200/45'
      }"
    ></div>
    <div
      class="absolute -bottom-36 left-1/3 w-[600px] h-[440px] rounded-full blur-3xl nadi-orb-1 transition-all duration-500 ${
        vividAmbient ? 'bg-indigo-400/36' : 'bg-indigo-200/35'
      }"
    ></div>

    <svg
      class="absolute -top-10 right-0 w-[85vw] max-w-[1250px] h-[540px] transition-opacity duration-500 ${
        vividAmbient ? 'opacity-95' : 'opacity-80'
      }"
      viewBox="0 0 1200 540"
      fill="none"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="nadiTopWaveA" x1="0" y1="0" x2="1200" y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="${vividAmbient ? '#93c5fd' : '#e0e7ff'}" stop-opacity="${vividAmbient ? '0.2' : '0.12'}" />
          <stop offset="55%" stop-color="${vividAmbient ? '#818cf8' : '#c7d2fe'}" stop-opacity="${vividAmbient ? '0.38' : '0.34'}" />
          <stop offset="100%" stop-color="${vividAmbient ? '#8b5cf6' : '#ddd6fe'}" stop-opacity="${vividAmbient ? '0.42' : '0.46'}" />
        </linearGradient>
        <linearGradient id="nadiTopWaveB" x1="250" y1="40" x2="1200" y2="520" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="${vividAmbient ? '0.34' : '0.45'}" />
          <stop offset="55%" stop-color="${vividAmbient ? '#60a5fa' : '#bae6fd'}" stop-opacity="${vividAmbient ? '0.3' : '0.26'}" />
          <stop offset="100%" stop-color="${vividAmbient ? '#a78bfa' : '#c4b5fd'}" stop-opacity="${vividAmbient ? '0.4' : '0.34'}" />
        </linearGradient>
      </defs>
      <path
        d="M180,0 C420,165 620,70 860,155 C1040,220 1135,120 1200,90 L1200,0 Z"
        fill="url(#nadiTopWaveA)"
      />
      <path
        d="M320,0 C510,230 740,125 950,245 C1085,320 1160,295 1200,260 L1200,0 Z"
        fill="url(#nadiTopWaveB)"
      />
      <path
        d="M240,38 C460,185 690,95 925,205 C1070,275 1150,210 1200,175"
        stroke="${vividAmbient ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.65)'}"
        stroke-width="1.5"
        fill="none"
      />
    </svg>

    <svg
      class="absolute bottom-0 left-0 w-full h-[180px] transition-opacity duration-500 ${
        vividAmbient ? 'opacity-95' : 'opacity-85'
      }"
      viewBox="0 0 1440 180"
      fill="none"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="nadiBottomWave" x1="0" y1="0" x2="1440" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="${vividAmbient ? '#93c5fd' : '#dbeafe'}" stop-opacity="0.48" />
          <stop offset="48%" stop-color="${vividAmbient ? '#818cf8' : '#c7d2fe'}" stop-opacity="${vividAmbient ? '0.44' : '0.42'}" />
          <stop offset="100%" stop-color="${vividAmbient ? '#a78bfa' : '#ddd6fe'}" stop-opacity="0.52" />
        </linearGradient>
      </defs>
      <path
        d="M0,96 C260,22 480,155 760,92 C1020,34 1230,115 1440,56 L1440,180 L0,180 Z"
        fill="url(#nadiBottomWave)"
      />
      <path
        d="M0,126 C310,68 580,168 910,108 C1150,64 1310,128 1440,94 L1440,180 L0,180 Z"
        fill="${vividAmbient ? 'rgba(238,242,255,0.34)' : 'rgba(255,255,255,0.38)'}"
      />
    </svg>

    <div class="absolute inset-0 nadi-dot-grid transition-opacity duration-500 ${
      vividAmbient ? 'opacity-35' : 'opacity-30'
    }"></div>
  `;
}

function bootstrapNadiApp() {
  const root = document.getElementById('root');
  if (!root) return;

  let currentPage = 'home';
  let selectedAlgorithmId = 'array-bubble-sort';
  let selectedGuideId = null;
  let showAboutModal = false;
  let vividAmbient = false;
  let mobileSidebarOpen = false;
  let activePageController = null;
  let mountedPageId = null;

  root.innerHTML = `
    <div
      id="nadi-shell"
      class="min-h-[100dvh] nadi-pastel-canvas text-slate-900 flex font-sans selection:bg-indigo-500 selection:text-white relative overflow-x-clip transition-colors duration-300"
    >
      <div id="nadi-ambient-layer" class="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true"></div>

      <div id="sidebar-host" class="contents"></div>

      <div class="flex-1 min-w-0 flex flex-col relative z-10">
        <div id="navbar-header-host" class="contents"></div>

        <main class="flex-1 w-full min-w-0 flex flex-col">
          <div id="page-host" class="flex-1 flex flex-col w-full min-w-0"></div>
        </main>

        <footer
          id="nadi-footer"
          class="w-full py-3 px-4 sm:px-6 lg:px-8 border-t border-white/75 bg-white/55 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-2 text-[13.5px] sm:text-sm text-slate-600 shrink-0"
        >
          <div class="flex items-center gap-2">
            <span class="text-slate-900 font-bold">NADI</span>
            <span aria-hidden="true">·</span>
            <span>A Reference for Developers</span>
          </div>
          <div id="nadi-footer-nav" class="flex items-center gap-1 sm:gap-2 flex-wrap justify-center"></div>
        </footer>
      </div>

      <div id="navbar-modals-host" class="contents"></div>
    </div>
  `;

  const shellEl = document.getElementById('nadi-shell');
  const ambientLayer = document.getElementById('nadi-ambient-layer');
  const sidebarHost = document.getElementById('sidebar-host');
  const navbarHeaderHost = document.getElementById('navbar-header-host');
  const navbarModalsHost = document.getElementById('navbar-modals-host');
  const pageHost = document.getElementById('page-host');
  const footerNav = document.getElementById('nadi-footer-nav');

  const renderAmbient = () => {
    if (shellEl) {
      shellEl.classList.toggle('nadi-pastel-canvas-vivid', vividAmbient);
      shellEl.classList.toggle('nadi-pastel-canvas', !vividAmbient);
    }
    if (ambientLayer) {
      ambientLayer.innerHTML = renderAmbientLayerHtml(vividAmbient);
    }
  };

  const renderFooter = () => {
    if (!footerNav) return;
    footerNav.innerHTML = FOOTER_ITEMS.map((item, idx) => {
      const separator =
        idx > 0
          ? `<span class="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>`
          : '';
      const activeClass =
        currentPage === item.id
          ? 'text-indigo-700 font-bold bg-white/85 shadow-2xs border border-white'
          : 'text-slate-700 hover:text-indigo-700 hover:bg-white/75';
      return `${separator}<button
        type="button"
        data-footer-nav="${item.id}"
        class="px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeClass}"
      >${item.label}</button>`;
    }).join('');

    footerNav.querySelectorAll('[data-footer-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-footer-nav');
        if (target) handleNavigate(target);
      });
    });
  };

  const handleSelectAlgorithm = (id) => {
    selectedAlgorithmId = id;
    if (getAuthState().isAuthenticated) {
      updatePreferences({ last_algorithm_id: id });
    }
    if (mountedPageId === 'learn') {
      activePageController?.update?.({ selectedAlgorithmId });
    }
  };

  const handleSelectGuide = (guideId) => {
    selectedGuideId = guideId;
    if (mountedPageId === 'algorithms') {
      activePageController?.update?.({ selectedGuideId });
    }
  };

  const handleToggleAmbient = () => {
    vividAmbient = !vividAmbient;
    renderAmbient();
    renderSidebar();
    syncNavbar();
    if (getAuthState().isAuthenticated) {
      updatePreferences({ vivid_ambient: vividAmbient });
    }
  };

  const handleSetShowAbout = (val) => {
    showAboutModal = Boolean(val);
    syncNavbar();
  };

  const handleNavigate = (page) => {
    showAboutModal = false;
    if (page !== 'practice' && window.location.hash.startsWith('#practice')) {
      window.location.hash = '';
    }
    if (page !== 'algorithms') {
      selectedGuideId = null;
    }
    const pageChanged = currentPage !== page;
    currentPage = page;
    renderSidebar();
    syncNavbar();
    renderFooter();
    if (pageChanged) {
      mountCurrentPage();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPracticeDS = (target) => {
    showAboutModal = false;
    window.location.hash = `#practice/${target}`;
    const pageChanged = currentPage !== 'practice';
    currentPage = 'practice';
    renderSidebar();
    syncNavbar();
    renderFooter();
    if (pageChanged) {
      mountCurrentPage();
    }
  };

  const renderSidebar = () => {
    if (!sidebarHost) return;
    mountSidebar(
      sidebarHost,
      {
        currentPage,
        vividAmbient,
        mobileOpen: mobileSidebarOpen
      },
      {
        onNavigate: handleNavigate,
        onOpenAbout: () => handleSetShowAbout(true),
        onToggleAmbient: handleToggleAmbient,
        onCloseMobile: () => {
          mobileSidebarOpen = false;
          renderSidebar();
        }
      }
    );
  };

  const navbarController = createNavbarController(navbarHeaderHost, navbarModalsHost, {
    onNavigate: handleNavigate,
    onSelectAlgorithm: handleSelectAlgorithm,
    onSelectGuide: handleSelectGuide,
    onSelectPracticeDS: handleSelectPracticeDS,
    setShowAboutModal: handleSetShowAbout,
    onToggleAmbient: handleToggleAmbient,
    onOpenMobileSidebar: () => {
      mobileSidebarOpen = true;
      renderSidebar();
    }
  });

  const syncNavbar = () => {
    navbarController.update({
      currentPage,
      showAboutModal,
      vividAmbient
    });
  };

  const mountCurrentPage = () => {
    if (!pageHost) return;
    activePageController?.destroy?.();
    activePageController = null;
    pageHost.innerHTML = '';
    pageHost.classList.remove('nadi-page-enter');
    void pageHost.offsetWidth;
    pageHost.classList.add('nadi-page-enter');

    mountedPageId = currentPage;
    if (currentPage === 'home') {
      activePageController = mountLandingPage(pageHost, {
        onNavigate: handleNavigate,
        onSelectAlgorithm: handleSelectAlgorithm,
        onSelectGuide: handleSelectGuide
      });
    } else if (currentPage === 'learn') {
      activePageController = mountLearnPage(pageHost, {
        selectedAlgorithmId,
        onSelectAlgorithm: handleSelectAlgorithm,
        onNavigate: handleNavigate
      });
    } else if (currentPage === 'practice') {
      activePageController = mountPracticePage(pageHost);
    } else if (currentPage === 'algorithms') {
      activePageController = mountAlgorithmsPage(pageHost, {
        selectedGuideId,
        onClearSelectedGuide: () => {
          selectedGuideId = null;
        },
        onSelectAlgorithm: handleSelectAlgorithm,
        onNavigate: handleNavigate
      });
    }
  };

  const closeAboutOnRouteChange = () => {
    if (showAboutModal) {
      showAboutModal = false;
      syncNavbar();
    }
  };

  let lastSyncedUserId = null;
  subscribeAuth(({ isAuthenticated, user }) => {
    if (isAuthenticated && user && user.id !== lastSyncedUserId) {
      lastSyncedUserId = user.id;
      if (typeof user.vivid_ambient === 'boolean' && user.vivid_ambient !== vividAmbient) {
        vividAmbient = user.vivid_ambient;
        renderAmbient();
        renderSidebar();
        syncNavbar();
      }
    } else if (!isAuthenticated) {
      lastSyncedUserId = null;
    }
  });

  window.addEventListener('hashchange', closeAboutOnRouteChange);
  window.addEventListener('popstate', closeAboutOnRouteChange);

  renderAmbient();
  renderSidebar();
  syncNavbar();
  renderFooter();
  mountCurrentPage();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapNadiApp, { once: true });
} else {
  bootstrapNadiApp();
}
