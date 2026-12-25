'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
for (const file of ['index.html', 'luma-runtime.js', 'manifest.json', 'sw.js']) {
  fs.copyFileSync(path.join(root, file), path.join(out, file));
}
for (const file of ['luma-192.png', 'luma-512.png']) {
  fs.copyFileSync(path.join(root, 'icons', file), path.join(out, 'icons', file));
}
console.log('Android web assets prepared in www/.');
