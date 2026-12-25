'use strict';
const assert = require('node:assert/strict');
const runtime = require('../luma-runtime.js');
let checks = 0;
function test(name, fn) { fn(); checks++; console.log('✓ ' + name); }
test('runtime exports stable API', () => { assert.equal(runtime.version,'0.6.0'); assert.equal(typeof runtime.compile,'function'); assert.equal(typeof runtime.mount,'function'); assert.equal(typeof runtime.createState,'function'); });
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
test('runtime rejects unsupported object member calls', () => {
  const ast=runtime.compile('page A { text ("hello".toUpperCase()) }');
  assert.throws(()=>runtime.evaluate(ast.pages[0].body[0].labelExpr,{},{}),/izin verilen Math fonksiyonları çağrılabilir/);
});

console.log(`Luma runtime tests passed (${checks} tests).`);
