'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const SOURCE = `page Bench {
  let count = 0
  button "Update" {
    onClick { count = count + 1 }
  }
  box [gap: 2px] {
    repeat 100 {
      text ("Item " + count) [color: "#c4b5fd", size: 14px]
    }
  }
}`;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html><head></head><body><main id="app"></main></body></html>');
    await page.addScriptTag({ content: require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'luma-runtime.js'), 'utf8') });

    const results = await page.evaluate(async (source) => {
      const root = document.getElementById('app');
      const rounds = 15;
      const updates = 20;
      const lumaMount = () => {
        root.replaceChildren();
        LumaRuntime.mount(source, window);
        if (root.querySelectorAll('p').length !== 100) throw new Error('LUMA mount produced an unexpected node count');
      };
      const jsMount = () => {
        root.replaceChildren();
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Update';
        let count = 0;
        const list = document.createElement('div');
        list.style.display = 'flex';
        list.style.flexDirection = 'column';
        list.style.gap = '2px';
        for (let i = 0; i < 100; i++) {
          const p = document.createElement('p');
          p.textContent = 'Item ' + count;
          p.style.color = '#c4b5fd';
          p.style.fontSize = '14px';
          list.appendChild(p);
        }
        button.addEventListener('click', () => {
          count++;
          for (const p of list.children) p.textContent = 'Item ' + count;
        });
        root.append(button, list);
        if (root.querySelectorAll('p').length !== 100) throw new Error('JavaScript mount produced an unexpected node count');
      };
      const time = async (fn) => {
        const start = performance.now();
        await fn();
        return performance.now() - start;
      };

      for (let i = 0; i < 3; i++) { lumaMount(); jsMount(); }
      const lumaMountTimes = [], jsMountTimes = [];
      for (let i = 0; i < rounds; i++) {
        lumaMountTimes.push(await time(lumaMount));
        jsMountTimes.push(await time(jsMount));
      }

      const runUpdates = async (mount) => {
        mount();
        const button = root.querySelector('button');
        const start = performance.now();
        for (let i = 0; i < updates; i++) {
          button.click();
          await new Promise(resolve => queueMicrotask(resolve));
        }
        return { totalMs: performance.now() - start, lastText: root.querySelector('p')?.textContent, nodeCount: root.querySelectorAll('p').length };
      };
      const lumaUpdateTimes = [], jsUpdateTimes = [];
      let lumaCheck, jsCheck;
      for (let i = 0; i < rounds; i++) {
        const l = await runUpdates(lumaMount);
        const j = await runUpdates(jsMount);
        lumaUpdateTimes.push(l.totalMs / updates);
        jsUpdateTimes.push(j.totalMs / updates);
        lumaCheck = l;
        jsCheck = j;
      }
      return {
        environment: { userAgent: navigator.userAgent, rounds, warmupRounds: 3, nodesPerRender: 100, updatesPerRound: updates },
        mountMedianMs: { luma: Number([...lumaMountTimes].sort((a,b)=>a-b)[Math.floor(rounds/2)].toFixed(3)), vanillaHtmlCssJs: Number([...jsMountTimes].sort((a,b)=>a-b)[Math.floor(rounds/2)].toFixed(3)) },
        updateMedianMsPerUpdate: { luma: Number([...lumaUpdateTimes].sort((a,b)=>a-b)[Math.floor(rounds/2)].toFixed(3)), vanillaHtmlCssJs: Number([...jsUpdateTimes].sort((a,b)=>a-b)[Math.floor(rounds/2)].toFixed(3)) },
        correctness: { luma: lumaCheck, vanillaHtmlCssJs: jsCheck }
      };
    }, SOURCE);

    assert.equal(results.correctness.luma.nodeCount, 100);
    assert.equal(results.correctness.vanillaHtmlCssJs.nodeCount, 100);
    assert.equal(results.correctness.luma.lastText, 'Item 20');
    assert.equal(results.correctness.vanillaHtmlCssJs.lastText, 'Item 20');
    console.log('LUMA vs Vanilla HTML/CSS/JS benchmark (Chromium, median of 15 rounds):');
    console.log(JSON.stringify(results, null, 2));
    console.log('Benchmark correctness checks passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
