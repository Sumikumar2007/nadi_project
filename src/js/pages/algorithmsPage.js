import { escapeHtml, copyTextToClipboard } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import {
  ALL_ALGORITHMS,
  CATEGORIES_LIST,
  getCategoryCounts
} from '../data/library/index.js';

function getDifficultyColor(diff) {
  switch (diff) {
    case 'Beginner':
      return 'text-emerald-700';
    case 'Intermediate':
      return 'text-amber-700';
    case 'Advanced':
      return 'text-rose-700';
    default:
      return 'text-slate-700';
  }
}

function getCategoryIconName(cat) {
  switch (cat) {
    case 'Arrays':
      return 'Layers';
    case 'Strings':
      return 'FileCode';
    case 'Sorting':
      return 'ArrowRight';
    case 'Linked Lists':
      return 'GitFork';
    case 'Stack and Queue':
      return 'Box';
    case 'Hashing':
      return 'Database';
    case 'Recursion and Backtracking':
      return 'Workflow';
    case 'Trees and Binary Search Trees':
      return 'Network';
    case 'Heaps and Priority Queues':
      return 'Cpu';
    case 'Graphs':
      return 'Network';
    case 'Greedy and Dynamic Programming':
      return 'Sparkles';
    case 'Tries and Bit Manipulation':
      return 'Binary';
    default:
      return 'BookOpen';
  }
}

function getCategoryIconBadge(cat) {
  switch (cat) {
    case 'Arrays':
      return 'bg-emerald-100/90 border-emerald-200/80 text-emerald-600';
    case 'Strings':
      return 'bg-teal-100/90 border-teal-200/80 text-teal-600';
    case 'Sorting':
      return 'bg-sky-100/90 border-sky-200/80 text-sky-600';
    case 'Linked Lists':
      return 'bg-indigo-100/90 border-indigo-200/80 text-indigo-600';
    case 'Stack and Queue':
      return 'bg-violet-100/90 border-violet-200/80 text-violet-600';
    case 'Graphs':
      return 'bg-amber-100/90 border-amber-200/80 text-amber-600';
    default:
      return 'bg-sky-100/90 border-sky-200/80 text-indigo-600';
  }
}

