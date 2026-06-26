import { fingerFor } from './fingerMap.js';

// Tracks a single typing test session.
export class TypingTest {
  constructor(text) {
    this.text = text;
    this.reset(text);
  }

  reset(text = this.text) {
    this.text = text;
    this.typed = '';
    this.startTime = null;
    this.endTime = null;
    this.lastKeyTime = null;
    this.errorCount = 0;        // total mistypes (including corrected)
    this.correctCount = 0;
    // per-key accumulators keyed by the expected character
    this.keyData = {};          // { char: { presses, errors, totalMs, finger } }
    this.finished = false;
  }

  _ensureKey(ch) {
    if (!this.keyData[ch]) {
      this.keyData[ch] = { presses: 0, errors: 0, totalMs: 0, finger: fingerFor(ch) };
    }
    return this.keyData[ch];
  }

  // Called for each character input. Returns true if test is complete.
  input(char) {
    if (this.finished) return true;
    const now = performance.now();
    if (this.startTime === null) {
      this.startTime = now;
      this.lastKeyTime = now;
    }
    const expected = this.text[this.typed.length];
    const k = this._ensureKey(expected ?? char);
    const interval = now - this.lastKeyTime;
    this.lastKeyTime = now;

    k.presses++;
    k.totalMs += interval;

    if (char === expected) {
      this.correctCount++;
    } else {
      this.errorCount++;
      k.errors++;
    }
    this.typed += char;

    if (this.typed.length >= this.text.length) {
      this.endTime = now;
      this.finished = true;
    }
    return this.finished;
  }

  // Handle backspace — lets users correct, but errors already counted stay counted.
  backspace() {
    if (this.typed.length > 0) {
      this.typed = this.typed.slice(0, -1);
    }
  }

  elapsedMs() {
    if (this.startTime === null) return 0;
    return (this.endTime ?? performance.now()) - this.startTime;
  }

  // WPM = (chars / 5) / minutes. "raw" counts everything typed,
  // net WPM penalizes errors.
  metrics() {
    const minutes = this.elapsedMs() / 60000 || 1 / 60000;
    const totalChars = this.typed.length;
    const grossWpm = (totalChars / 5) / minutes;
    const netWpm = Math.max(0, ((totalChars - this.errorCount) / 5) / minutes);
    const accuracy = totalChars > 0
      ? Math.max(0, (1 - this.errorCount / totalChars) * 100)
      : 100;
    return {
      wpm: round(netWpm),
      rawWpm: round(grossWpm),
      accuracy: round(accuracy),
      durationMs: Math.round(this.elapsedMs()),
      charCount: totalChars,
      errorCount: this.errorCount,
    };
  }

  // Per-key stats array ready to POST to the backend.
  keyStats() {
    return Object.entries(this.keyData).map(([key, d]) => ({
      key,
      finger: d.finger,
      presses: d.presses,
      errors: d.errors,
      avgMs: d.presses ? round(d.totalMs / d.presses) : 0,
    }));
  }
}

function round(n) {
  return Math.round(n * 100) / 100;
}
