import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ADMIN_EMAIL, isAdminAccount } from './admin';

test('recognizes default admin email regardless of case or whitespace', () => {
  assert.equal(isAdminAccount(DEFAULT_ADMIN_EMAIL), true);
  assert.equal(isAdminAccount('Mdsabuj13201@gmail.com'), true);
  assert.equal(isAdminAccount('  MDSABUJ13201@GMAIL.COM  '), true);
});

test('recognizes designated admin email updated via admin settings', () => {
  assert.equal(isAdminAccount('boss@gmail.com', 'boss@gmail.com'), true);
  assert.equal(isAdminAccount('  Boss@Gmail.com ', 'boss@gmail.com'), true);
  assert.equal(isAdminAccount('user@gmail.com', 'boss@gmail.com'), false);
});

test('rejects empty or non-admin accounts', () => {
  assert.equal(isAdminAccount(null), false);
  assert.equal(isAdminAccount(undefined), false);
  assert.equal(isAdminAccount(''), false);
  assert.equal(isAdminAccount('someone@gmail.com'), false);
});
