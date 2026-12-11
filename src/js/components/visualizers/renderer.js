import { renderArrayVisualizer } from './arrayVisualizer.js';
import { renderStringVisualizer } from './stringVisualizer.js';
import { renderLinkedListVisualizer } from './linkedListVisualizer.js';
import { renderStackVisualizer } from './stackVisualizer.js';
import { renderQueueVisualizer } from './queueVisualizer.js';
import { renderHashTableVisualizer } from './hashTableVisualizer.js';
import { renderTreeVisualizer } from './treeVisualizer.js';
import { renderHeapVisualizer } from './heapVisualizer.js';
import { renderGraphVisualizer } from './graphVisualizer.js';
import { renderTrieVisualizer } from './trieVisualizer.js';

export function renderDSVisualizer(container, visualState) {
  if (!container) return;
  if (!visualState) {
    container.innerHTML = `
      <div class="w-full h-full flex items-center justify-center text-slate-500 font-mono text-xs">
        Select an algorithm to start visualization
      </div>
    `;
    return;
  }

  switch (visualState.type) {
    case 'array':
      renderArrayVisualizer(container, visualState);
      break;
    case 'string':
      renderStringVisualizer(container, visualState);
      break;
    case 'linked-list':
      renderLinkedListVisualizer(container, visualState);
      break;
    case 'stack':
      renderStackVisualizer(container, visualState);
      break;
    case 'queue':
      renderQueueVisualizer(container, visualState);
      break;
    case 'hash-table':
      renderHashTableVisualizer(container, visualState);
      break;
    case 'tree':
      renderTreeVisualizer(container, visualState);
      break;
    case 'heap':
      renderHeapVisualizer(container, visualState);
      break;
    case 'graph':
      renderGraphVisualizer(container, visualState);
      break;
    case 'trie':
      renderTrieVisualizer(container, visualState);
      break;
    default:
      container.innerHTML = `
        <div class="w-full h-full flex items-center justify-center text-slate-500 font-mono text-xs">
          Select an algorithm to start visualization
        </div>
      `;
      break;
  }
}
