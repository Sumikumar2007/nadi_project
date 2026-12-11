import { icon, renderNadiLogo } from '../utils/icons.js';

export function mountSidebar(container, state, actions) {
  const { currentPage, vividAmbient, mobileOpen } = state;

  const navItems = [
    {
      id: 'home',
      label: 'Home',
      iconName: 'Home',
      active: currentPage === 'home'
    },
    {
      id: 'learn',
      label: 'Learn DSA',
      iconName: 'CheckCircle2',
      active: currentPage === 'learn'
    },
    {
      id: 'practice',
      label: 'Practice',
      iconName: 'ShieldCheck',
      active: currentPage === 'practice'
    },
    {
      id: 'algorithms',
      label: 'Algorithms',
      iconName: 'Compass',
      active: currentPage === 'algorithms'
    },
    {
      id: 'about',
      label: 'About NADI',
      iconName: 'Info',
      active: false
    }
  ];

  const renderNavContent = (isMobile) => `
    <div class="flex flex-col justify-between h-full px-3.5 py-6 select-none">
      <div class="space-y-7">
        <div class="flex items-center justify-between px-2">
          <button
            type="button"
            data-sidebar-logo
            class="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl px-1 py-0.5"
          >
            ${renderNadiLogo('md', true, isMobile ? 'nadiLogoMobile' : 'nadiLogoDesktop')}
          </button>
          ${
            isMobile
              ? `
            <button
              type="button"
              data-sidebar-close-mobile
              class="lg:hidden p-1.5 rounded-xl text-slate-500 hover:text-indigo-700 hover:bg-white/90 cursor-pointer transition-all"
              aria-label="Close sidebar"
            >
              ${icon('X', 'w-4 h-4')}
            </button>
          `
              : ''
          }
        </div>

        <nav class="space-y-2" aria-label="Primary Sidebar Navigation">
          ${navItems
            .map(
              (item) => `
            <button
              type="button"
              data-sidebar-nav="${item.id}"
              class="nadi-btn-nav w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[16px] leading-snug transition-all cursor-pointer group ${
                item.active
                  ? 'nadi-sidebar-active text-indigo-800 font-semibold'
                  : 'text-slate-700 hover:text-indigo-800 hover:bg-white/85 font-medium border border-transparent hover:border-white/90'
              }"
            >
              <span class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                item.active
                  ? 'bg-white/95 text-indigo-600 shadow-2xs'
                  : 'text-slate-600 group-hover:bg-white/90 group-hover:text-indigo-600 group-hover:scale-105'
              }">
                ${icon(item.iconName, 'w-4.5 h-4.5')}
              </span>
              <span class="truncate">${item.label}</span>
            </button>
          `
            )
            .join('')}
        </nav>
      </div>

      <div class="pt-4">
        <button
          type="button"
          data-sidebar-ambient
          class="nadi-btn-nav w-full bg-white/80 hover:bg-white/98 border border-white/95 hover:border-indigo-200/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-sm font-semibold text-slate-700 hover:text-indigo-800 shadow-xs transition-all cursor-pointer"
          title="Switch pastel canvas intensity"
        >
          <span class="flex items-center gap-2">
            ${icon('Sparkles', 'w-4 h-4 text-indigo-500 nadi-icon-sparkle')}
            <span>${vividAmbient ? 'Vivid Aura' : 'Soft Pastel'}</span>
          </span>
          <span class="w-8 h-4.5 rounded-full p-0.5 transition-all flex items-center ${
            vividAmbient ? 'bg-indigo-600 justify-end' : 'bg-indigo-200 justify-start'
          }">
            <span class="w-3.5 h-3.5 rounded-full bg-white shadow-xs block"></span>
          </span>
        </button>
      </div>
    </div>
  `;

  container.innerHTML = `
    <aside class="hidden lg:block w-[232px] shrink-0 nadi-sidebar sticky top-0 h-[100dvh] z-30">
      ${renderNavContent(false)}
    </aside>
    ${
      mobileOpen
        ? `
      <div class="lg:hidden fixed inset-0 z-50 flex">
        <div data-sidebar-backdrop class="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"></div>
        <aside class="relative w-[256px] max-w-[84vw] h-full nadi-sidebar z-10 overflow-y-auto">
          ${renderNavContent(true)}
        </aside>
      </div>
    `
        : ''
    }
  `;

  container.querySelectorAll('[data-sidebar-logo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.onNavigate('home');
      actions.onCloseMobile();
    });
  });

  container.querySelectorAll('[data-sidebar-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-sidebar-nav');
      if (id === 'about') {
        actions.onOpenAbout();
        actions.onCloseMobile();
      } else {
        actions.onNavigate(id);
        actions.onCloseMobile();
      }
    });
  });

  container.querySelectorAll('[data-sidebar-ambient]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onToggleAmbient());
  });

  container.querySelectorAll('[data-sidebar-close-mobile], [data-sidebar-backdrop]').forEach((el) => {
    el.addEventListener('click', () => actions.onCloseMobile());
  });
}
