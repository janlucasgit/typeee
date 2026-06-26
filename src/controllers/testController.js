import pool, { query } from '../db/pool.js';

/**
 * Save a completed test plus its per-key breakdown.
 * Body shape:
 * {
 *   wpm, rawWpm, accuracy, durationMs, charCount, errorCount, mode,
 *   keyStats: [{ key, finger, presses, errors, avgMs }, ...]
 * }
 */
export async function submitTest(req, res) {
  const {
    wpm, rawWpm, accuracy, durationMs,
    charCount, errorCount, mode = 'time', keyStats = [],
  } = req.body;

  if ([wpm, rawWpm, accuracy, durationMs, charCount, errorCount].some(v => v == null)) {
    return res.status(400).json({ error: 'Missing test metrics' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const testRes = await client.query(
      `INSERT INTO tests
        (user_id, wpm, raw_wpm, accuracy, duration_ms, char_count, error_count, mode)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, created_at`,
      [req.user?.id ?? null, wpm, rawWpm, accuracy, durationMs, charCount, errorCount, mode]
    );
    const testId = testRes.rows[0].id;

    for (const k of keyStats) {
      if (!k.key) continue;
      await client.query(
        `INSERT INTO key_stats (test_id, key_char, finger, presses, errors, avg_ms)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [testId, k.key, k.finger || 'unknown', k.presses || 0, k.errors || 0, k.avgMs || 0]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ testId, createdAt: testRes.rows[0].created_at });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Could not save test' });
  } finally {
    client.release();
  }
}

// Recent tests for the logged-in user (history chart)
export async function getHistory(req, res) {
  try {
    const result = await query(
      `SELECT id, wpm, raw_wpm, accuracy, duration_ms, char_count, error_count, mode, created_at
       FROM tests WHERE user_id = $1
       ORDER BY created_at DESC LIMIT 50`,
      [req.user.id]
    );
    res.json({ tests: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load history' });
  }
}

// Aggregated finger analysis across all of the user's tests
export async function getFingerAnalysis(req, res) {
  try {
    const byFinger = await query(
      `SELECT finger,
              SUM(presses)::int           AS total_presses,
              SUM(errors)::int            AS total_errors,
              ROUND(AVG(avg_ms), 1)       AS avg_ms,
              ROUND(100.0 * SUM(errors) / NULLIF(SUM(presses),0), 2) AS error_rate
       FROM key_stats ks
       JOIN tests t ON t.id = ks.test_id
       WHERE t.user_id = $1
       GROUP BY finger
       ORDER BY error_rate DESC NULLS LAST`,
      [req.user.id]
    );

    const byKey = await query(
      `SELECT key_char, finger,
              SUM(presses)::int     AS presses,
              SUM(errors)::int      AS errors,
              ROUND(AVG(avg_ms),1)  AS avg_ms,
              ROUND(100.0 * SUM(errors) / NULLIF(SUM(presses),0), 2) AS error_rate
       FROM key_stats ks
       JOIN tests t ON t.id = ks.test_id
       WHERE t.user_id = $1
       GROUP BY key_char, finger
       HAVING SUM(presses) >= 3
       ORDER BY error_rate DESC NULLS LAST, avg_ms DESC`,
      [req.user.id]
    );

    const summary = await query(
      `SELECT COUNT(*)::int AS test_count,
              ROUND(AVG(wpm),1)      AS avg_wpm,
              ROUND(MAX(wpm),1)      AS best_wpm,
              ROUND(AVG(accuracy),1) AS avg_accuracy
       FROM tests WHERE user_id = $1`,
      [req.user.id]
    );

    res.json({
      summary: summary.rows[0],
      byFinger: byFinger.rows,
      byKey: byKey.rows,
      tips: buildTips(byFinger.rows, byKey.rows),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not compute analysis' });
  }
}

// Simple rule-based improvement tips
function buildTips(fingers, keys) {
  const tips = [];
  const worstFinger = fingers
    .filter(f => f.total_presses > 10)
    .sort((a, b) => (b.error_rate || 0) - (a.error_rate || 0))[0];
  if (worstFinger && worstFinger.error_rate > 4) {
    tips.push(
      `Your ${worstFinger.finger.replace('-', ' ')} finger has the highest error rate ` +
      `(${worstFinger.error_rate}%). Slow down on those keys and focus on accuracy first.`
    );
  }
  const slowest = [...fingers].sort((a, b) => (b.avg_ms || 0) - (a.avg_ms || 0))[0];
  if (slowest && slowest.avg_ms > 0) {
    tips.push(
      `Your ${slowest.finger.replace('-', ' ')} finger is slowest ` +
      `(avg ${slowest.avg_ms}ms between presses). Drill those keys to build speed.`
    );
  }
  const worstKeys = keys.filter(k => k.error_rate > 8).slice(0, 5).map(k => k.key_char);
  if (worstKeys.length) {
    tips.push(`Trouble keys: ${worstKeys.join(', ')}. Practice short bursts hitting these.`);
  }
  if (!tips.length) {
    tips.push('Solid and consistent! Try increasing your target WPM or a harder mode.');
  }
  return tips;
}
