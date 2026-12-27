/* Luma Engine compatibility entry point.
 * The standalone runtime is the single source of truth for lexer/parser behavior.
 */
(function (root) {
  'use strict';
  const runtime = typeof module !== 'undefined' && module.exports
    ? require('./luma-runtime.js')
    : root.LumaRuntime;
  if (!runtime) throw new Error('LumaRuntime must be loaded before LumaEngine in browsers.');
  const api = { lex: runtime.lex, Parser: runtime.Parser, compile: runtime.compile };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LumaEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
