import assert from 'node:assert/strict';
import { test } from 'node:test';
import { of } from 'rxjs';
import { loadTypeScriptModule } from './helpers/angular-component-loader.mjs';

const { HttpAuthenticationAdapter } = loadTypeScriptModule('src/adapters/outbound/http/http-authentication.adapter.ts');

test('authentication adapter sends credentials only to the API and accepts the session cookie', async () => {
  const requests = [];
  const http = {
    post: (url, body, options) => {
      requests.push({ method: 'POST', url, body, options });
      return of({ id: 1, email: 'admin@example.com' });
    },
    get: (url, options) => {
      requests.push({ method: 'GET', url, options });
      return of({ id: 1, email: 'admin@example.com' });
    },
  };
  const adapter = new HttpAuthenticationAdapter(http);

  await adapter.login('admin@example.com', 'password');
  await adapter.currentUser();
  await adapter.logout();
  await adapter.requestPasswordReset('admin@example.com');
  await adapter.completePasswordReset('reset-token', 'a sufficiently long password');

  assert.deepEqual(requests.map(({ method, url, options }) => ({ method, url, withCredentials: options?.withCredentials })), [
    { method: 'POST', url: '/api/auth/login', withCredentials: true },
    { method: 'GET', url: '/api/auth/me', withCredentials: true },
    { method: 'POST', url: '/api/auth/logout', withCredentials: true },
    { method: 'POST', url: '/api/auth/password-reset', withCredentials: undefined },
    { method: 'POST', url: '/api/auth/password-reset/confirm', withCredentials: undefined },
  ]);
  assert.deepEqual(requests.slice(3).map(({ body }) => body), [
    { email: 'admin@example.com' },
    { token: 'reset-token', password: 'a sufficiently long password' },
  ]);
});
