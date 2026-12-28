'use strict';
const assert = require('node:assert/strict');
const runtime = require('../luma-runtime.js');
let checks = 0;
function test(name, fn) { fn(); checks++; console.log('✓ ' + name); }
test('runtime exports stable API', () => { assert.equal(runtime.version,'1.5.0'); assert.equal(typeof runtime.compile,'function'); assert.equal(typeof runtime.mount,'function'); assert.equal(typeof runtime.createState,'function'); });
test('state emits set changes', () => { const events=[]; const state=runtime.createState({count:0},e=>events.push(e)); state.count=1; assert.equal(events.length,1); assert.equal(events[0].old,0); assert.equal(events[0].value,1); });
test('state ignores identical values', () => { let n=0; const s=runtime.createState({x:1},()=>n++); s.x=1; assert.equal(n,0); });
test('state reports deletions', () => { let event; const s=runtime.createState({x:1},e=>event=e); delete s.x; assert.equal(event.key,'x'); assert.equal(event.value,undefined); });
test('invalid state initializer rejected', () => assert.throws(()=>runtime.createState([]),/nesne olmalı/));
test('const declarations retained in AST', () => assert.equal(runtime.compile('page A { const x = 2 }').pages[0].body[0].kind,'const'));
test('if statements compile', () => assert.equal(runtime.compile('page A { if true { text "yes" } else { text "no" } }').pages[0].body[0].type,'if'));
test('functions and return compile', () => { const ast=runtime.compile('page A { fn add(a,b) { return a+b } }'); assert.equal(ast.pages[0].body[0].type,'fn'); });
test('assignment is represented in AST', () => { const ast=runtime.compile('page A { let n = 1; n = n + 1 }'); assert.equal(ast.pages[0].body[1].type,'assign'); });

test('runtime blocks prototype and constructor access', () => {
  const ast=runtime.compile('page A { text ("x".constructor) }');
  assert.throws(()=>runtime.evaluate(ast.pages[0].body[0].labelExpr,{},{}),/özellik erişime kapalı/);
});
test('runtime allows safe Math functions', () => {
  const ast=runtime.compile('page A { text (Math.max(3, 7)) }');
  assert.equal(runtime.evaluate(ast.pages[0].body[0].labelExpr,{},{}),7);
});
test('runtime validates method and function calls before evaluating arguments', () => {
  const ast=runtime.compile('page A { text ("hello".toUpperCase()) }');
  assert.equal(runtime.evaluate(ast.pages[0].body[0].labelExpr,{},{}),'HELLO');
  let argumentRuns=0;
  const probe=()=>{argumentRuns++;return 1};
  for (const method of ['constructor','prototype','__proto__','caller','callee','arguments','unknownMethod']) {
    const blocked=runtime.compile('page A { text ("hello".'+method+'(probe())) }');
    assert.throws(
      ()=>runtime.evaluate(blocked.pages[0].body[0].labelExpr,{}, {probe}),
      method==='unknownMethod'?/izin verilen Math, dizi ve metin fonksiyonları/:/özellik erişime kapalı/
    );
  }
  const unknown=runtime.compile('page A { text (missingFunction(probe())) }');
  assert.throws(()=>runtime.evaluate(unknown.pages[0].body[0].labelExpr,{}, {probe}),/Bilinmeyen fonksiyon/);
  assert.equal(argumentRuns,0,'Rejected call arguments must never execute');
});


