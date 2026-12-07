import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
require('@angular/compiler');

const ts = require('typescript');
const angularCore = require('@angular/core');
const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const moduleCache = new Map();

export function loadTypeScriptModule(filePath) {
  const resolvedPath = path.resolve(frontendRoot, filePath.endsWith('.ts') ? filePath : `${filePath}.ts`);
  const cachedModule = moduleCache.get(resolvedPath);
  if (cachedModule) return cachedModule.exports;

  const loadedModule = { exports: {} };
  moduleCache.set(resolvedPath, loadedModule);

  const localRequire = (specifier) => {
    if (!specifier.startsWith('.')) return require(specifier);
    const dependencyPath = path.resolve(path.dirname(resolvedPath), specifier);
    return loadTypeScriptModule(dependencyPath);
  };
  const source = require('node:fs').readFileSync(resolvedPath, 'utf8');
  const javascript = ts.transpileModule(source, {
    compilerOptions: {
      experimentalDecorators: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  try {
    new Function('require', 'module', 'exports', javascript)(localRequire, loadedModule, loadedModule.exports);
  } catch (error) {
    moduleCache.delete(resolvedPath);
    throw error;
  }

  return loadedModule.exports;
}

export { angularCore };
