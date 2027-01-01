'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const runtime = require('../luma-runtime.js');

(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html><head></head><body><main id="app"></main><main id="vanilla"></main></body></html>');
    await page.addScriptTag({content:require('node:fs').readFileSync(require('node:path').join(__dirname,'..','luma-runtime.js'),'utf8')});

    const lumaSource = `page Compatibility {
  let count = 1
  let model = {items: [2, 3, 4]}
  model.items[0] = model.items[0] + 1
  fn total(a, b) { return a + b }
  box [id: "app-view", pad: 10, bg: "#101010"] {
    text total(model.items[0] + count, 4) [id: "result", color: "#c4b5fd"]
    repeat 3 { text ("row " + index) [class: "row"] }
    if count >= 1 { text "ready" [id: "condition"] }
    button "Increase" [id: "increase"] {
      onClick { count = count + 1 }
    }
  }
}`;

    await page.evaluate(source => window.LumaRuntime.mount(source, window), lumaSource);
    const lumaBefore = await page.evaluate(() => ({
      result: document.querySelector('#result')?.textContent,
      rows: [...document.querySelectorAll('.row')].map(x=>x.textContent),
      condition: document.querySelector('#condition')?.textContent,
      button: document.querySelector('#increase')?.textContent,
      color: document.querySelector('#result')?.style.color,
      containerId: document.querySelector('#app-view')?.id
    }));

    const vanillaBefore = await page.evaluate(() => {
      const root=document.getElementById('vanilla');root.replaceChildren();
      const container=document.createElement('div');container.id='app-view';container.style.display='flex';container.style.flexDirection='column';container.style.boxSizing='border-box';container.style.padding='10px';container.style.backgroundColor='rgb(16, 16, 16)';
      let count=1;const model={items:[3,3,4]};
      const result=document.createElement('p');result.id='result';result.style.color='rgb(196, 181, 253)';
      const rows=[];
      const condition=document.createElement('p');condition.id='condition';condition.textContent='ready';
      const button=document.createElement('button');button.id='increase';button.textContent='Increase';
      const render=()=>{result.textContent=(model.items[0]+count+4);};
      for(let index=0;index<3;index++){const p=document.createElement('p');p.className='row';p.textContent='row '+index;rows.push(p)}
      button.addEventListener('click',()=>{count++;render()});
      container.append(result,...rows,condition,button);root.append(container);render();
      return {result:result.textContent,rows:rows.map(x=>x.textContent),condition:condition.textContent,button:button.textContent,color:result.style.color,containerId:container.id};
    });

    assert.deepEqual(lumaBefore,vanillaBefore,'LUMA and native JavaScript should render the same semantic UI');
    await page.locator('#app #increase').click();
    const lumaAfter=await page.locator('#app #result').textContent();
    const vanillaAfter=await page.evaluate(()=>{
      const root=document.getElementById('vanilla');root.replaceChildren();
      let count=1;const model={items:[2,3,4]};model.items[0]=model.items[0]+1;const p=document.createElement('p');const b=document.createElement('button');b.textContent='Increase';b.addEventListener('click',()=>{count++;p.textContent=String(model.items[0]+count+4)});p.textContent=String(model.items[0]+count+4);root.append(p,b);b.click();return p.textContent;
    });
    assert.equal(lumaAfter,'9');
    assert.equal(lumaAfter,vanillaAfter,'LUMA and native JavaScript should agree after an event-driven state update');

    const source=runtime.compile('page A { let values = [1, 2]; values[0] = 7; let data = {name: "Luma"}; data.name = "Studio" }');
    assert.equal(source.pages[0].body[1].target.type,'index');
    assert.equal(source.pages[0].body[3].target.type,'member');

    const returnError = await page.evaluate(() => { try { window.LumaRuntime.mount('page Invalid { return 1 }', window); return ''; } catch (e) { return e.message; } });
    assert.match(returnError, /return yalnızca fonksiyon içinde kullanılabilir/);

    console.log('Compatibility tests passed: data, functions, conditionals, loops, DOM styling, events and state updates match native JavaScript.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
