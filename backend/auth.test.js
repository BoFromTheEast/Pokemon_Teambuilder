const assert = require('node:assert/strict');
const { test } = require('node:test');
const { hashPassword, verifyPassword, createSession, readSession } = require('./auth');

test('password verification supports salted hashes and existing accounts', async () => {
  const password = 'original password';
  const passwordHash = await hashPassword(password);
  assert.notEqual(passwordHash, await hashPassword(password));
  assert.equal(await verifyPassword({ passwordHash }, password), true);
  assert.equal(await verifyPassword({ passwordHash }, 'wrong password'), false);
  assert.equal(await verifyPassword({ password }, password), true);
  assert.equal(await verifyPassword({ password }, 'wrong password'), false);
});

test('sessions bind to one account and credential version and reject altered tokens', () => {
  const user = { id: 'test-user', passwordVersion: 3 };
  const token = createSession(user);
  const session = readSession(`Bearer ${token}`);
  assert.equal(session.userId, user.id);
  assert.equal(session.passwordVersion, user.passwordVersion);
  assert.equal(readSession(`Bearer ${token}a`), null);
  assert.equal(readSession(`Basic ${token}`), null);
  assert.equal(readSession(), null);
});

test('sessions stop working at expiration', (t) => {
  const issuedAt = new Date('2024-01-01T00:00:00Z').getTime();
  const now = t.mock.method(Date, 'now', () => issuedAt);
  const token = createSession({ id: 'test-user', passwordVersion: 0 });
  const session = readSession(`Bearer ${token}`);

  now.mock.mockImplementation(() => session.expiresAt);
  assert.equal(readSession(`Bearer ${token}`), null);
});
