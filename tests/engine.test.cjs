'use strict';
const assert = require('node:assert/strict');
const { lex, Parser, compile } = require('../luma-runtime.js');
const engine = require('../luma-engine.js');
let checks = 0;
function test(name, fn) { fn(); checks++; console.log('✓ ' + name); }
test('lexer handles identifiers, numbers and strings', () => { const t=lex('page Home { let count = 12; text "hello" }'); assert.ok(t.some(x=>x.type==='id'&&x.value==='Home')); assert.ok(t.some(x=>x.type==='number'&&x.value==='12')); assert.ok(t.some(x=>x.type==='string'&&x.value==='hello')); });
test('lexer skips line and block comments', () => { const t=lex('// hi\n/* ok */ page A {}'); assert.equal(t.filter(x=>x.value==='page').length,1); });
test('lexer reports unterminated comments', () => assert.throws(()=>lex('/* nope'),/Kapatılmamış yorum/));
test('lexer reports unterminated strings', () => assert.throws(()=>lex('page A { text "no }'),/Kapatılmamış metin/));
test('parser accepts multiple pages', () => assert.equal(compile('page A {} page B {}').pages.length,2));
test('parser rejects empty programs', () => assert.throws(()=>compile('  '),/En az bir page/));
test('parser rejects content outside a page', () => assert.throws(()=>compile('let x = 1'),/page SayfaAdi/));
test('parser preserves source locations', () => { const n=compile('page A {\n  text "x"\n}').pages[0].body[0]; assert.equal(n.loc.line,2); assert.equal(n.loc.column,3); });
test('parser builds component props and children', () => { const n=compile('page A { box [pad: 4] { text "Hi" } }').pages[0].body[0]; assert.equal(n.type,'component'); assert.equal(n.tag,'box'); assert.equal(n.children[0].label,'Hi'); });
test('parser handles repeat and for statements', () => { const b=compile('page A { repeat 2 { text "x" } for item in items { text item } }').pages[0].body; assert.equal(b[0].type,'repeat'); assert.equal(b[1].type,'for'); });
test('parser handles calls', () => { const n=compile('page A { text len("abc") }').pages[0].body[0]; assert.equal(n.labelExpr.type,'call'); });
test('engine and runtime both parse variable assignment', () => { const source='page A { let count = 1; count = count + 1 }'; assert.equal(engine.compile(source).pages[0].body[1].type,'assign'); assert.equal(compile(source).pages[0].body[1].type,'assign'); });
test('function parser rejects duplicate parameter names', () => assert.throws(()=>engine.compile('page A { fn sum(a,a) { return a } }'),/parametresi tekrar edemez/));
test('parser rejects malformed component styles', () => assert.throws(()=>new Parser('page A { box [pad 4] {} }').parse(),/bekleniyordu/));
console.log(`Luma engine tests passed (${checks} tests).`);

test('engine compatibility entry point uses the exact runtime parser', () => {
  const source = 'page App { let state = {items: [1, 2]}; state.items[0] = 9; text state.items[0] }';
  assert.deepEqual(engine.compile(source), compile(source));
});

test('parser captures nested CSS blocks as raw stylesheet nodes', () => {
  const source = 'page Site { style { :root { --accent: #8b5cf6; } @media (max-width: 700px) { .hero { display: grid; } } } main { h1 "Hello" } }';
  const body = compile(source).pages[0].body;
  assert.equal(body[0].type, 'style');
  assert.match(body[0].css, /--accent/);
  assert.match(body[0].css, /@media/);
  assert.equal(body[1].tag, 'main');
});
test('lexer reports an unclosed CSS style block', () => {
  assert.throws(() => compile('page A { style { .card { color: red; }'), /Kapatılmamış style bloğu/);
});

test('parser supports try/catch/finally and throw', () => {
  const body = compile('page A { try { throw "bad" } catch (reason) { text reason } finally { text "done" } }').pages[0].body;
  assert.equal(body[0].type, 'try');
  assert.equal(body[0].body[0].type, 'throw');
  assert.equal(body[0].catchName, 'reason');
  assert.equal(body[0].finallyBody.length, 1);
});
test('parser permits try/finally without catch', () => {
  const node = compile('page A { try { text "work" } finally {} }').pages[0].body[0];
  assert.equal(node.type, 'try');
  assert.equal(node.catchName, null);
});

test('component bodies accept semicolon separators', () => {
  const children = compile('page A { section { h1 "Title"; p "Body"; } }').pages[0].body[0].children;
  assert.deepEqual(children.map(node => node.tag), ['h1', 'text']);
});
