'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, firefox, webkit } = require('playwright');

const browserName = process.env.BROWSER || 'chromium';
const engine = { chromium, firefox, webkit }[browserName];
if (!engine) throw new Error('Unsupported BROWSER: ' + browserName);

(async () => {
  const browser = await engine.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main id="app"></main></body></html>');
    await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', 'luma-runtime.js'), 'utf8') });

    const result = await page.evaluate(async () => {
      const root = document.querySelector('#app');
      const source = 'page Compatibility { box [gap: 2px] { repeat 5 { repeat 1000 { text "Stress node" } } } }';
      const started = performance.now();
      LumaRuntime.mount(source, window);
      const largeProjectNodes = root.querySelectorAll('p').length;
      const largeProjectMs = performance.now() - started;
      if (largeProjectNodes !== 5000) throw new Error('Large project node count mismatch: ' + largeProjectNodes);

      const longRunStarted = performance.now();
      let totalRendered = 0;
      for (let i = 0; i < 80; i++) {
        LumaRuntime.mount('page Cycle' + i + ' { repeat 1000 { text "Cycle ' + i + '" } }', window);
        const count = root.querySelectorAll('p').length;
        if (count !== 1000) throw new Error('Long-run render mismatch at cycle ' + i);
        totalRendered += count;
        if (i % 10 === 0) await new Promise(resolve => setTimeout(resolve, 0));
      }
      const longRunMs = performance.now() - longRunStarted;
      const finalText = root.textContent.includes('Cycle 79');
      const heapBytes = performance.memory && Number.isFinite(performance.memory.usedJSHeapSize)
        ? performance.memory.usedJSHeapSize : null;
      return { largeProjectNodes, largeProjectMs: Number(largeProjectMs.toFixed(2)), cycles: 80, totalRendered, longRunMs: Number(longRunMs.toFixed(2)), finalText, heapBytes };
    });

    const viewportChecks = [];
    for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(viewport);
      const measured = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
      viewportChecks.push(measured);
    }
    assert.deepEqual(viewportChecks.map(v => v.width), [390, 768, 1440]);
    assert.equal(result.largeProjectNodes, 5000);
    assert.equal(result.cycles, 80);
    assert.equal(result.totalRendered, 80000);
    assert.equal(result.finalText, true);
    assert.deepEqual(pageErrors, []);
    console.log(JSON.stringify({ browser: browserName, viewportChecks, ...result }, null, 2));
    console.log('Extended compatibility, 5,000-node, 80-cycle sustained render test passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
