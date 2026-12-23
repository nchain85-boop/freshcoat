import { $ } from '../ui.js'; import { freeText } from '../store.js';
for (const [q, n] of [['#one', 2], ['#two', 5]]) if ($(q)) $(q).textContent = freeText(n);
