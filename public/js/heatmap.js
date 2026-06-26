import { fingerFor } from './fingerMap.js';

const ROWS = [
  ['q','w','e','r','t','y','u','i','o','p'],
  ['a','s','d','f','g','h','j','k','l'],
  ['z','x','c','v','b','n','m'],
];

// Renders an on-screen keyboard colored by error rate per key.
// keyMap: { char: { error_rate, presses, avg_ms } }
export function renderHeatmap(container, keyMap) {
  container.innerHTML = '';
  for (const row of ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    for (const ch of row) {
      const stat = keyMap[ch];
      const keyEl = document.createElement('div');
      keyEl.className = 'kb-key';
      keyEl.dataset.finger = fingerFor(ch);

      const rate = stat ? Number(stat.error_rate) || 0 : 0;
      const intensity = stat ? Math.min(rate / 20, 1) : 0; // cap at 20% error
      if (stat) {
        keyEl.style.background = heatColor(intensity);
        keyEl.title =
          `${ch.toUpperCase()} · ${stat.presses} presses · ` +
          `${rate}% errors · ${stat.avg_ms}ms`;
      } else {
        keyEl.style.background = 'var(--key-empty)';
        keyEl.title = `${ch.toUpperCase()} · no data`;
      }
      keyEl.textContent = ch.toUpperCase();
      rowEl.appendChild(keyEl);
    }
    container.appendChild(rowEl);
  }
}

// green (good) -> red (bad)
function heatColor(t) {
  const hue = (1 - t) * 120; // 120=green, 0=red
  return `hsl(${hue}, 65%, 45%)`;
}
