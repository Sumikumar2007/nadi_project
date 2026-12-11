import { icon } from '../utils/icons.js';

const FEATURED_PAGES = [
  [
    {
      id: 'array-binary-search',
      name: 'Binary Search',
      desc: 'Search in a sorted array',
      targetPage: 'learn',
      iconName: 'Search',
      iconBg: 'bg-sky-100/90 border-sky-200/80 text-sky-600'
    },
    {
      id: 'lib-merge-sort',
      name: 'Merge Sort',
      desc: 'Divide and conquer sorting',
      targetPage: 'algorithms',
      guideId: 'lib-merge-sort',
      iconName: 'GitFork',
      iconBg: 'bg-emerald-100/90 border-emerald-200/80 text-emerald-600'
    },
    {
      id: 'tree-inorder',
      name: 'Binary Tree Traversal',
      desc: 'Inorder, Preorder, Postorder',
      targetPage: 'learn',
      iconName: 'Workflow',
      iconBg: 'bg-violet-100/90 border-violet-200/80 text-violet-600'
    },
    {
      id: 'graph-bfs',
      name: 'Breadth First Search',
      desc: 'Graph traversal',
      targetPage: 'learn',
      iconName: 'Network',
      iconBg: 'bg-amber-100/90 border-amber-200/80 text-amber-600'
    }
  ],
  [
    {
      id: 'array-bubble-sort',
      name: 'Bubble Sort',
      desc: 'Adjacent swap comparison sort',
      targetPage: 'learn',
      iconName: 'Repeat',
      iconBg: 'bg-indigo-100/90 border-indigo-200/80 text-indigo-600'
    },
    {
      id: 'stack-push-pop',
      name: 'Stack Operations',
      desc: 'LIFO push, pop & peek flow',
      targetPage: 'learn',
      iconName: 'Layers',
      iconBg: 'bg-violet-100/90 border-violet-200/80 text-violet-600'
    },
    {
      id: 'heap-insert-max',
      name: 'Max-Heap Insertion',
      desc: 'Sift-up priority queue tree',
      targetPage: 'learn',
      iconName: 'ArrowUpCircle',
      iconBg: 'bg-emerald-100/90 border-emerald-200/80 text-emerald-600'
    },
    {
      id: 'graph-dijkstra',
      name: "Dijkstra's Shortest Path",
      desc: 'Weighted shortest path search',
      targetPage: 'learn',
      iconName: 'Network',
      iconBg: 'bg-sky-100/90 border-sky-200/80 text-sky-600'
    }
  ]
];

