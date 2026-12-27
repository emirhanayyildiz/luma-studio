'use strict';
const assert = require('node:assert/strict');
const runtime = require('../luma-runtime.js');
let checks = 0;
function test(name, fn) { fn(); checks++; console.log('✓ ' + name); }
test('runtime exports stable API', () => { assert.equal(runtime.version,'1.0.0'); assert.equal(typeof runtime.compile,'function'); assert.equal(typeof runtime.mount,'function'); assert.equal(typeof runtime.createState,'function'); });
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

console.log(`Luma runtime tests passed (${checks} tests).`);
