/**
 * Test-only preload for running original CI frontend behavioral suites on non-en-US OS locales
 * (ensures Number.prototype.toLocaleString(undefined, opts) uses 'en-US' matching CI).
 */
const origToLocaleString = Number.prototype.toLocaleString;
Number.prototype.toLocaleString = function toLocaleStringEnUs(locales, options) {
  return origToLocaleString.call(this, locales || 'en-US', options);
};
