const { createHmac, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const deriveKey = promisify(scrypt);
const keyLength = 64;
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const sessionSecret = process.env.AUTH_SECRET || randomBytes(32);

function safeEqual(left, right) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, keyLength);
  return `${salt}:${key.toString('hex')}`;
}

async function verifyPassword(user, password) {
  if (user.passwordHash) {
    const [salt, storedKey] = user.passwordHash.split(':');
    if (!salt || !storedKey) return false;
    const key = await deriveKey(password, salt, keyLength);
    return safeEqual(key.toString('hex'), storedKey);
  }

  return typeof user.password === 'string' && safeEqual(password, user.password);
}

function signSession(payload) {
  return createHmac('sha256', sessionSecret).update(payload).digest('base64url');
}

function createSession(user) {
  const payload = Buffer.from(JSON.stringify({
    userId: user.id,
    passwordVersion: user.passwordVersion,
    expiresAt: Date.now() + sessionLifetime,
  })).toString('base64url');
  return `${payload}.${signSession(payload)}`;
}

function readSession(authorization) {
  const token = /^Bearer ([\w-]+)\.([\w-]+)$/i.exec(authorization || '');
  if (!token) return null;

  const [, payload, signature] = token;
  if (!safeEqual(signSession(payload), signature)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return session.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}

module.exports = { hashPassword, verifyPassword, createSession, readSession };
