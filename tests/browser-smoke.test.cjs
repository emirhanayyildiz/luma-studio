'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const runtime = fs.readFileSync(path.join(__dirname, '..', 'luma-runtime.js'), 'utf8');
    await page.setContent('<!doctype html><html><head></head><body><main id="app"></main></body></html>');
    await page.addScriptTag({ content: runtime });
    const result = await page.evaluate(async () => {
      const source = 'page Smoke { let count = 0 fn increment() { count = count + 1 } text ("Count: " + count) button "Increment" { onClick { increment() } } repeat 2 { text "Row" } }';
      const name = LumaRuntime.mount(source, window);
      const button = document.querySelector('#app button');
      if (!button) throw new Error('Button did not render');
      button.click();
      await new Promise(resolve => setTimeout(resolve, 0));
      button.click();
      await new Promise(resolve => setTimeout(resolve, 0));
      return { name, text: document.querySelector('#app p')?.textContent, button: button.textContent, sameButton: document.querySelector('#app button') === button, repeatedRows: [...document.querySelectorAll('#app p')].filter(node => node.textContent === 'Row').length };
    });
    assert.equal(result.name, 'Smoke');
    assert.equal(result.text, 'Count: 2');
    assert.equal(result.button, 'Increment');
    assert.equal(result.sameButton, true, 'DOM patching must preserve the existing button node');
    assert.equal(result.repeatedRows, 2, 'repeated components must keep distinct DOM identities');
    console.log('Browser smoke test passed: mount, incremental DOM patching and click-driven state update.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
