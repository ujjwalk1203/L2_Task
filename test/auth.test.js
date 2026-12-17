import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findLocalUser,
  registerLocalUser,
  requestUserPasswordReset,
  resetUserPassword,
} from '../src/lib/local-auth.js';

test('Registers a non-admin user, allows login, and supports user password reset', async () => {
  const unique = `user_${Date.now()}`;
  const created = await registerLocalUser({
    fullName: 'Test User',
    username: unique,
    email: `${unique}@example.com`,
    password: 'User@1234',
    organizationName: 'Test Org',
  });

  assert.equal(created.role, 'operator_user');
  assert.equal(created.email, `${unique}@example.com`);

  const loggedIn = await findLocalUser(unique, 'User@1234');
  assert.ok(loggedIn);
  assert.equal(loggedIn.id, created.id);

  await assert.rejects(
    () =>
      registerLocalUser({
        fullName: 'Duplicate User',
        username: unique,
        email: `other_${unique}@example.com`,
        password: 'User@1234',
      }),
    /already taken/
  );

  const resetReq = await requestUserPasswordReset(unique);
  assert.equal(resetReq.resetCode.length, 6);

  await resetUserPassword({
    identifier: unique,
    code: resetReq.resetCode,
    newPassword: 'NewUser@5678',
  });

  const oldPassLogin = await findLocalUser(unique, 'User@1234');
  assert.equal(oldPassLogin, null);

  const newPassLogin = await findLocalUser(unique, 'NewUser@5678');
  assert.ok(newPassLogin);
});

test('Blocks forgot-password reset for admin accounts', async () => {
  await assert.rejects(
    () => requestUserPasswordReset('admin'),
    /Administrator password reset is restricted/
  );
});
