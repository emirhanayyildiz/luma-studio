/* Luma Engine: tokenizer + parser + compile API. No DOM dependency. */
function sourceError(source,pos,message){const before=source.slice(0,pos);const line=before.split('\n').length;const column=pos-(before.lastIndexOf('\n')+1)+1;const error=new SyntaxError(`${message} (satır ${line}, sütun ${column})`);error.pos=pos;error.lumaLocation={offset:pos,line,column};return error}
function lex(source){
  const out=[];let i=0;
  const push=(type,value,pos)=>out.push({type,value,pos});
  while(i<source.length){const c=source[i];
    if(/\s/.test(c)){i++;continue}
    if(source.startsWith('//',i)){while(i<source.length&&source[i]!=='\n')i++;continue}
    if(source.startsWith('/*',i)){const end=source.indexOf('*/',i+2);if(end<0)throw sourceError(source,i,'Kapatılmamış yorum');i=end+2;continue}
    const pos=i;
    if(c==='"'||c==="'"){const q=c;i++;let s='';while(i<source.length&&source[i]!==q){if(source[i]==='\\'){i++;if(i>=source.length)break;const e=source[i++];s+=e==='n'?'\n':e==='t'?'\t':e==='r'?'\r':e}else{s+=source[i++]}}if(source[i]!==q)throw sourceError(source,pos,'Kapatılmamış metin');i++;push('string',s,pos);continue}
    if(c==='#'){i++;let s='';while(i<source.length&&/[\w-]/.test(source[i]))s+=source[i++];if(!s)throw sourceError(source,pos,'Geçersiz # ifadesi');push('hash','#'+s,pos);continue}
    const op=['===','!==','==','!=','<=','>=','&&','||','=>'].find(x=>source.startsWith(x,i));if(op){push('op',op,pos);i+=op.length;continue}
    if(/[0-9]/.test(c)){let s='';while(i<source.length&&/[0-9.]/.test(source[i]))s+=source[i++];while(i<source.length&&/[a-zA-Z%]/.test(source[i]))s+=source[i++];push('number',s,pos);continue}
    if(/[A-Za-z_$]/.test(c)){let s='';while(i<source.length&&/[\w$-]/.test(source[i]))s+=source[i++];push('id',s,pos);continue}
    if('{}[](),:.;+-*/%!=<>'.includes(c)){push('op',c,pos);i++;continue}
    throw sourceError(source,i,'Beklenmeyen karakter: '+c);
  }
  out.push({type:'eof',value:'<son>',pos:i});return out;
}
class Parser{
 constructor(source){this.source=source;this.t=lex(source);this.i=0}
 peek(v){return this.t[this.i].value===v} next(){return this.t[this.i++]} need(v){if(!this.peek(v))throw this.err('"'+v+'" bekleniyordu');return this.next()}
 err(m){const t=this.t[this.i]||{pos:this.source.length};const before=this.source.slice(0,t.pos);const line=before.split('\n').length;const column=before.length-(before.lastIndexOf('\n')+1)+1;return new Error(m+' (satır '+line+', sütun '+column+')')}
 id(){const t=this.next();if(t.type!=='id')throw this.err('İsim bekleniyordu');return t.value}
 parse(){const pages=[];while(this.t[this.i].type!=='eof'){if(this.peek(';')){this.next();continue}if(this.peek('page'))pages.push(this.page());else throw this.err('Dosya "page SayfaAdi { ... }" ile başlamalı')}if(!pages.length)throw new Error('En az bir page tanımı gerekli');return {type:'program',pages}}
 page(){this.need('page');const name=this.id();this.need('{');const body=this.statements('}');this.need('}');return {type:'page',name,body}}
 statements(end){const a=[];while(!this.peek(end)&&this.t[this.i].type!=='eof'){if(this.peek(';')){this.next();continue}a.push(this.statement())}return a}
 statement(){const token=this.t[this.i]||{pos:this.source.length};const node=this._statement();if(node&&typeof node==='object'&&!node.loc){const before=this.source.slice(0,token.pos);node.loc={offset:token.pos,line:before.split('\n').length,column:token.pos-(before.lastIndexOf('\n')+1)+1};}return node}
 _statement(){
  if(this.peek('title')){this.next();this.need(':');return {type:'title',value:this.expr()}}
  if(['box','text','button','input','image','link','form'].some(x=>this.peek(x)))return this.component();
  if(this.peek('let')||this.peek('const')){const kind=this.next().value,name=this.id();this.need('=');const value=this.expr();if(this.peek(';'))this.next();return {type:'declare',kind,name,value}}
  if(this.peek('if')){this.next();const test=this.expr();this.need('{');const yes=this.statements('}');this.need('}');let no=[];if(this.peek('else')){this.next();if(this.peek('if'))no=[this.statement()];else{this.need('{');no=this.statements('}');this.need('}')}}return {type:'if',test,yes,no}}
  if(this.peek('repeat')){this.next();const count=this.expr();this.need('{');const body=this.statements('}');this.need('}');return {type:'repeat',count,body}}
  if(this.peek('for')){this.next();const name=this.id();this.need('in');const list=this.expr();this.need('{');const body=this.statements('}');this.need('}');return {type:'for',name,list,body}}
  if(this.peek('fn')){this.next();const name=this.id();this.need('(');const args=[];while(!this.peek(')')){const arg=this.id();if(args.includes(arg))throw this.err('Fonksiyon parametresi tekrar edemez: '+arg);args.push(arg);if(!this.peek(','))break;this.next()}this.need(')');this.need('{');const body=this.statements('}');this.need('}');return {type:'fn',name,args,body}}
  if(this.peek('return')){this.next();const value=this.peek(';')||this.peek('}')?{type:'literal',value:null}:this.expr();if(this.peek(';'))this.next();return {type:'return',value}}
  const expression=this.expr();if(this.peek('=')){this.next();if(expression.type!=='variable')throw this.err('Atama için değişken adı bekleniyor');const value=this.expr();if(this.peek(';'))this.next();return {type:'assign',name:expression.name,value}}if(this.peek(';'))this.next();return {type:'expression',expression}
 }
 component(){const type=this.next().value;let name=null,label=null,labelExpr=null;if(this.peek('#'))name=this.next().value.slice(1);if(this.t[this.i].type==='string')label=this.next().value;else if(!this.peek('[')&&!this.peek('{')&&!this.peek('}')&&this.t[this.i].type!=='eof')labelExpr=this.expr();const props={};if(this.peek('[')){this.next();while(!this.peek(']')){const key=this.id();this.need(':');props[key]=this.expr();if(this.peek(',')){this.next();continue}if(!this.peek(']'))throw this.err('Stil özellikleri arasında virgül bekleniyor')}this.need(']')}
  const children=[];let events={};if(this.peek('{')){this.next();while(!this.peek('}')){if(this.peek('onClick')||this.peek('onInput')||this.peek('onSubmit')){const event=this.next().value;this.need('{');events[event]=this.statements('}');this.need('}')}else children.push(this.statement())}this.need('}')}
  if(type==='text'&&label===null&&!labelExpr&&children.length===0)throw this.err('text bileşeni metin bekliyor');return {type:'component',tag:type,name,label,labelExpr,props,children,events};
 }
 expr(min=0){let left;const t=this.next();if(t.type==='string')left={type:'literal',value:t.value};else if(t.type==='number'){const n=Number.parseFloat(t.value);left={type:'literal',value:/[a-z%]/i.test(t.value)?t.value:(Number.isFinite(n)?n:t.value)}}else if(t.type==='hash')left={type:'literal',value:t.value};else if(t.value==='true'||t.value==='false'||t.value==='null')left={type:'literal',value:t.value==='true'?true:t.value==='false'?false:null};else if(t.value==='!'||t.value==='-'){left={type:'unary',op:t.value,arg:this.expr(7)}}else if(t.value==='('){left=this.expr();this.need(')')}else if(t.type==='id'){left={type:'variable',name:t.value}}else throw this.err('İfade bekleniyordu');
  while(true){const op=this.t[this.i].value;const prec={'||':1,'&&':2,'==':3,'===':3,'!=':3,'!==':3,'<':4,'>':4,'<=':4,'>=':4,'+':5,'-':5,'*':6,'/':6,'%':6,'.':8,'(':9}[op]||0;if(prec<=min)break;this.next();if(op==='('){const args=[];while(!this.peek(')')){args.push(this.expr());if(!this.peek(','))break;this.next()}this.need(')');left={type:'call',callee:left,args};continue}if(op==='.'){left={type:'member',object:left,property:this.id()};continue}const right=this.expr(prec);left={type:'binary',op,left,right}}
  return left;
 }
}

function compile(source) {
  if (typeof source !== 'string') throw new TypeError('Luma kaynak kodu metin olmalı');
  const ast = new Parser(source).parse();
  if (!ast || ast.type !== 'program' || !Array.isArray(ast.pages) || ast.pages.length === 0) {
    throw new Error('En az bir page tanımı gerekli');
  }
  return ast;
}
if (typeof module !== 'undefined' && module.exports) module.exports = { lex, Parser, compile };
if (typeof window !== 'undefined') window.LumaEngine = { lex, Parser, compile };
