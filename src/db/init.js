import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function init() {
  const schema = fs.readFileSync(
    path.join(__dirname, '..', '..', 'db', 'schema.sql'),
    'utf-8'
  );
  try {
    await pool.query(schema);
    console.log('✓ Database schema applied successfully.');
  } catch (err) {
    console.error('✗ Failed to apply schema:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

init();