test('runtime parses array and object literals', () => {
  const array = runtime.compile('page A { text ([10, 20, 30][1]) }').pages[0].body[0].labelExpr;
  const object = runtime.compile('page A { text ({name: "Luma"}.name) }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(array, {}, {}), 20);
  assert.equal(runtime.evaluate(object, {}, {}), 'Luma');
});
test('runtime supports safe array and string methods', () => {
  const arr = runtime.compile('page A { text ([1, 2, 3].includes(2)) }').pages[0].body[0].labelExpr;
  const str = runtime.compile('page A { text ("luma".toUpperCase()) }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(arr, {}, {}), true);
  assert.equal(runtime.evaluate(str, {}, {}), 'LUMA');
});
test('runtime represents property assignment targets', () => {
  const body = runtime.compile('page A { let data = {count: 1}; data.count = 2; let list = [1]; list[0] = 9 }').pages[0].body;
  assert.equal(body[1].type, 'assign');
  assert.equal(body[1].target.type, 'member');
  assert.equal(body[3].target.type, 'index');
});
test('runtime blocks prototype keys in object literals and index access', () => {
  assert.throws(() => runtime.compile('page A { text ({constructor: 1}) }'), /Güvenli olmayan nesne anahtarı/);
  const ast = runtime.compile('page A { text ({}["constructor"]) }');
  assert.throws(() => runtime.evaluate(ast.pages[0].body[0].labelExpr, {}, {}), /özellik erişime kapalı/);
});

test('lexer treats adjacent minus as subtraction', () => {
  const expr = runtime.compile('page A { let a = 5; let b = 2; text (a-b) }').pages[0].body[2].labelExpr;
  assert.equal(expr.type, 'binary');
  assert.equal(expr.op, '-');
});
test('lexer rejects malformed decimal literals', () => {
  assert.throws(() => runtime.lex('page A { let n = 1.2.3 }'), /Geçersiz sayı/);
});
test('runtime supports safe array mutation helpers', () => {
  const ast = runtime.compile('page A { text (items.push(3)) }');
  const items = [1, 2];
  assert.equal(runtime.evaluate(ast.pages[0].body[0].labelExpr, {items}, {}), 3);
  assert.deepEqual(items, [1, 2, 3]);
});



test('lexer accepts integers, decimals and CSS-like numeric units', () => {
  for (const value of ['12', '0', '12.5', '100px', '1.25rem', '50%']) {
    assert.equal(runtime.lex('page A { let n = ' + value + ' }').find(token => token.type === 'number').type, 'number');
  }
});
test('array index access accepts numeric keys', () => {
  const ast = runtime.compile('page A { text ([10, 20, 30][1]) }');
  assert.equal(runtime.evaluate(ast.pages[0].body[0].labelExpr, {}, {}), 20);
});
test('navigate rejects javascript URLs with whitespace and case variations', () => {
  for (const url of ['javascript:alert(1)', ' JAVASCRIPT:alert(1)', '\tjavascript:alert(1)']) {
    const ast = runtime.compile('page A { navigate("' + url.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '") }');
    assert.throws(() => runtime.evaluate(ast.pages[0].body[0].expression, {}, {}), /Güvenli olmayan gezinme/);
  }
});


test('runtime supports broad array collection operations and callbacks', () => {
  const mapped=runtime.compile('page A { text (values.map(double).join(",")) }').pages[0].body[0].labelExpr;
  const filtered=runtime.compile('page A { text (values.filter(isEven).length) }').pages[0].body[0].labelExpr;
  const values=[1,2,3,4];
  const functions={double:args=>args[0]*2,isEven:args=>args[0]%2===0};
  assert.equal(runtime.evaluate(mapped,{values},functions),'2,4,6,8');
  assert.equal(runtime.evaluate(filtered,{values},functions),2);
});
test('runtime supports Object and JSON helpers', () => {
  const keys=runtime.compile('page A { text (Object.keys(data).join(",")) }').pages[0].body[0].labelExpr;
  const json=runtime.compile('page A { text (JSON.stringify(data)) }').pages[0].body[0].labelExpr;
  const data={name:'Luma',version:2};
  assert.equal(runtime.evaluate(keys,{data},{}),'name,version');
  assert.equal(runtime.evaluate(json,{data},{}),'{"name":"Luma","version":2}');
});
test('runtime supports reduce, string helpers and safe Object operations', () => {
  const reduced=runtime.compile('page A { text (values.reduce(sum, 0)) }').pages[0].body[0].labelExpr;
  const has=runtime.compile('page A { text (Object.hasOwn(data, "name")) }').pages[0].body[0].labelExpr;
  const values=[1,2,3,4],data={name:'Luma'};
  assert.equal(runtime.evaluate(reduced,{values},{sum:args=>args[0]+args[1]}),10);
  assert.equal(runtime.evaluate(has,{data},{}),true);
  const assigned=runtime.compile('page A { text (Object.assign(target, source).version) }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(assigned,{target:{name:'Luma'},source:{version:2}},{}),2);
  const textExpr=runtime.compile('page A { text (" luma ".trim().toUpperCase().replace("LUMA", "Studio")) }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(textExpr,{},{}),'Studio');
});
test('runtime parses async functions, await and named module imports', () => {
  const ast=runtime.compile('import { double } from "math.luma"; page App { async fn load() { let result = await fetchJson("/data.json"); return result.value } }');
  assert.deepEqual(ast.imports,[{names:['double'],path:'math.luma'}]);
  assert.equal(ast.pages[0].body[0].async,true);
  assert.equal(ast.pages[0].body[0].body[0].value.type,'await');
});
test('runtime rejects await outside async functions at evaluation time', () => {
  const expr=runtime.compile('page A { text (await fetchJson("/x")) }').pages[0].body[0].labelExpr;
  assert.throws(()=>runtime.evaluate(expr,{},{}),/await yalnızca async fn/);
});
test('module loader reports missing files and circular dependencies', () => {
  assert.throws(
    ()=>runtime.mountProject('import { absent } from "missing.luma"; page Main {}',{},{}),
    /LUMA modülü bulunamadı/
  );
  const files={
    'a.luma':'import { b } from "b.luma"; page A { export fn a() { return 1 } }',
    'b.luma':'import { a } from "a.luma"; page B { export fn b() { return 2 } }'
  };
  assert.throws(
    ()=>runtime.mountProject('import { a } from "a.luma"; page Main {}',files,{}),
    /Döngüsel modül bağımlılığı/
  );
});
test('runtime exposes debugger controller', () => {
  const debug=runtime.createDebugger();let paused=null;
  debug.onBreakpoint(frame=>paused=frame);
  debug.setBreakpoints([3]);
  debug.hit({type:'assign',loc:{line:3,column:1}}, {count:1});
  assert.equal(paused.line,3);
  assert.equal(debug.getTrace().length,1);
});


test('modern operators: nullish coalescing, exponentiation and ternary', () => {
  const expr = source => runtime.compile('page A { text (' + source + ') }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(expr('null ?? "fallback"'), {}, {}), 'fallback');
  assert.equal(runtime.evaluate(expr('0 ?? 9'), {}, {}), 0);
  assert.equal(runtime.evaluate(expr('2 ** 3 ** 2'), {}, {}), 512);
  assert.equal(runtime.evaluate(expr('5 > 3 ? "yes" : "no"'), {}, {}), 'yes');
});
test('optional member and optional method calls short-circuit nullish values', () => {
  const member = runtime.compile('page A { text (profile?.name) }').pages[0].body[0].labelExpr;
  const method = runtime.compile('page A { text (profile?.toUpperCase()) }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(member, {profile:null}, {}), undefined);
  assert.equal(runtime.evaluate(method, {profile:null}, {}), undefined);
  assert.equal(runtime.evaluate(method, {profile:'luma'}, {}), 'LUMA');
});

test('nullish coalescing short-circuits its fallback expression', () => {
  let calls = 0;
  const expr = runtime.compile('page A { text (0 ?? probe()) }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(expr, {}, {probe: () => { calls++; return 7; }}), 0);
  assert.equal(calls, 0);
});

test('arrow functions support single and multiple parameters', () => {
  const single=runtime.compile('page A { text (values.map(x => x * 2).join(",")) }').pages[0].body[0].labelExpr;
  const multiple=runtime.compile('page A { text ((a, b) => a + b) }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(single,{values:[1,2,3]},{}),'2,4,6');
  assert.equal(runtime.evaluate(multiple,{},{})([4,5]),9);
});
test('arrow functions preserve lexical closures', () => {
  const expr=runtime.compile('page A { text (values.map(x => x + offset).join(",")) }').pages[0].body[0].labelExpr;
  assert.equal(runtime.evaluate(expr,{values:[1,2,3],offset:10},{}),'11,12,13');
});
test('arrow function parameters reject duplicates and invalid lists', () => {
  assert.throws(()=>runtime.compile('page A { text ((x, x) => x) }'),/tekrar edemez/);
  assert.throws(()=>runtime.compile('page A { text ((x + 1, y) => x) }'),/Arrow parametresi isim olmalı|Arrow parametreleri virgülle ayrılmalı/);
});



test('native JavaScript blocks are preserved as raw source', () => {
  const source = 'page Native { script { const item = { nested: { value: "}" } }; /* } comment */ const closing = /}/; const label = `value: ${item.nested.value}`; } text "ready" }';
  const ast = runtime.compile(source);
  assert.equal(ast.pages[0].body[0].type, 'script');
  assert.match(ast.pages[0].body[0].code, /const item/);
  assert.equal(ast.pages[0].body[1].type, 'component');
});
test('native JavaScript blocks reject missing closing braces', () => {
  assert.throws(() => runtime.compile('page Broken { script { const value = 1; }'), /Kapatılmamış script bloğu/);
});

console.log(`Luma runtime tests passed (${checks} tests + advanced feature assertions).`);

test('native JavaScript module blocks are identified', () => {
  const ast = runtime.compile('page Native { script module { import { value } from "./value.js"; export const answer = value; } }');
  assert.equal(ast.pages[0].body[0].type, 'script');
  assert.equal(ast.pages[0].body[0].module, true);
  assert.match(ast.pages[0].body[0].code, /export const answer/);
});
