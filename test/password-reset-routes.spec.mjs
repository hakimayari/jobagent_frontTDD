import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadTypeScriptModule } from './helpers/angular-component-loader.mjs';

const { appRoutes } = loadTypeScriptModule('src/app.routes.ts');

test('forgot and reset password screens are public routes before the authenticated app route', () => {
  assert.deepEqual(appRoutes.slice(1, 3).map(({ path }) => path), [
    'forgot-password',
    'reset-password',
  ]);
});
