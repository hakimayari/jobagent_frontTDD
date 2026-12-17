import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadTypeScriptModule } from './helpers/angular-component-loader.mjs';

const { ForgotPasswordComponent } = loadTypeScriptModule('src/adapters/inbound/ui/forgot-password.component.ts');
const { ResetPasswordComponent } = loadTypeScriptModule('src/adapters/inbound/ui/reset-password.component.ts');

test('reset password toggles each password field independently', () => {
  const component = new ResetPasswordComponent(
    { completePasswordReset: async () => {} },
    { snapshot: { fragment: 'token=one-time-token' } },
    { navigateByUrl: async () => true },
  );

  assert.equal(component.passwordVisible, false);
  assert.equal(component.confirmationVisible, false);

  component.togglePasswordVisibility();
  assert.equal(component.passwordVisible, true);
  assert.equal(component.confirmationVisible, false);

  component.toggleConfirmationVisibility();
  assert.equal(component.passwordVisible, true);
  assert.equal(component.confirmationVisible, true);
});

test('forgot password shows the same confirmation after requesting a reset link', async () => {
  const calls = [];
  const component = new ForgotPasswordComponent({
    requestPasswordReset: async (email) => calls.push(email),
  });
  component.email = ' admin@example.com ';

  await component.submit();

  assert.deepEqual(calls, ['admin@example.com']);
  assert.equal(component.submitted, true);
  assert.equal(component.error, '');
});

test('reset password checks confirmation before calling the API and removes the token after success', async () => {
  const calls = [];
  const routerCalls = [];
  const component = new ResetPasswordComponent(
    { completePasswordReset: async (...args) => calls.push(args) },
    { snapshot: { fragment: 'token=one-time-token' } },
    { navigateByUrl: async (...args) => { routerCalls.push(args); return true; } },
  );
  component.password = 'a sufficiently long password';
  component.confirmation = 'different password';

  await component.submit();

  assert.deepEqual(calls, []);
  assert.match(component.error, /ne correspondent pas/i);

  component.confirmation = component.password;
  await component.submit();

  assert.deepEqual(calls, [['one-time-token', 'a sufficiently long password']]);
  assert.equal(component.completed, true);
  assert.equal(component.password, '');
  assert.deepEqual(routerCalls[0], ['/reset-password', { replaceUrl: true }]);
});

test('reset password rejects an invalid link without calling the API', async () => {
  let called = false;
  const component = new ResetPasswordComponent(
    { completePasswordReset: async () => { called = true; } },
    { snapshot: { fragment: null } },
    { navigateByUrl: async () => true },
  );
  component.password = 'a sufficiently long password';
  component.confirmation = component.password;

  await component.submit();

  assert.equal(called, false);
  assert.match(component.error, /invalide ou incomplet/i);
});
