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
    page.on('pageerror', error => { throw error; });
    await page.goto('http://127.0.0.1:' + server.address().port + '/index.html');
    await page.waitForSelector('.ide-workspace');
    assert.equal(await page.locator('.ide-file').count(), 2, 'project explorer should show the starter files');
    assert.match(await page.locator('#ideDiagnostics').textContent(), /Sözdizimi doğru/);
    await page.locator('#code').fill('page ProSmoke { text "Professional preview" }');
    await page.locator('#ideRun').click();
    await page.waitForFunction(() => {
      const frame = document.querySelector('#ideFrame');
      try { return window.__lumaPreviewText?.includes('Professional preview'); } catch { return false; }
    });
    assert.match(await page.locator('#ideConsole').textContent(), /Önizleme yenilendi/);
    let popupOpened = false;
    page.on('popup', () => { popupOpened = true; });
    await page.locator('#runBtn').click();
    await page.waitForTimeout(100);
    assert.equal(popupOpened, false, 'primary Run button should use the embedded preview');
    await page.keyboard.press('Control+Shift+P');
    await page.getByRole('dialog', { name: 'Komut paleti' }).waitFor();
    await page.getByRole('searchbox', { name: 'Komut ara' }).fill('biçimlendir');
    await page.getByRole('button', { name: /Kodu biçimlendir/ }).click();
    assert.equal(await page.getByRole('dialog').count(), 0, 'command palette should close after selecting a command');
    await page.locator('#code').fill('page Broken {');
    await page.waitForFunction(() => document.querySelector('#ideDiagnostics').classList.contains('error'));
    console.log('Studio Pro browser test passed: workspace, explorer, diagnostics and isolated live preview.');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