export function mountLandingPage(container, { onNavigate, onSelectAlgorithm, onSelectGuide }) {
  let featuredPageIdx = 0;

  const handleOpenFeatured = (item) => {
    if (item.targetPage === 'algorithms' && item.guideId) {
      onSelectGuide(item.guideId);
      onNavigate('algorithms');
      return;
    }
    onSelectAlgorithm(item.id);
    onNavigate('learn');
  };

  const renderFeaturedCards = () => {
    const gridHost = container.querySelector('#landing-featured-grid');
    if (!gridHost) return;
    const currentFeatured = FEATURED_PAGES[featuredPageIdx] || FEATURED_PAGES[0];

    gridHost.innerHTML = currentFeatured
      .map(
        (item, idx) => `
      <button
        type="button"
        data-featured-idx="${idx}"
        class="nadi-glass-card rounded-2xl px-4 py-4 text-left flex items-center justify-between gap-3 cursor-pointer group"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${item.iconBg}">
            ${icon(item.iconName, 'w-5 h-5')}
          </div>
          <div class="min-w-0">
            <h3 class="text-[16px] font-bold text-slate-900 group-hover:text-indigo-700 transition-colors truncate">
              ${item.name}
            </h3>
            <p class="text-sm text-slate-600 truncate mt-0.5">${item.desc}</p>
          </div>
        </div>
        ${icon('ArrowRight', 'w-4.5 h-4.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0')}
      </button>
    `
      )
      .join('');

    gridHost.querySelectorAll('[data-featured-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-featured-idx'));
        const item = currentFeatured[idx];
        if (item) handleOpenFeatured(item);
      });
    });
  };

  container.innerHTML = `
    <div class="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-7 flex flex-col justify-between gap-6 select-none relative">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center my-auto relative z-10 w-full">
        <div class="lg:col-span-6 space-y-5">
          <div class="inline-flex items-center gap-2 bg-white/85 backdrop-blur-md border border-white/95 rounded-full px-4 py-1.5 text-sm font-semibold text-slate-700 shadow-[0_6px_18px_-6px_rgba(99,102,241,0.18)]">
            ${icon('Sparkles', 'w-4 h-4 text-amber-500 fill-amber-400')}
            <span>Level Up Your Coding Skills</span>
          </div>

          <h1 class="text-4xl sm:text-5xl xl:text-[3.35rem] font-extrabold tracking-tight text-slate-900 leading-[1.1] [text-wrap:balance]">
            Understand the Logic.
            <br />
            <span class="text-gradient-visualize">Visualize</span> the Code.
          </h1>

          <p class="text-slate-700 text-[16px] sm:text-[17px] leading-relaxed max-w-[520px] font-normal">
            Learn algorithms through interactive animations, or write your own code and watch it step by step.
          </p>

          <div class="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              id="landing-start-learning"
              class="nadi-btn-primary font-semibold text-sm sm:text-[15px] px-6 py-3 rounded-full flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              ${icon('Play', 'w-4 h-4 fill-current')}
              <span>Start Learning</span>
              ${icon('ArrowRight', 'w-4 h-4 nadi-icon-arrow-right')}
            </button>

            <button
              type="button"
              id="landing-open-practice"
              class="nadi-btn-secondary font-semibold text-sm sm:text-[15px] px-5 py-3 rounded-full flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              ${icon('Code2', 'w-4.5 h-4.5 text-indigo-600')}
              <span>Practice Playground</span>
              <span class="font-mono text-indigo-600 text-sm">&lt;/&gt;</span>
            </button>
          </div>
        </div>

        <div class="lg:col-span-6 flex items-center justify-center relative">
          <div class="nadi-hero-enter relative w-full max-w-[600px] flex items-center justify-center py-4">
            <div
              class="absolute -inset-x-8 -inset-y-6 rounded-[46%_54%_62%_38%/48%_42%_58%_52%] bg-gradient-to-tr from-sky-300/35 via-indigo-200/35 to-violet-300/40 blur-3xl pointer-events-none"
              aria-hidden="true"
            ></div>

            <svg
              class="absolute -inset-x-10 -inset-y-8 w-[calc(100%+5rem)] h-[calc(100%+4rem)] pointer-events-none z-0"
              viewBox="0 0 680 440"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="heroWaveBack" x1="40" y1="60" x2="640" y2="390" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#e0e7ff" stop-opacity="0.18" />
                  <stop offset="45%" stop-color="#c7d2fe" stop-opacity="0.46" />
                  <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.34" />
                </linearGradient>
                <linearGradient id="heroWaveAccent" x1="90" y1="240" x2="620" y2="390" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ddd6fe" stop-opacity="0.22" />
                  <stop offset="50%" stop-color="#a5b4fc" stop-opacity="0.34" />
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.5" />
                </linearGradient>
                <clipPath id="heroOrganicBlobMask" clipPathUnits="objectBoundingBox">
                  <path d="M 0.03,0.44 C 0.02,0.22 0.16,0.06 0.36,0.04 C 0.56,0.02 0.72,0.01 0.86,0.07 C 0.97,0.12 0.99,0.30 0.99,0.50 C 0.99,0.72 0.96,0.88 0.82,0.94 C 0.65,0.99 0.36,0.99 0.18,0.94 C 0.05,0.90 0.03,0.68 0.03,0.44 Z" />
                </clipPath>
              </defs>

              <path
                d="M42,275 C65,142 182,58 345,48 C485,39 585,84 635,195 C676,285 628,382 485,405 C330,428 165,402 82,348 C42,322 36,308 42,275 Z"
                fill="url(#heroWaveBack)"
              />
              <path
                d="M18,325 C148,255 288,362 436,332 C548,308 618,248 668,288 C652,374 532,426 355,420 C205,415 88,382 18,325 Z"
                fill="url(#heroWaveAccent)"
              />
              <path
                d="M72,146 C195,52 385,78 525,36 C585,18 632,42 652,88"
                stroke="rgba(255,255,255,0.7)"
                stroke-width="1.6"
                stroke-linecap="round"
                fill="none"
              />
              <path
                d="M28,332 C160,398 355,412 528,378 C595,365 640,335 664,302"
                stroke="rgba(255,255,255,0.65)"
                stroke-width="1.4"
                stroke-linecap="round"
                fill="none"
              />
            </svg>

            <div class="relative z-10 w-full" style="clip-path: url(#heroOrganicBlobMask);">
              <img
                src="/assets/nadi_hero_laptop.png"
                alt="Modern laptop displaying glowing code icon beside green indoor plants on an illuminated 3D circular platform"
                class="w-full h-auto object-contain select-none drop-shadow-[0_20px_38px_rgba(79,70,229,0.16)]"
                style="-webkit-mask-image: radial-gradient(ellipse 96% 94% at 51% 52%, #000000 76%, transparent 100%); mask-image: radial-gradient(ellipse 96% 94% at 51% 52%, #000000 76%, transparent 100%);"
              />
            </div>

            <svg
              class="absolute -bottom-5 left-0 right-0 w-full h-24 pointer-events-none z-20 opacity-85"
              viewBox="0 0 600 96"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="heroForegroundWave" x1="0" y1="20" x2="600" y2="96" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#eef2ff" stop-opacity="0" />
                  <stop offset="35%" stop-color="#e0e7ff" stop-opacity="0.45" />
                  <stop offset="70%" stop-color="#dbeafe" stop-opacity="0.4" />
                  <stop offset="100%" stop-color="#eef2ff" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,48 C130,84 265,24 415,58 C500,76 560,54 600,36 L600,96 L0,96 Z"
                fill="url(#heroForegroundWave)"
              />
            </svg>
          </div>
        </div>
      </div>

      <section class="relative z-10 w-full pt-2">
        <div class="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 class="text-[22px] sm:text-[24px] font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              ${icon('Star', 'w-5 h-5 text-amber-400 fill-amber-400 shrink-0')}
              <span>Featured Algorithms</span>
            </h2>
            <p class="text-sm sm:text-[15px] text-slate-600 mt-0.5">
              Explore fundamental DSA algorithms with interactive visualizations.
            </p>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="landing-featured-prev"
              aria-label="Previous featured algorithms"
              class="w-9 h-9 rounded-full bg-white/85 hover:bg-white border border-white/95 hover:border-indigo-200/80 text-slate-600 hover:text-indigo-700 shadow-xs flex items-center justify-center transition-all cursor-pointer"
            >
              ${icon('ChevronLeft', 'w-4.5 h-4.5 nadi-icon-arrow-left')}
            </button>
            <button
              type="button"
              id="landing-featured-next"
              aria-label="Next featured algorithms"
              class="w-9 h-9 rounded-full bg-white/85 hover:bg-white border border-white/95 hover:border-indigo-200/80 text-slate-600 hover:text-indigo-700 shadow-xs flex items-center justify-center transition-all cursor-pointer"
            >
              ${icon('ChevronRight', 'w-4.5 h-4.5 nadi-icon-arrow-right')}
            </button>
          </div>
        </div>

        <div id="landing-featured-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"></div>
      </section>
    </div>
  `;

  container.querySelector('#landing-start-learning')?.addEventListener('click', () => onNavigate('learn'));
  container.querySelector('#landing-open-practice')?.addEventListener('click', () => onNavigate('practice'));

  container.querySelector('#landing-featured-prev')?.addEventListener('click', () => {
    featuredPageIdx = (featuredPageIdx - 1 + FEATURED_PAGES.length) % FEATURED_PAGES.length;
    renderFeaturedCards();
  });

  container.querySelector('#landing-featured-next')?.addEventListener('click', () => {
    featuredPageIdx = (featuredPageIdx + 1) % FEATURED_PAGES.length;
    renderFeaturedCards();
  });

  renderFeaturedCards();

  return {
    destroy() {}
  };
}
