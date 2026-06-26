import bcrypt from 'bcryptjs';
import { Resend } from 'resend';
import { query } from '../db/pool.js';
import { signToken } from '../middleware/auth.js';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM || 'onboarding@resend.dev';

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function sendVerificationEmail(email, code) {
  await resend.emails.send({
    from: FROM,
    to: email,
    subject: 'typeee — verify your email',
    html: `
      <div style="font-family:sans-serif;max-width:400px;margin:0 auto">
        <h2 style="color:#7aa2f7">typeee</h2>
        <p>Your verification code:</p>
        <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#1a1b26;background:#e8ecf8;padding:16px;border-radius:8px;text-align:center">${code}</div>
        <p style="color:#888;font-size:13px">Valid for 10 minutes. If you didn't register, ignore this email.</p>
      </div>`,
  });
}

export async function register(req, res) {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const code = generateCode();
    const expires = new Date(Date.now() + 10 * 60 * 1000);

    const result = await query(
      `INSERT INTO users (username, email, password_hash, verify_code, verify_code_expires)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, username`,
      [username, email.toLowerCase(), hash, code, expires]
    );
    const user = result.rows[0];
    const token = signToken({ id: user.id, username: user.username });
    res.cookie('token', token, COOKIE_OPTS);

    try {
      await sendVerificationEmail(email.toLowerCase(), code);
    } catch (emailErr) {
      console.error('Email send failed:', emailErr.message);
    }

    res.status(201).json({ id: user.id, username: user.username, needsVerification: true });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Username or email already taken' });
    }
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
}

export async function login(req, res) {
  const { emailOrUsername, password } = req.body;
  if (!emailOrUsername || !password) {
    return res.status(400).json({ error: 'Credentials required' });
  }
  try {
    const result = await query(
      `SELECT id, username, password_hash, verified FROM users
       WHERE email = $1 OR username = $1`,
      [emailOrUsername.toLowerCase()]
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = signToken({ id: user.id, username: user.username });
    res.cookie('token', token, COOKIE_OPTS);
    res.json({ id: user.id, username: user.username, verified: user.verified });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
}

export async function verifyEmail(req, res) {
  if (!req.user) return res.status(401).json({ error: 'Not logged in' });
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'Code required' });

  try {
    const result = await query(
      `SELECT verify_code, verify_code_expires FROM users WHERE id=$1`,
      [req.user.id]
    );
    const user = result.rows[0];
    if (!user?.verify_code) return res.status(400).json({ error: 'No verification pending' });
    if (new Date() > new Date(user.verify_code_expires)) {
      return res.status(400).json({ error: 'Code expired — request a new one' });
    }
    if (user.verify_code !== code.trim()) {
      return res.status(400).json({ error: 'Wrong code' });
    }
    await query(
      `UPDATE users SET verified=true, verify_code=NULL, verify_code_expires=NULL WHERE id=$1`,
      [req.user.id]
    );
    res.json({ verified: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Verification failed' });
  }
}

export async function resendCode(req, res) {
  if (!req.user) return res.status(401).json({ error: 'Not logged in' });
  try {
    const result = await query(
      `SELECT email, verified FROM users WHERE id=$1`,
      [req.user.id]
    );
    const user = result.rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.verified) return res.status(400).json({ error: 'Already verified' });

    const code = generateCode();
    const expires = new Date(Date.now() + 10 * 60 * 1000);
    await query(
      `UPDATE users SET verify_code=$1, verify_code_expires=$2 WHERE id=$3`,
      [code, expires, req.user.id]
    );
    await sendVerificationEmail(user.email, code);
    res.json({ sent: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not send email' });
  }
}

export function logout(req, res) {
  res.clearCookie('token');
  res.json({ ok: true });
}

export async function me(req, res) {
  if (!req.user) return res.json({ user: null });
  try {
    const result = await query(`SELECT verified FROM users WHERE id=$1`, [req.user.id]);
    const verified = result.rows[0]?.verified ?? false;
    res.json({ user: { ...req.user, verified } });
  } catch {
    res.json({ user: req.user });
  }
}
