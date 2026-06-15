/**
 * ES MODULES (.mjs) vs COMMONJS (.js)
 *
 * This project is CommonJS by default (require/module.exports). This file uses
 * the ES Module syntax (import/export) via the .mjs extension. Key differences:
 *
 *   CommonJS                         ES Modules
 *   --------                         ----------
 *   require('x')                     import x from 'x'
 *   module.exports = / exports.y     export default / export const y
 *   __dirname, __filename builtin    use import.meta.url + fileURLToPath
 *   synchronous, dynamic             static, async-aware (top-level await ok)
 *
 * You can require() this from CommonJS using dynamic import():
 *   const mod = await import('./esm-example.mjs');
 */

import { fileURLToPath } from 'node:url';
import path from 'node:path';

// __dirname / __filename don't exist in ESM — reconstruct them.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const moduleSystem = 'ES Modules';

export function describe() {
  return `Running as ${moduleSystem} from ${path.basename(__dirname)}/${path.basename(
    __filename
  )}`;
}

export default describe;
