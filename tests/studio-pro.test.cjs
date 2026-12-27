'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '..');
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const target = path.resolve(root, '.' + pathname);
    if (!target.startsWith(root + path.sep) && target !== root) { res.writeHead(403).end(); return; }
    fs.readFile(target === root ? path.join(root, 'index.html') : target, (error, data) => {
      if (error) { res.writeHead(404).end('Not found'); return; }
      const ext = path.extname(target);
      res.setHeader('Content-Type', ({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'})[ext] || 'application/octet-stream');
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    page.on('console', msg => console.error('BROWSER_CONSOLE', msg.type(), msg.text(), JSON.stringify(msg.location())));
    const pageErrors=[];page.on('pageerror', error => { pageErrors.push(error); console.error('PAGEERROR_STACK', error.stack, error.message); });
    await page.goto('http://127.0.0.1:' + server.address().port + '/index.html');
    await page.waitForSelector('.ide-workspace');
    await page.waitForTimeout(150);
    const initialSrcdoc=await page.locator('#ideFrame').getAttribute('srcdoc')||'';
    const messageIndex=initialSrcdoc.indexOf('const message');
    console.error('DEBUG_FRAME', JSON.stringify({errors:pageErrors.map(e=>e.message),srcdocLength:initialSrcdoc.length,messageIndex,excerpt:messageIndex>=0?initialSrcdoc.slice(messageIndex-180,messageIndex+280):initialSrcdoc.slice(-600)}));

    assert.equal(await page.locator('#ideSyntax').count(), 1, 'syntax highlighting layer should be mounted');
    assert.ok(await page.locator('#ideSyntax .tok-keyword').count() > 0, 'LUMA keywords should be highlighted');
    assert.equal(await page.locator('.ide-file').count(), 2, 'project explorer should show the starter files');
    assert.match(await page.locator('#ideDiagnostics').textContent(), /Sözdizimi doğru/);
    await page.locator('#code').fill('page ProSmoke { text "Professional preview" }');
    await page.locator('#ideRun').click();
    await page.waitForFunction(() => {
      const frame = document.querySelector('#ideFrame');
      try { return window.__lumaPreviewText?.includes('Professional preview'); } catch { return false; }
    });
    assert.match(await page.locator('#ideConsole').textContent(), /Önizleme yenilendi/);
    await page.locator('#ideFind').click();
    assert.equal(await page.locator('#ideSearchPanel').isVisible(), true, 'find panel should open');
    await page.locator('#ideSearchClose').click();
    await page.locator('#code').press('Control+Shift+P');
    assert.equal(await page.locator('#idePalette').isVisible(), true, 'command palette should open');
    await page.keyboard.press('Escape');
    await page.locator('#code').fill('page Broken {');
    await page.waitForFunction(() => document.querySelector('#ideDiagnostics').classList.contains('error'));
    await page.evaluate(() => {
      window.eval(`files['index.html'] = '<!doctype html><html><head><link rel="stylesheet" href="style.css"></head><body><main id="hello">Hello web</main><script src="app.js"></script></body></html>';
files['style.css'] = '#hello { color: red; }';
files['app.js'] = 'document.getElementById("hello").textContent = "JS connected";';
active = 'index.html'; activate(active); window.LumaStudioAPI.refreshFiles(); window.LumaStudioAPI.validate(); window.LumaStudioAPI.renderPreview();`);
    });
    await page.waitForFunction(() => document.querySelector('#ideDiagnostics')?.textContent.includes('HTML'));
    const webPreview = await page.locator('#ideFrame').getAttribute('srcdoc');
    assert.match(webPreview, /Hello web/);
    assert.match(webPreview, /#hello \{ color: red; \}/);
    assert.match(webPreview, /JS connected/);
    await page.evaluate(() => {
      window.eval(`active = 'style.css'; activate(active); window.LumaStudioAPI.validate(); window.LumaStudioAPI.renderPreview();`);
    });
    await page.waitForFunction(() => document.querySelector('#ideDiagnostics')?.textContent.includes('CSS'));
    assert.match(await page.locator('#ideFrame').getAttribute('srcdoc'), /CSS Önizleme/);
    await page.evaluate(() => {
      window.eval(`active = 'app.js'; activate(active); window.LumaStudioAPI.validate(); window.LumaStudioAPI.renderPreview();`);
    });
    await page.waitForFunction(() => document.querySelector('#ideDiagnostics')?.textContent.includes('JS'));
    assert.match(await page.locator('#ideFrame').getAttribute('srcdoc'), /JavaScript Önizleme/);
    console.log('Studio Pro browser test passed: workspace, LUMA preview, HTML/CSS/JS validation and linked local assets.');

  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
