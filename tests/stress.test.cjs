'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<!doctype html><html><head></head><body><main id="app"></main></body></html>');
    await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', 'luma-runtime.js'), 'utf8') });

    const stress = await page.evaluate(() => {
      const root = document.getElementById('app');
      const largeSource = 'page Stress { box [bg: "#123456", pad: 12px, gap: 4px] { repeat 1000 { text "Row" } } }';
      LumaRuntime.mount(largeSource, window);
      const largeCount = root.querySelectorAll('p').length;
      const box = root.querySelector('div');
      const cssApplied = box.style.backgroundColor === 'rgb(18, 52, 86)' && box.style.padding === '12px' && box.style.gap === '4px';

      let stableIdentity = true;
      for (let i = 0; i < 20; i++) {
        const before = root.querySelector('p');
        LumaRuntime.mount('page Small { text "Replacement" }', window);
        if (root.querySelector('p') === before) stableIdentity = false;
        LumaRuntime.mount(largeSource, window);
        if (root.querySelectorAll('p').length !== 1000) throw new Error('Repeated mount changed the expected node count');
      }
      const replacementClean = root.querySelectorAll('p').length === 1000 && !root.textContent.includes('Replacement');
      return { largeCount, cssApplied, stableIdentity, replacementClean };
    });

    assert.equal(stress.largeCount, 1000, 'runtime should render a 1,000-node page');
    assert.equal(stress.cssApplied, true, 'CSS properties should be applied to a large page');
    assert.equal(stress.stableIdentity, true, 'a fresh mount should not reuse stale nodes from the previous page');
    assert.equal(stress.replacementClean, true, 'repeated mounts should remove stale content');

    await assert.rejects(page.evaluate(() => LumaRuntime.mount('page Broken { repeat 1001 { text "x" } }', window)), /repeat sayısı/);
    await assert.rejects(page.evaluate(() => LumaRuntime.mount('page Unsafe { link "click" [href: "javascript:alert(1)"] }', window)), /Güvenli olmayan URL/);
    await assert.rejects(page.evaluate(() => LumaRuntime.mount('page Broken {', window)), /bekleniyordu/);

    assert.deepEqual(errors, [], 'browser should not report uncaught page errors');
    console.log('Extended browser stress tests passed: 1,000-node render, 20 repeated remount cycles, CSS, stale-node cleanup, repeat limit, unsafe URL rejection and malformed syntax.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
