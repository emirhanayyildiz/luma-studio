'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.setContent('<!doctype html><html><head></head><body><main id="app"></main></body></html>');
  await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'..','luma-runtime.js'),'utf8')});
  const domSource=`page DomApp {
    let clicks = 0
    fn update(e) { clicks = clicks + 1; dom.query("#count").text(str(clicks)) }
    text str(clicks) [id: "count"]
    button "Increase" [id: "increase"]
    dom.query("#increase").on("click", "update")
    let badge = dom.create("span")
    badge.text("DOM API ready")
    badge.addClass("ready")
    dom.query("#app").append(badge)
  }`;
  await page.evaluate(source=>LumaRuntime.mount(source,window),domSource);
  assert.equal(await page.locator('.ready').textContent(),'DOM API ready');
  await page.locator('#increase').click();
  await page.locator('#increase').click();
  assert.equal(await page.locator('#count').textContent(),'2');
  assert.equal(await page.locator('.ready').textContent(),'DOM API ready','manually appended DOM nodes must survive LUMA rerenders');

  const inputSource=`page InputEvents {
    text "waiting" [id: "input-result"]
    input [id: "name"] {
      onInput { dom.query("#input-result").text(event.target.value) }
    }
  }`;
  await page.evaluate(source=>LumaRuntime.mount(source,window),inputSource);
  await page.locator('#name').fill('LUMA DOM');
  assert.equal(await page.locator('#input-result').textContent(),'LUMA DOM');

  const collectionSource=`page Collections {
    fn double(value) { return value * 2 }
    let values = [1, 2, 3]
    text values.map(double).join(",") [id: "mapped"]
  }`;
  await page.evaluate(source=>LumaRuntime.mount(source,window),collectionSource);
  assert.equal(await page.locator('#mapped').textContent(),'2,4,6');

  const moduleFiles={'src/math.luma':'page Math { export fn double(value) { return value * 2 } export fn triple(value) { return value * 3 } }'};
  const moduleEntry='import { double } from "./math.luma"; import { triple } from "./math.luma"; page Main { text (double(21) + triple(1)) [id: "module-result"] }';
  await page.evaluate(({entry,files})=>LumaRuntime.mountProject(entry,files,window,'src/main.luma'),{entry:moduleEntry,files:moduleFiles});
  assert.equal(await page.locator('#module-result').textContent(),'45');

  await page.route('https://example.test/data.json',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({message:'loaded'})}));
  const asyncSource=`page AsyncApp {
    let status = "waiting"
    text status [id: "async-status"]
    async fn loadData() {
      let response = await fetchJson("https://example.test/data.json")
      status = response.message
    }
    button "Load" [id: "load"] { onClick { loadData() } }
  }`;
  await page.evaluate(source=>LumaRuntime.mount(source,window),asyncSource);
  await page.locator('#load').click();
  await page.waitForFunction(()=>document.querySelector('#async-status')?.textContent==='loaded');
  assert.equal(await page.locator('#async-status').textContent(),'loaded');
  const cssSource=`page StyledSite {
    title: "LUMA CSS"
    style {
      :root { --luma-accent: rgb(124, 58, 237); }
      body { margin: 0; }
      .hero { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
      .hero h1 { color: var(--luma-accent); }
      @media (max-width: 700px) { .hero { grid-template-columns: 1fr; } }
    }
    header [id: "site-header"] { text "LUMA" }
    main [class: "hero"] {
      section { h1 "Build beyond limits" }
      section { p "CSS blocks compile directly into the page." }
    }
  }`;
  await page.evaluate(source=>LumaRuntime.mount(source,window),cssSource);
  assert.equal(await page.locator('header#site-header').count(),1,'semantic header should render');
  assert.equal(await page.locator('main.hero').count(),1,'semantic main should render');
  assert.equal(await page.locator('h1').textContent(),'Build beyond limits');
  assert.equal(await page.locator('h1').evaluate(el=>getComputedStyle(el).color),'rgb(124, 58, 237)','LUMA CSS block should apply');
  assert.ok(await page.locator('style[id^="luma-style-StyledSite"]').count(),'page CSS should be installed');
  await page.evaluate(()=>LumaRuntime.mount('page Plain { text "No old CSS" }',window));
  assert.equal(await page.locator('style[id^="luma-style-"]').count(),0,'page styles should not leak between mounts');
  const errorSource=`page ErrorHandling {
    text "waiting" [id: "caught"]
    text "pending" [id: "finalized"]
    fn fail() { throw "controlled failure" }
    button "Run error test" {
      onClick {
        try {
          fail()
        } catch (reason) {
          dom.query("#caught").text(reason)
        } finally {
          dom.query("#finalized").text("cleanup complete")
        }
      }
    }
  }`;
  await page.evaluate(source=>LumaRuntime.mount(source,window),errorSource);
  await page.getByRole('button',{name:'Run error test'}).click();
  assert.equal(await page.locator('#caught').textContent(),'controlled failure','try/catch should expose the thrown message');
  assert.equal(await page.locator('#finalized').textContent(),'cleanup complete','finally should always execute');

  const nativeJsSource = `page NativeJavaScript {
    text "pending" [id: "native-result"]
    button "Run native JS" [id: "native-run"]
    script {
      const values = [1, 2, 3];
      const [first, ...rest] = values;
      class Counter {
        constructor(value) { this.value = value; }
        increment() { return this.value + 1; }
      }
      function* sequence() { yield first; for (const item of rest) yield item; }
      const generated = [...sequence()].join(",");
      const message = \`Native \${new Counter(first).increment()} / \${generated} / \${rest.join("-")}\`;
      const run = async () => {
        const result = await Promise.resolve({ message });
        const { message: output } = result;
        document.querySelector("#native-result").textContent = output;
      };
      document.querySelector("#native-run").addEventListener("click", run);
    }
  }`;
  await page.evaluate(source=>LumaRuntime.mount(source,window),nativeJsSource);
  assert.equal(await page.locator('#native-result').textContent(),'pending');
  await page.locator('#native-run').click();
  await page.waitForFunction(()=>document.querySelector('#native-result')?.textContent==='Native 2 / 1,2,3 / 2-3');
  assert.equal(await page.locator('#native-result').textContent(),'Native 2 / 1,2,3 / 2-3');
\n
  await page.route('https://example.test/native-module.js',route=>route.fulfill({
    status:200,
    contentType:'text/javascript',
    headers:{'access-control-allow-origin':'*'},
    body:'export const multiply = (a, b) => a * b;'
  }));
  const nativeModuleSource = `page NativeModule {
    text "waiting" [id: "module-result"]
    script module {
      import { multiply } from "https://example.test/native-module.js";
      document.querySelector("#module-result").textContent = String(multiply(6, 7));
    }
  }`;
  await page.evaluate(source=>LumaRuntime.mount(source,window),nativeModuleSource);
  await page.waitForFunction(()=>document.querySelector('#module-result')?.textContent==='42');
  assert.equal(await page.locator('#module-result').textContent(),'42');

    console.log('Advanced runtime browser tests passed: CSS, DOM, modules, async/await and native JavaScript classes, destructuring, spread/rest, templates, generators, Promise and DOM events.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