export function mountAlgorithmsPage(
  container,
  { selectedGuideId, onClearSelectedGuide, onSelectAlgorithm, onNavigate }
) {
  let selectedAlgoId = selectedGuideId || null;
  let selectedCategory = 'All';
  let selectedDifficulty = 'All';
  let searchQuery = '';
  let sortBy = 'alpha';
  let activeLanguage = 'python';
  let copiedCode = false;
  let copyTimer = null;

  const categoryCounts = getCategoryCounts();
  const totalCount = ALL_ALGORITHMS.length;

  const getFilteredAlgos = () => {
    const q = searchQuery.toLowerCase().trim();
    return ALL_ALGORITHMS.filter((algo) => {
      const matchesCategory = selectedCategory === 'All' || algo.category === selectedCategory;
      const matchesDiff = selectedDifficulty === 'All' || algo.difficulty === selectedDifficulty;
      const matchesSearch =
        !q ||
        algo.name.toLowerCase().includes(q) ||
        algo.shortDesc.toLowerCase().includes(q) ||
        algo.category.toLowerCase().includes(q) ||
        algo.overview.whatIsIt.toLowerCase().includes(q) ||
        algo.overview.whenToUse.toLowerCase().includes(q);
      return matchesCategory && matchesDiff && matchesSearch;
    }).sort((a, b) => {
      if (sortBy === 'alpha') {
        return a.name.localeCompare(b.name);
      }
      const order = { Beginner: 1, Intermediate: 2, Advanced: 3 };
      return (order[a.difficulty] || 9) - (order[b.difficulty] || 9);
    });
  };

  const renderDetailView = (algo) => {
    const catIconName = getCategoryIconName(algo.category);

    const renderRunnableCodeBox = () => {
      const codeBox = container.querySelector('#algo-detail-code-box');
      if (codeBox) {
        codeBox.innerHTML = `<pre><code>${escapeHtml(
          activeLanguage === 'python' ? algo.code.python : algo.code.java
        )}</code></pre>`;
      }

      const pyBtn = container.querySelector('#algo-detail-lang-python');
      const javaBtn = container.querySelector('#algo-detail-lang-java');
      if (pyBtn) {
        pyBtn.className = `px-3 py-1 text-xs font-semibold rounded-full cursor-pointer transition-all ${
          activeLanguage === 'python'
            ? 'nadi-btn-primary text-white'
            : 'text-slate-600 hover:text-indigo-700 hover:bg-white/80'
        }`;
      }
      if (javaBtn) {
        javaBtn.className = `px-3 py-1 text-xs font-semibold rounded-full cursor-pointer transition-all ${
          activeLanguage === 'java'
            ? 'nadi-btn-primary text-white'
            : 'text-slate-600 hover:text-indigo-700 hover:bg-white/80'
        }`;
      }

      const copyBtn = container.querySelector('#algo-detail-copy-btn');
      if (copyBtn) {
        copyBtn.innerHTML = copiedCode
          ? `${icon('Check', 'w-3.5 h-3.5 text-emerald-600')}<span class="text-emerald-700">Copied</span>`
          : `${icon('Copy', 'w-3.5 h-3.5 text-indigo-600')}<span>Copy</span>`;
      }
    };

    container.innerHTML = `
      <div class="flex-1 w-full text-slate-900 flex flex-col px-4 sm:px-6 lg:px-8 py-5 max-w-[1440px] mx-auto select-none">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-indigo-200/60">
          <div class="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              id="algo-detail-back"
              class="nadi-btn-secondary flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold cursor-pointer"
            >
              ${icon('ArrowLeft', 'w-4 h-4 text-indigo-600 nadi-icon-arrow-left')}
              <span>Back to Library</span>
            </button>
            <div class="flex items-center gap-2 text-sm text-slate-500">
              <span aria-hidden="true">/</span>
              <span class="font-medium text-slate-700">${escapeHtml(algo.category)}</span>
              <span aria-hidden="true">/</span>
              <span class="text-indigo-700 font-semibold">${escapeHtml(algo.name)}</span>
            </div>
          </div>

          <div class="flex items-center gap-2.5">
            <button
              type="button"
              data-algo-show-vis
              class="nadi-btn-primary flex items-center gap-1.5 px-4.5 py-2 rounded-full text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              ${icon('Play', 'w-4 h-4 fill-current')}
              <span>Show in Visualizer</span>
              ${icon('ExternalLink', 'w-3.5 h-3.5 opacity-85 ml-0.5')}
            </button>
          </div>
        </div>

        <div class="pt-6 pb-6">
          <div class="flex items-center gap-2.5 text-sm font-semibold mb-2">
            <span class="${getDifficultyColor(algo.difficulty)}">${escapeHtml(algo.difficulty)}</span>
            <span class="text-slate-300" aria-hidden="true">·</span>
            <span class="inline-flex items-center gap-1.5 text-indigo-700">
              ${icon(catIconName, 'w-4 h-4')}
              ${escapeHtml(algo.category)}
            </span>
          </div>
          <h1 class="text-[30px] md:text-[34px] font-extrabold text-slate-900 tracking-tight mb-2 leading-tight">
            ${escapeHtml(algo.name)}
          </h1>
          <p class="text-[16px] sm:text-[17px] text-slate-700 max-w-4xl leading-relaxed">
            ${escapeHtml(algo.shortDesc)}
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10 items-start">
          <div class="lg:col-span-7 flex flex-col gap-6 min-w-0">
            <div class="nadi-glass rounded-2xl p-6 sm:p-7">
              <h2 class="text-[22px] sm:text-[24px] font-extrabold text-indigo-800 mb-4 flex items-center gap-2.5">
                ${icon('BookOpen', 'w-5 h-5')}
                Concept &amp; Motivation
              </h2>
              <div class="space-y-4 text-[16px] sm:text-[17px] text-slate-700 leading-[1.7]">
                <div>
                  <h3 class="font-bold text-slate-900 mb-1">What is it?</h3>
                  <p>${escapeHtml(algo.overview.whatIsIt)}</p>
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 mb-1">Problem it Solves &amp; Why it's Needed</h3>
                  <p>${escapeHtml(algo.overview.whyNeeded)}</p>
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 mb-1">When to Use</h3>
                  <p>${escapeHtml(algo.overview.whenToUse)}</p>
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 mb-1">Prerequisites</h3>
                  <p class="text-[15px] text-slate-600">${escapeHtml(algo.overview.prerequisites.join(' · '))}</p>
                </div>
              </div>
            </div>

            <div class="nadi-glass rounded-2xl p-6 sm:p-7">
              <h2 class="text-[22px] sm:text-[24px] font-extrabold text-indigo-800 mb-4 flex items-center gap-2.5">
                ${icon('Workflow', 'w-5 h-5')}
                How It Works Step-by-Step
              </h2>
              <ol class="space-y-3.5 list-none pl-0">
                ${algo.howItWorks.steps
                  .map(
                    (step, idx) => `
                  <li class="flex items-start gap-3.5 text-[16px] sm:text-[17px] text-slate-800 leading-[1.65]">
                    <span class="w-7 h-7 rounded-full bg-indigo-600 text-white text-sm font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums shadow-xs">
                      ${idx + 1}
                    </span>
                    <span>${escapeHtml(step)}</span>
                  </li>
                `
                  )
                  .join('')}
              </ol>

              ${
                algo.howItWorks.observations.length > 0
                  ? `
                <div class="mt-6 pt-5 border-t border-indigo-100">
                  <h4 class="text-base font-bold text-emerald-800 mb-2.5 flex items-center gap-2">
                    ${icon('Lightbulb', 'w-4.5 h-4.5')}
                    Key Observations
                  </h4>
                  <ul class="space-y-2 list-disc list-inside text-[15.5px] sm:text-[16px] text-slate-700 leading-relaxed pl-1">
                    ${algo.howItWorks.observations.map((obs) => `<li>${escapeHtml(obs)}</li>`).join('')}
                  </ul>
                </div>
              `
                  : ''
              }

              <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6 pt-5 border-t border-indigo-100">
                <div>
                  <h4 class="text-base font-bold text-amber-800 mb-2 flex items-center gap-1.5">
                    ${icon('AlertTriangle', 'w-4.5 h-4.5')}
                    Common Mistakes
                  </h4>
                  <ul class="space-y-1.5 list-disc list-inside text-[15px] sm:text-[15.5px] text-slate-700 leading-relaxed pl-1">
                    ${algo.howItWorks.commonMistakes.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
                  </ul>
                </div>
                <div>
                  <h4 class="text-base font-bold text-rose-800 mb-2 flex items-center gap-1.5">
                    ${icon('AlertTriangle', 'w-4.5 h-4.5')}
                    Crucial Edge Cases
                  </h4>
                  <ul class="space-y-1.5 list-disc list-inside text-[15px] sm:text-[15.5px] text-slate-700 leading-relaxed pl-1">
                    ${algo.howItWorks.edgeCases.map((ec) => `<li>${escapeHtml(ec)}</li>`).join('')}
                  </ul>
                </div>
              </div>
            </div>

            <div class="nadi-glass rounded-2xl p-6 sm:p-7">
              <h2 class="text-[22px] sm:text-[24px] font-extrabold text-indigo-800 mb-4 flex items-center gap-2.5">
                ${icon('Cpu', 'w-5 h-5')}
                Example Walkthrough &amp; Dry Run
              </h2>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-4 text-sm sm:text-[15px] font-mono">
                <div class="p-3.5 rounded-xl bg-white/90 border border-indigo-200/70">
                  <span class="text-slate-500 block text-xs font-sans font-bold uppercase tracking-wider mb-1">Sample Input</span>
                  <span class="text-emerald-800 font-bold">${escapeHtml(algo.example.input)}</span>
                </div>
                <div class="p-3.5 rounded-xl bg-white/90 border border-indigo-200/70">
                  <span class="text-slate-500 block text-xs font-sans font-bold uppercase tracking-wider mb-1">Expected Output</span>
                  <span class="text-indigo-800 font-bold">${escapeHtml(algo.example.output)}</span>
                </div>
              </div>
              <p class="text-[16px] sm:text-[17px] text-slate-700 leading-[1.65] mb-4">${escapeHtml(algo.example.explanation)}</p>

              ${
                algo.example.dryRunTable && algo.example.dryRunTable.length > 0
                  ? `
                <div class="overflow-x-auto rounded-2xl border border-indigo-200/80 bg-white/90">
                  <table class="w-full text-left text-sm sm:text-[15px]">
                    <thead class="bg-indigo-50/80 text-slate-800 font-bold border-b border-indigo-100">
                      <tr>
                        <th class="py-3 px-3.5 w-14 text-center">Step</th>
                        <th class="py-3 px-3.5">State / Pointer</th>
                        <th class="py-3 px-3.5">Action Taken</th>
                        <th class="py-3 px-3.5">Variables</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-indigo-50 font-mono text-sm text-slate-800 tabular-nums">
                      ${algo.example.dryRunTable
                        .map(
                          (row) => `
                        <tr class="hover:bg-indigo-50/45 transition-colors">
                          <td class="py-3 px-3.5 text-center text-indigo-700 font-bold">${escapeHtml(row.step)}</td>
                          <td class="py-3 px-3.5 text-amber-800 font-semibold">${escapeHtml(row.state)}</td>
                          <td class="py-3 px-3.5 text-slate-800 font-sans font-medium">${escapeHtml(row.action)}</td>
                          <td class="py-3 px-3.5 text-emerald-800 font-semibold">${escapeHtml(row.variables)}</td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              `
                  : ''
              }
            </div>

            <div class="nadi-glass rounded-2xl p-6 sm:p-7">
              <h2 class="text-[22px] sm:text-[24px] font-extrabold text-indigo-800 mb-4 flex items-center gap-2.5">
                ${icon('Clock', 'w-5 h-5')}
                Complexity Analysis
              </h2>

              <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-4 text-center tabular-nums">
                <div class="p-3.5 rounded-xl bg-white/90 border border-indigo-200/70">
                  <span class="text-xs text-slate-500 block font-semibold mb-1">Best Case</span>
                  <span class="text-sm sm:text-[15px] font-mono font-bold text-emerald-700">
                    ${escapeHtml(algo.complexity.bestCase || algo.complexity.time)}
                  </span>
                </div>
                <div class="p-3.5 rounded-xl bg-white/90 border border-indigo-200/70">
                  <span class="text-xs text-slate-500 block font-semibold mb-1">Average Case</span>
                  <span class="text-sm sm:text-[15px] font-mono font-bold text-indigo-700">
                    ${escapeHtml(algo.complexity.averageCase || algo.complexity.time)}
                  </span>
                </div>
                <div class="p-3.5 rounded-xl bg-white/90 border border-indigo-200/70">
                  <span class="text-xs text-slate-500 block font-semibold mb-1">Worst Case</span>
                  <span class="text-sm sm:text-[15px] font-mono font-bold text-rose-700">
                    ${escapeHtml(algo.complexity.worstCase || algo.complexity.time)}
                  </span>
                </div>
                <div class="p-3.5 rounded-xl bg-white/90 border border-indigo-200/70">
                  <span class="text-xs text-slate-500 block font-semibold mb-1">Auxiliary Space</span>
                  <span class="text-sm sm:text-[15px] font-mono font-bold text-amber-700">${escapeHtml(algo.complexity.space)}</span>
                </div>
              </div>
              <p class="text-[16px] sm:text-[17px] text-slate-700 leading-[1.7]">${escapeHtml(algo.complexity.explanation)}</p>
            </div>

            <div class="nadi-glass rounded-2xl p-6 sm:p-7">
              <h2 class="text-[22px] sm:text-[24px] font-extrabold text-indigo-800 mb-4 flex items-center gap-2.5">
                ${icon('GitFork', 'w-5 h-5')}
                Related Concepts &amp; Pathways
              </h2>
              <div class="space-y-3.5 text-[15.5px] sm:text-[16px]">
                <div>
                  <span class="text-slate-500 block text-xs font-bold uppercase tracking-wider mb-1">Similar Algorithms</span>
                  <p class="text-slate-900 font-medium">${escapeHtml(algo.related.similar.join(' · '))}</p>
                </div>
                <div>
                  <span class="text-slate-500 block text-xs font-bold uppercase tracking-wider mb-1">Often Confused With</span>
                  <p class="text-rose-700 font-medium">${escapeHtml(algo.related.confusedWith.join(' · '))}</p>
                </div>
                <div>
                  <span class="text-slate-500 block text-xs font-bold uppercase tracking-wider mb-1">Recommended Next Topic</span>
                  <span class="text-indigo-700 font-bold">${escapeHtml(algo.related.nextTopic)}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="lg:col-span-5 w-full min-w-0 flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
            <div class="nadi-glass rounded-2xl overflow-hidden flex flex-col">
              <div class="bg-white/80 px-4 py-3 border-b border-indigo-100 flex items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2">
                  ${icon('Code2', 'w-4.5 h-4.5 text-indigo-600')}
                  <span class="text-sm sm:text-[15px] font-bold text-slate-900">Runnable Code</span>
                </div>

                <div class="flex items-center gap-2">
                  <div class="flex rounded-full bg-indigo-50/90 p-0.5 border border-indigo-100">
                    <button type="button" id="algo-detail-lang-python">Python 3</button>
                    <button type="button" id="algo-detail-lang-java">Java</button>
                  </div>

                  <button
                    type="button"
                    id="algo-detail-copy-btn"
                    class="nadi-btn-secondary flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                    title="Copy runnable code"
                  ></button>
                </div>
              </div>

              <div id="algo-detail-code-box" class="p-4 bg-white/90 overflow-x-auto lg:max-h-[36vh] lg:overflow-y-auto text-[15px] font-mono text-slate-800 leading-[1.65] select-text"></div>

              <div class="px-4 py-2.5 bg-white/75 border-t border-indigo-100 text-xs text-slate-600 flex items-center justify-between shrink-0">
                <span>
                  Includes complete <code class="text-indigo-700 font-semibold">main</code> entry point
                </span>
                <span class="text-emerald-700 font-semibold">Runnable</span>
              </div>
            </div>

            <div class="nadi-glass rounded-2xl p-4 sm:p-5 flex flex-col">
              <h3 class="text-sm sm:text-[15px] font-bold text-slate-900 mb-2.5 flex items-center gap-2 shrink-0">
                ${icon('Binary', 'w-4.5 h-4.5 text-indigo-600')}
                Algorithm Pseudocode
              </h3>
              <div class="p-3.5 bg-white/90 rounded-xl border border-indigo-100 text-[15px] leading-[1.65] font-mono text-slate-800 overflow-x-auto lg:max-h-[22vh] lg:overflow-y-auto select-text">
                <pre>${escapeHtml(algo.pseudocode.join('\n'))}</pre>
              </div>
            </div>

            <div class="nadi-glass rounded-2xl p-4 flex items-center justify-between gap-3 bg-gradient-to-r from-indigo-50/90 to-violet-50/90">
              <div>
                <h4 class="text-sm font-bold text-slate-900 mb-0.5">Watch it step-by-step</h4>
                <p class="text-xs sm:text-[13px] text-slate-600">Run interactive visualization &amp; manual dry run</p>
              </div>
              <button
                type="button"
                data-algo-show-vis
                class="nadi-btn-primary px-4 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                ${icon('Play', 'w-3.5 h-3.5 fill-current')}
                <span>Show in Visualizer</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    renderRunnableCodeBox();

    container.querySelector('#algo-detail-back')?.addEventListener('click', () => {
      selectedAlgoId = null;
      if (onClearSelectedGuide) onClearSelectedGuide();
      render();
    });

    container.querySelectorAll('[data-algo-show-vis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onSelectAlgorithm(algo.learnVisualizationId || algo.id);
        onNavigate('learn');
      });
    });

    container.querySelector('#algo-detail-lang-python')?.addEventListener('click', () => {
      activeLanguage = 'python';
      renderRunnableCodeBox();
    });

    container.querySelector('#algo-detail-lang-java')?.addEventListener('click', () => {
      activeLanguage = 'java';
      renderRunnableCodeBox();
    });

    container.querySelector('#algo-detail-copy-btn')?.addEventListener('click', async () => {
      const code = activeLanguage === 'python' ? algo.code.python : algo.code.java;
      await copyTextToClipboard(code);
      copiedCode = true;
      renderRunnableCodeBox();
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copiedCode = false;
        renderRunnableCodeBox();
      }, 2000);
    });
  };

  const renderCatalogGridOnly = () => {
    const host = container.querySelector('#algo-lib-cards-host');
    if (!host) return;
    const filteredAlgos = getFilteredAlgos();

    if (filteredAlgos.length === 0) {
      host.innerHTML = `
        <div class="nadi-glass rounded-3xl flex flex-col items-center justify-center py-16 text-center px-4">
          ${icon('Search', 'w-10 h-10 text-indigo-300 mb-3')}
          <h3 class="text-lg font-bold text-slate-900 mb-1">No algorithms found</h3>
          <p class="text-sm sm:text-[15px] text-slate-600 max-w-sm mb-4">
            Try adjusting your search terms, changing difficulty, or selecting a different category.
          </p>
          <button
            type="button"
            id="algo-lib-reset-btn"
            class="nadi-btn-primary px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      `;
      host.querySelector('#algo-lib-reset-btn')?.addEventListener('click', () => {
        searchQuery = '';
        selectedCategory = 'All';
        selectedDifficulty = 'All';
        renderCatalogView();
      });
      return;
    }

    host.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 pb-6">
        ${filteredAlgos
          .map((algo) => {
            const catIconName = getCategoryIconName(algo.category);
            const iconStyle = getCategoryIconBadge(algo.category);
            const diffColor = getDifficultyColor(algo.difficulty);

            return `
              <div
                data-algo-card-id="${escapeHtml(algo.id)}"
                class="nadi-glass-card rounded-2xl p-5 flex flex-col justify-between cursor-pointer group"
              >
                <div>
                  <div class="flex items-start justify-between gap-2 mb-3">
                    <div class="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs ${iconStyle}">
                      ${icon(catIconName, 'w-5 h-5')}
                    </div>
                    ${icon('ArrowRight', 'w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors')}
                  </div>

                  <h3 class="text-[17px] font-bold text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug line-clamp-1">
                    ${escapeHtml(algo.name)}
                  </h3>
                  <div class="flex items-center gap-2 mt-1 text-xs">
                    <span class="font-semibold text-sky-700 truncate">${escapeHtml(algo.category)}</span>
                    <span class="text-slate-300" aria-hidden="true">·</span>
                    <span class="font-semibold ${diffColor}">${escapeHtml(algo.difficulty)}</span>
                  </div>

                  <p class="text-[14.5px] text-slate-600 line-clamp-2 leading-relaxed mt-2">
                    ${escapeHtml(algo.shortDesc)}
                  </p>
                </div>

                <div class="pt-3.5 mt-3.5 border-t border-indigo-100/80 space-y-3">
                  <div class="flex items-center justify-between text-xs font-mono text-slate-600 tabular-nums">
                    <span>Time: <strong class="text-emerald-700">${escapeHtml(algo.complexity.time.split(' ')[0])}</strong></span>
                    <span>Space: <strong class="text-indigo-700">${escapeHtml(algo.complexity.space.split(' ')[0])}</strong></span>
                  </div>

                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      data-algo-vis="${escapeHtml(algo.learnVisualizationId || algo.id)}"
                      class="nadi-btn-nav flex-1 py-2.5 px-3 rounded-full text-[13px] sm:text-sm font-semibold bg-indigo-50/95 hover:bg-gradient-to-r hover:from-indigo-600 hover:to-violet-600 text-indigo-700 hover:text-white border border-indigo-200/90 hover:border-indigo-500 flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                    >
                      ${icon('Play', 'w-3.5 h-3.5 fill-current')}
                      <span>Show in Visualizer</span>
                    </button>
                    <button
                      type="button"
                      data-algo-guide="${escapeHtml(algo.id)}"
                      class="nadi-btn-secondary py-2.5 px-3 rounded-full text-[13px] font-semibold flex items-center justify-center gap-1 cursor-pointer shrink-0"
                      title="Read full algorithm guide"
                    >
                      <span>Guide</span>
                      ${icon('ArrowRight', 'w-3.5 h-3.5 nadi-icon-arrow-right')}
                    </button>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    host.querySelectorAll('[data-algo-card-id]').forEach((card) => {
      card.addEventListener('click', () => {
        selectedAlgoId = card.getAttribute('data-algo-card-id');
        render();
      });
    });

    host.querySelectorAll('[data-algo-vis]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectAlgorithm(btn.getAttribute('data-algo-vis'));
        onNavigate('learn');
      });
    });

    host.querySelectorAll('[data-algo-guide]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedAlgoId = btn.getAttribute('data-algo-guide');
        render();
      });
    });
  };

  const syncCatalogFilterButtons = () => {
    container.querySelectorAll('[data-algo-sort]').forEach((btn) => {
      const s = btn.getAttribute('data-algo-sort');
      btn.className = `px-3.5 py-1.5 rounded-full cursor-pointer transition-all text-xs sm:text-[13px] ${
        sortBy === s ? 'nadi-btn-primary text-white font-semibold' : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70'
      }`;
    });

    container.querySelectorAll('[data-algo-diff]').forEach((btn) => {
      const d = btn.getAttribute('data-algo-diff');
      btn.className = `text-xs sm:text-[13px] px-2.5 py-2 rounded-xl text-center transition-all cursor-pointer border ${
        selectedDifficulty === d
          ? 'bg-indigo-600 text-white border-indigo-500 font-semibold shadow-xs'
          : 'bg-white/90 text-slate-700 border-white hover:text-indigo-700 hover:bg-white'
      }`;
    });

    container.querySelectorAll('[data-algo-mobile-diff]').forEach((btn) => {
      const d = btn.getAttribute('data-algo-mobile-diff');
      btn.className = `px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
        selectedDifficulty === d ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70'
      }`;
    });

    const allCatBtn = container.querySelector('[data-algo-cat="All"]');
    if (allCatBtn) {
      allCatBtn.className = `nadi-btn-nav w-full text-left text-sm px-3 py-2 rounded-xl flex items-center justify-between transition-all cursor-pointer ${
        selectedCategory === 'All'
          ? 'bg-indigo-100/85 text-indigo-800 font-bold border border-white shadow-2xs'
          : 'text-slate-700 hover:text-indigo-700 hover:bg-white/80'
      }`;
    }

    container.querySelectorAll('[data-algo-cat]').forEach((btn) => {
      const cat = btn.getAttribute('data-algo-cat');
      if (cat === 'All') return;
      const isSelected = selectedCategory === cat;
      btn.className = `nadi-btn-nav w-full text-left text-[13.5px] px-3 py-2 rounded-xl flex items-center justify-between transition-all cursor-pointer ${
        isSelected
          ? 'bg-indigo-600 text-white font-semibold shadow-xs'
          : 'text-slate-700 hover:text-indigo-700 hover:bg-white/80'
      }`;
      const countSpan = btn.querySelector('[data-algo-cat-count]');
      if (countSpan) {
        countSpan.className = `text-xs font-mono tabular-nums ml-1 ${
          isSelected ? 'text-indigo-100' : 'text-slate-500'
        }`;
      }
    });

    const mobileCatSelect = container.querySelector('#algo-lib-mobile-cat');
    if (mobileCatSelect) {
      mobileCatSelect.value = selectedCategory;
    }
  };

  const renderCatalogView = () => {
    container.innerHTML = `
      <div class="flex-1 w-full text-slate-900 flex flex-col px-4 sm:px-6 lg:px-7 py-4 max-w-[1440px] mx-auto gap-4 select-none">
        <div class="nadi-glass relative overflow-hidden rounded-2xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <svg
            class="absolute inset-0 w-full h-full pointer-events-none opacity-75"
            viewBox="0 0 900 120"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <path d="M420,120 C560,42 695,95 900,18 L900,120 Z" fill="rgba(199,210,254,0.35)" />
            <path d="M580,120 C705,65 800,98 900,52 L900,120 Z" fill="rgba(221,214,254,0.35)" />
          </svg>
          <div class="flex items-center gap-3.5 relative z-10">
            <div class="w-10 h-10 rounded-full bg-amber-100/90 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0 shadow-2xs">
              ${icon('Lightbulb', 'w-5 h-5')}
            </div>
            <p class="text-[15px] sm:text-[16px] font-medium text-slate-700 leading-relaxed">
              Comprehensive reference guide with code examples, explanations, and runnable code.
            </p>
          </div>

          <button
            type="button"
            id="algo-lib-open-featured"
            class="nadi-btn-primary relative z-10 px-4.5 py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Open Algorithm Guide</span>
            ${icon('ArrowRight', 'w-4 h-4 nadi-icon-arrow-right')}
          </button>
        </div>

        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 class="text-[28px] sm:text-[32px] font-extrabold text-slate-900 tracking-tight leading-tight">
              Select Algorithm to Learn
            </h1>
            <p class="text-[15.5px] sm:text-[16px] text-slate-600 mt-1">
              Explore detailed explanations and implementations of fundamental algorithms.
            </p>
          </div>

          <div class="flex items-center gap-1.5 bg-white/85 backdrop-blur-md p-1 rounded-full border border-white text-xs sm:text-sm shadow-2xs">
            <button type="button" data-algo-sort="alpha">Name (A-Z)</button>
            <button type="button" data-algo-sort="difficulty">Difficulty</button>
          </div>
        </div>

        <div class="flex flex-col md:flex-row gap-4 flex-1 min-w-0">
          <aside class="w-full md:w-[252px] shrink-0 hidden md:flex flex-col gap-3.5 nadi-glass-panel rounded-2xl p-4 self-start sticky top-20 max-h-[calc(100dvh-6rem)]">
            <div class="relative">
              ${icon('Search', 'w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none')}
              <input
                id="algo-lib-desktop-search"
                type="text"
                value="${escapeHtml(searchQuery)}"
                placeholder="Search algorithms..."
                class="w-full bg-white/95 border border-white rounded-full pl-9 pr-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-400 shadow-2xs"
              />
            </div>

            <div class="space-y-2">
              <div class="text-xs font-bold uppercase tracking-wider text-slate-600 px-1">
                Difficulty
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                ${['All', 'Beginner', 'Intermediate', 'Advanced']
                  .map((diff) => `<button type="button" data-algo-diff="${diff}">${diff}</button>`)
                  .join('')}
              </div>
            </div>

            <div class="space-y-1 flex-1 overflow-y-auto px-0.5 py-0.5">
              <div class="text-xs font-bold uppercase tracking-wider text-slate-600 px-1 py-1 flex items-center justify-between">
                <span>Categories (12)</span>
                <span class="text-indigo-700 font-mono tabular-nums">${totalCount}</span>
              </div>

              <button type="button" data-algo-cat="All">
                <div class="flex items-center gap-2 truncate">
                  ${icon('Layers', 'w-4 h-4 shrink-0')}
                  <span class="truncate">All Categories</span>
                </div>
                <span class="text-xs font-mono tabular-nums ml-1 text-indigo-700 font-semibold">
                  ${totalCount}
                </span>
              </button>

              ${CATEGORIES_LIST.map((cat) => {
                const count = categoryCounts[cat] || 0;
                return `
                  <button type="button" data-algo-cat="${escapeHtml(cat)}">
                    <div class="flex items-center gap-2 truncate">
                      ${icon(getCategoryIconName(cat), 'w-4 h-4 shrink-0')}
                      <span class="truncate">${escapeHtml(cat)}</span>
                    </div>
                    <span data-algo-cat-count>${count}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </aside>

          <div class="md:hidden flex flex-col gap-2.5 p-3.5 rounded-2xl nadi-glass">
            <div class="relative">
              ${icon('Search', 'w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none')}
              <input
                id="algo-lib-mobile-search"
                type="text"
                value="${escapeHtml(searchQuery)}"
                placeholder="Search algorithms..."
                class="w-full bg-white/95 border border-indigo-200 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div class="relative flex-1">
                <select
                  id="algo-lib-mobile-cat"
                  class="nadi-select w-full bg-white/95 text-slate-800 border border-indigo-200 rounded-xl px-3.5 py-2.5 text-sm font-medium appearance-none pr-8 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/80"
                >
                  <option value="All">All Categories (${totalCount})</option>
                  ${CATEGORIES_LIST.map(
                    (cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)} (${categoryCounts[cat] || 0})</option>`
                  ).join('')}
                </select>
                ${icon('ChevronDown', 'w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none')}
              </div>
              <div class="flex items-center gap-1 bg-white/85 p-1 rounded-xl border border-indigo-100 justify-center">
                ${['All', 'Beginner', 'Intermediate', 'Advanced']
                  .map(
                    (diff) =>
                      `<button type="button" data-algo-mobile-diff="${diff}">${diff === 'Intermediate' ? 'Med' : diff}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div id="algo-lib-cards-host" class="flex-1 min-w-0"></div>
        </div>
      </div>
    `;

    syncCatalogFilterButtons();
    renderCatalogGridOnly();

    container.querySelector('#algo-lib-open-featured')?.addEventListener('click', () => {
      const filtered = getFilteredAlgos();
      const featuredGuide = filtered[0] || ALL_ALGORITHMS[0];
      if (featuredGuide) {
        selectedAlgoId = featuredGuide.id;
        render();
      }
    });

    container.querySelectorAll('[data-algo-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sortBy = btn.getAttribute('data-algo-sort');
        syncCatalogFilterButtons();
        renderCatalogGridOnly();
      });
    });

    container.querySelectorAll('[data-algo-diff], [data-algo-mobile-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDifficulty =
          btn.getAttribute('data-algo-diff') || btn.getAttribute('data-algo-mobile-diff');
        syncCatalogFilterButtons();
        renderCatalogGridOnly();
      });
    });

    container.querySelectorAll('[data-algo-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.getAttribute('data-algo-cat');
        syncCatalogFilterButtons();
        renderCatalogGridOnly();
      });
    });

    container.querySelector('#algo-lib-mobile-cat')?.addEventListener('change', (e) => {
      selectedCategory = e.target.value;
      syncCatalogFilterButtons();
      renderCatalogGridOnly();
    });

    const desktopSearch = container.querySelector('#algo-lib-desktop-search');
    const mobileSearch = container.querySelector('#algo-lib-mobile-search');

    desktopSearch?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      if (mobileSearch) mobileSearch.value = searchQuery;
      renderCatalogGridOnly();
    });

    mobileSearch?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      if (desktopSearch) desktopSearch.value = searchQuery;
      renderCatalogGridOnly();
    });
  };

  const render = () => {
    const activeAlgorithm = selectedAlgoId
      ? ALL_ALGORITHMS.find((a) => a.id === selectedAlgoId) || null
      : null;
    if (activeAlgorithm) {
      renderDetailView(activeAlgorithm);
    } else {
      renderCatalogView();
    }
  };

  render();

  return {
    update({ selectedGuideId: nextGuideId }) {
      if (nextGuideId && nextGuideId !== selectedAlgoId) {
        selectedAlgoId = nextGuideId;
        render();
      }
    },
    destroy() {
      if (copyTimer) clearTimeout(copyTimer);
    }
  };
}
