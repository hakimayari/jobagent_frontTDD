import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadTypeScriptModule } from './helpers/angular-component-loader.mjs';

const { LoginComponent } = loadTypeScriptModule('src/adapters/inbound/ui/login.component.ts');

test('login component emits success after authenticating the supplied credentials', async () => {
  const calls = [];
  const component = new LoginComponent({
    login: async (email, password) => {
      calls.push({ email, password });
      return { id: 1, email };
    },
  });
  const emitted = [];
  component.authenticated.subscribe((user) => emitted.push(user));
  component.email = 'ayari.hakim1@gmail.com';
  component.password = 'a-long-password';

  await component.submit();

  assert.deepEqual(calls, [{ email: 'ayari.hakim1@gmail.com', password: 'a-long-password' }]);
  assert.deepEqual(emitted, [{ id: 1, email: 'ayari.hakim1@gmail.com' }]);
  assert.equal(component.busy, false);
});

test('login component shows a generic error and does not emit success on failure', async () => {
  const component = new LoginComponent({
    login: async () => { throw new Error('Unauthorized'); },
  });
  const emitted = [];
  component.authenticated.subscribe(() => emitted.push(true));

  await component.submit();

  assert.equal(component.error, 'Adresse e-mail ou mot de passe incorrect.');
  assert.deepEqual(emitted, []);
  assert.equal(component.busy, false);
});
