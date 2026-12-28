import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmail,
  mapAuthErrorMessage,
  validateLoginInput,
  validateRegisterInput,
} from './authValidation';

test('isValidEmail accepts standard emails and rejects invalid formats', () => {
  assert.equal(isValidEmail('user@example.com'), true);
  assert.equal(isValidEmail('alosh.bd+1@gmail.com'), true);
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('a@b'), false);
});

test('validateLoginInput checks email and non-empty password', () => {
  assert.ok(validateLoginInput('', 'secret123'));
  assert.ok(validateLoginInput('bad-email', 'secret123'));
  assert.ok(validateLoginInput('user@example.com', ''));
  assert.equal(validateLoginInput('user@example.com', 'secret123'), null);
});

test('validateRegisterInput enforces min length and matching confirmation', () => {
  assert.ok(validateRegisterInput('bad', 'secret123', 'secret123'));
  assert.ok(validateRegisterInput('user@example.com', '12345', '12345'));
  assert.ok(validateRegisterInput('user@example.com', 'secret123', 'other123'));
  assert.equal(validateRegisterInput('user@example.com', 'secret123', 'secret123'), null);
});

test('mapAuthErrorMessage maps Firebase auth error codes to clear guidance', () => {
  assert.match(
    mapAuthErrorMessage({ code: 'auth/operation-not-allowed' }),
    /Firebase Console/i
  );
  assert.match(
    mapAuthErrorMessage({ code: 'auth/email-already-in-use' }),
    /already exists/i
  );
  assert.match(
    mapAuthErrorMessage({ code: 'auth/invalid-credential' }),
    /Incorrect email or password/i
  );
  assert.match(
    mapAuthErrorMessage({ code: 'auth/popup-blocked' }),
    /Brave/i
  );
});
