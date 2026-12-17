// Capacitor 6's CLI imports tar's former default export. tar 8 retains the
// extract API but uses named exports. Keep the patched archive parser and
// adapt this one tooling import, without changing the native runtime.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(path.dirname(require.resolve('@capacitor/cli/package.json')), 'dist/util/template.js');
const original = fs.readFileSync(file, 'utf8');
const from = 'const tar_1 = tslib_1.__importDefault(require("tar"));';
const to = 'const tar_1 = { default: require("tar") };';
if (!original.includes(from) && !original.includes(to)) {
  throw new Error('Capacitor CLI changed: review the tar compatibility patch before continuing.');
}
if (original.includes(from)) fs.writeFileSync(file, original.replace(from, to));
