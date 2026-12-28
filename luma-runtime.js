/* Luma standalone runtime. Generated pages need no Luma Studio. */
/* Luma Engine: tokenizer + parser + compile API. No DOM dependency. */
function sourceError(source,pos,message){const before=source.slice(0,pos);const line=before.split('\n').length;const column=pos-(before.lastIndexOf('\n')+1)+1;const e=new SyntaxError(`${message} (satır ${line}, sütun ${column})`);e.lumaLocation={offset:pos,line,column};return e}
function readRawBlock(source,open,pos,label){
  let depth=1,quote='',escaped=false,comment=false,lineComment=false,regexAllowed=true;
  for(let i=open+1;i<source.length;i++){
    const ch=source[i],next=source[i+1];
    if(lineComment){if(ch.charCodeAt(0)===10)lineComment=false;continue}
    if(comment){if(ch==='*'&&next==='/'){comment=false;i++}continue}
    if(quote){
      if(escaped){escaped=false;continue}
      if(ch.charCodeAt(0)===92){escaped=true;continue}
      if(ch===quote){quote='';regexAllowed=false}
      continue;
    }
    if(ch==='/'&&next==='*'){comment=true;i++;continue}
    if(ch==='/'&&next==='/'){lineComment=true;i++;continue}
    if(ch==='/'&&regexAllowed){
      let j=i+1,inClass=false,regexEscape=false;
      for(;j<source.length;j++){
        const rc=source[j];
        if(regexEscape){regexEscape=false;continue}
        if(rc.charCodeAt(0)===92){regexEscape=true;continue}
        if(rc==='[')inClass=true;
        else if(rc===']')inClass=false;
        else if(rc==='/'&&!inClass)break;
        else if(rc.charCodeAt(0)===10)break;
      }
      if(j<source.length&&source[j]==='/'){
        i=j;while(/[A-Za-z]/.test(source[i+1]||''))i++;
        regexAllowed=false;continue;
      }
    }
    if(ch==='"'||ch==="'"||ch==='\x60'){quote=ch;continue}
    if(/[A-Za-z_$]/.test(ch)){
      let j=i+1;while(j<source.length&&/[A-Za-z0-9_$]/.test(source[j]))j++;
      const word=source.slice(i,j);
      regexAllowed=['return','throw','case','delete','void','typeof','instanceof','in','of','yield','await','else'].includes(word);
      i=j-1;continue;
    }
    if(ch==='{'){depth++;regexAllowed=true;continue}
    if(ch==='}'){depth--;if(depth===0)return {code:source.slice(open+1,i),end:i+1};regexAllowed=false;continue}
    if('([{,:;=!?&|+-*%^~<>'.includes(ch)){regexAllowed=true;continue}
    if(/[0-9]/.test(ch)||ch===')'||ch===']'||ch==='.' ){regexAllowed=false;continue}
  }
  throw sourceError(source,pos,'Kapatılmamış '+label+' bloğu');
}
function lex(source){
  const out=[];let i=0;
  const push=(type,value,pos)=>out.push({type,value,pos});
  while(i<source.length){const c=source[i];
    if(/\s/.test(c)){i++;continue}
    if(source.startsWith('//',i)){while(i<source.length&&source[i]!=='\n')i++;continue}
    if(source.startsWith('/*',i)){const end=source.indexOf('*/',i+2);if(end<0)throw sourceError(source,i,'Kapatılmamış yorum');i=end+2;continue}
    const pos=i;
    if(source.startsWith('script',i)&&!/[A-Za-z0-9_$]/.test(source[i+6]||'')&&/[ \t\r\n]/.test(source[i+6]||'')){
      let open=i+6;while(open<source.length&&/[ \t\r\n]/.test(source[open]))open++;
      let tokenType='js';
      if(source.startsWith('module',open)&&!/[A-Za-z0-9_$]/.test(source[open+6]||'')){
        open+=6;while(open<source.length&&/[ \t\r\n]/.test(source[open]))open++;
        tokenType='js-module';
      }
      if(source[open]==='{'){const raw=readRawBlock(source,open,pos,'script');push(tokenType,raw.code,pos);i=raw.end;continue}
    }
    if(source.startsWith('style',i)&&!/[A-Za-z0-9_$]/.test(source[i+5]||'')&&/[ \t\r\n]/.test(source[i+5]||'')){
      let open=i+5;while(open<source.length&&/\s/.test(source[open]))open++;
      if(source[open]==='{'){
        let depth=1,j=open+1,quote='',escaped=false,comment=false,lineComment=false;
        for(;j<source.length&&depth>0;j++){
          const ch=source[j],next=source[j+1];
          if(lineComment){if(ch==='\n')lineComment=false;continue}
          if(comment){if(ch==='*'&&next==='/'){comment=false;j++}continue}
          if(quote){if(escaped){escaped=false;continue}if(ch==='\\'){escaped=true;continue}if(ch===quote)quote='';continue}
          if(ch==='/'&&next==='*'){comment=true;j++;continue}
          if(ch==='/'&&next==='/'){lineComment=true;j++;continue}
          if(ch==='"'||ch==="'"){quote=ch;continue}
          if(ch==='{')depth++;else if(ch==='}')depth--;
        }
        if(depth!==0)throw sourceError(source,pos,'Kapatılmamış style bloğu');
        push('css',source.slice(open+1,j-1),pos);i=j;continue;
      }
    }
    if(c==='"'||c==="'"){const q=c;i++;let s='';while(i<source.length&&source[i]!==q){if(source[i]==='\\'){i++;if(i>=source.length)break;const e=source[i++];s+=e==='n'?'\n':e==='t'?'\t':e==='r'?'\r':e}else{s+=source[i++]}}if(source[i]!==q)throw sourceError(source,pos,'Kapatılmamış metin');i++;push('string',s,pos);continue}
    if(c==='#'){i++;let s='';while(i<source.length&&/[\w-]/.test(source[i]))s+=source[i++];if(!s)throw sourceError(source,pos,'Geçersiz # ifadesi');push('hash','#'+s,pos);continue}
    const op=['===','!==','...','?.','??','**','==','!=','<=','>=','&&','||','=>'].find(x=>source.startsWith(x,i));if(op){push('op',op,pos);i+=op.length;continue}
    if(/[0-9]/.test(c)){let s='';while(i<source.length&&/[0-9.]/.test(source[i]))s+=source[i++];while(i<source.length&&/[a-zA-Z%]/.test(source[i]))s+=source[i++];if(!/^\d+(?:\.\d+)?(?:[a-zA-Z%]+)?$/.test(s))throw sourceError(source,pos,'Geçersiz sayı: '+s);push('number',s,pos);continue}
    if(/[A-Za-z_$]/.test(c)){let s='';while(i<source.length&&/[\w$]/.test(source[i]))s+=source[i++];push('id',s,pos);continue}
    if('{}[](),:.;+-*/%!=<>?'.includes(c)){push('op',c,pos);i++;continue}
    throw sourceError(source,i,'Beklenmeyen karakter: '+c);
  }
  out.push({type:'eof',value:'<son>',pos:i});return out;
}
class Parser{
 constructor(source){this.source=source;this.t=lex(source);this.i=0}
 peek(v){return this.t[this.i].value===v} next(){return this.t[this.i++]} need(v){if(!this.peek(v))throw this.err('"'+v+'" bekleniyordu');return this.next()}
 err(m){const t=this.t[this.i]||{pos:this.source.length};const before=this.source.slice(0,t.pos);const line=before.split('\n').length;const column=before.length-(before.lastIndexOf('\n')+1)+1;return new Error(m+' (satır '+line+', sütun '+column+')')}
 id(){const t=this.next();if(t.type!=='id')throw this.err('İsim bekleniyordu');return t.value}
 parse(){const imports=[],pages=[];while(this.t[this.i].type!=='eof'){if(this.peek(';')){this.next();continue}if(this.peek('import')){this.next();this.need('{');const names=[];while(!this.peek('}')){names.push(this.id());if(!this.peek(','))break;this.next()}this.need('}');this.need('from');const path=this.next();if(path.type!=='string')throw this.err('Modül yolu metin olmalı');imports.push({names,path:path.value});if(this.peek(';'))this.next();continue}if(this.peek('page'))pages.push(this.page());else throw this.err('Dosya "page SayfaAdi { ... }" veya import { ... } from "modul.luma" ile başlamalı')}if(!pages.length)throw new Error('En az bir page tanımı gerekli');return {type:'program',imports,pages}}
 page(){this.need('page');const name=this.id();this.need('{');const body=this.statements('}');this.need('}');return {type:'page',name,body}}
 statements(end){const a=[];while(!this.peek(end)&&this.t[this.i].type!=='eof'){if(this.peek(';')){this.next();continue}a.push(this.statement())}return a}
 statement(){const token=this.t[this.i]||{pos:this.source.length};const node=this._statement();if(node&&typeof node==='object'&&!node.loc){const before=this.source.slice(0,token.pos);node.loc={offset:token.pos,line:before.split('\n').length,column:token.pos-(before.lastIndexOf('\n')+1)+1};}return node}
 _statement(){
  if(this.t[this.i].type==='css'){const css=this.next();return {type:'style',css:css.value}}
  if(this.t[this.i].type==='js'||this.t[this.i].type==='js-module'){const js=this.next();return {type:'script',code:js.value,module:js.type==='js-module'}}
  if(this.peek('export')){this.next();const exported=this._statement();if(!['fn','declare'].includes(exported.type))throw this.err('Yalnızca fn, let veya const dışa aktarılabilir');exported.exported=true;return exported}
  if(this.peek('title')){this.next();this.need(':');return {type:'title',value:this.expr()}}
  if(['box','text','button','input','image','link','form','div','p','a','img','audio','track','fieldset','legend','datalist','optgroup','output','canvas','header','nav','main','section','article','aside','footer','h1','h2','h3','h4','h5','h6','span','strong','em','small','ul','ol','li','label','textarea','select','option','hr','br','table','thead','tbody','tr','th','td','details','summary','figure','figcaption','address','blockquote','code','pre','kbd','mark','sub','sup','dl','dt','dd','caption','colgroup','col','progress','meter','time','picture','video','source'].some(x=>this.peek(x)))return this.component();
  if(this.peek('let')||this.peek('const')){const kind=this.next().value,name=this.id();this.need('=');const value=this.expr();if(this.peek(';'))this.next();return {type:'declare',kind,name,value}}
  if(this.peek('try')){this.next();this.need('{');const body=this.statements('}');this.need('}');let catchName=null,catchBody=[],finallyBody=[],hasFinally=false;if(this.peek('catch')){this.next();this.need('(');catchName=this.id();this.need(')');this.need('{');catchBody=this.statements('}');this.need('}')}if(this.peek('finally')){hasFinally=true;this.next();this.need('{');finallyBody=this.statements('}');this.need('}')}if(catchName===null&&!hasFinally)throw this.err('try bloğu catch veya finally gerektirir');return {type:'try',body,catchName,catchBody,finallyBody}}
  if(this.peek('throw')){this.next();const value=this.expr();if(this.peek(';'))this.next();return {type:'throw',value}}
  if(this.peek('if')){this.next();const test=this.expr();this.need('{');const yes=this.statements('}');this.need('}');let no=[];if(this.peek('else')){this.next();if(this.peek('if'))no=[this.statement()];else{this.need('{');no=this.statements('}');this.need('}')}}return {type:'if',test,yes,no}}
  if(this.peek('repeat')){this.next();const count=this.expr();this.need('{');const body=this.statements('}');this.need('}');return {type:'repeat',count,body}}
  if(this.peek('for')){this.next();const name=this.id();this.need('in');const list=this.expr();this.need('{');const body=this.statements('}');this.need('}');return {type:'for',name,list,body}}
  if(this.peek('async')){this.next();this.need('fn');const name=this.id();this.need('(');const args=[];while(!this.peek(')')){const arg=this.id();if(args.includes(arg))throw this.err('Fonksiyon parametresi tekrar edemez: '+arg);args.push(arg);if(!this.peek(','))break;this.next()}this.need(')');this.need('{');const body=this.statements('}');this.need('}');return {type:'fn',name,args,body,async:true}}
  if(this.peek('fn')){this.next();const name=this.id();this.need('(');const args=[];while(!this.peek(')')){const arg=this.id();if(args.includes(arg))throw this.err('Fonksiyon parametresi tekrar edemez: '+arg);args.push(arg);if(!this.peek(','))break;this.next()}this.need(')');this.need('{');const body=this.statements('}');this.need('}');return {type:'fn',name,args,body,async:false}}
  if(this.peek('return')){this.next();const value=this.peek(';')||this.peek('}')?{type:'literal',value:null}:this.expr();if(this.peek(';'))this.next();return {type:'return',value}}
  const expression=this.expr();if(this.peek('=')){this.next();if(!['variable','member','index'].includes(expression.type))throw this.err('Atama için değişken veya özellik bekleniyor');const value=this.expr();if(this.peek(';'))this.next();return {type:'assign',name:expression.type==='variable'?expression.name:null,target:expression,value}}if(this.peek(';'))this.next();return {type:'expression',expression}
 }
 component(){const type=this.next().value;let name=null,label=null,labelExpr=null;if(this.peek('#'))name=this.next().value.slice(1);if(this.t[this.i].type==='string')label=this.next().value;else if(!this.peek('[')&&!this.peek('{')&&!this.peek('}')&&this.t[this.i].type!=='eof')labelExpr=this.expr();const props={};if(this.peek('[')){this.next();while(!this.peek(']')){const key=this.id();this.need(':');props[key]=this.expr();if(this.peek(',')){this.next();continue}if(!this.peek(']'))throw this.err('Stil özellikleri arasında virgül bekleniyor')}this.need(']')}
  const children=[];let events={};if(this.peek('{')){this.next();while(!this.peek('}')){if(this.peek(';')){this.next();continue}else if(this.peek('onClick')||this.peek('onInput')||this.peek('onSubmit')){const event=this.next().value;this.need('{');events[event]=this.statements('}');this.need('}')}else children.push(this.statement())}this.need('}')}
  if(type==='text'&&label===null&&!labelExpr&&children.length===0)throw this.err('text bileşeni metin bekliyor');return {type:'component',tag:type,name,label,labelExpr,props,children,events};
 }
 expr(min=0){
  let left;const t=this.next();
  if(t.type==='string')left={type:'literal',value:t.value};
  else if(t.type==='number'){const n=Number.parseFloat(t.value);left={type:'literal',value:/[a-z%]/i.test(t.value)?t.value:(Number.isFinite(n)?n:t.value)}}
  else if(t.type==='hash')left={type:'literal',value:t.value};
  else if(t.value==='true'||t.value==='false'||t.value==='null')left={type:'literal',value:t.value==='true'?true:t.value==='false'?false:null};
  else if(t.value==='!'||t.value==='-')left={type:'unary',op:t.value,arg:this.expr(7)};
  else if(t.value==='await')left={type:'await',arg:this.expr(7)};
  else if(t.value==='('){
    let close=this.i,depth=1;
    while(close<this.t.length&&depth){if(this.t[close].value==='(')depth++;else if(this.t[close].value===')')depth--;close++}
    const isArrow=depth===0&&this.t[close]&&this.t[close].value==='=>';
    if(isArrow){
      const params=[];let j=this.i;
      while(j<close-1){const token=this.t[j];if(token.type!=='id')throw this.err('Arrow parametresi isim olmalı');params.push(token.value);j++;if(j<close-1){if(this.t[j].value!==',')throw this.err('Arrow parametreleri virgülle ayrılmalı');j++}}
      if(new Set(params).size!==params.length)throw this.err('Arrow parametresi tekrar edemez');
      this.i=close;left={type:'arrowParams',params};
    }else{left=this.expr();this.need(')')}
  }
  else if(t.value==='['){const items=[];while(!this.peek(']')){items.push(this.expr());if(!this.peek(','))break;this.next()}this.need(']');left={type:'array',items}}
  else if(t.value==='{'){const entries=[];while(!this.peek('}')){const key=this.next();if(!['id','string','number'].includes(key.type))throw this.err('Nesne anahtarı bekleniyordu');if(['__proto__','prototype','constructor'].includes(String(key.value)))throw this.err('Güvenli olmayan nesne anahtarı');this.need(':');entries.push({key:String(key.value),value:this.expr()});if(!this.peek(','))break;this.next()}this.need('}');left={type:'object',entries}}
  else if(t.type==='id')left={type:'variable',name:t.value};
  else throw this.err('İfade bekleniyordu');
  while(true){
   const op=this.t[this.i].value;
   if(op==='['&&min===0&&this.t[this.i+1]&&(this.t[this.i+1].type==='id'||this.t[this.i+1].type==='string'||this.t[this.i+1].type==='number')&&this.t[this.i+2]?.value===':')break;
   const prec={'??':1,'||':1,'?':1,'&&':2,'==':3,'===':3,'!=':3,'!==':3,'<':4,'>':4,'<=':4,'>=':4,'+':5,'-':5,'*':6,'/':6,'%':6,'**':7,'.':8,'?.':8,'[':9,'(':10,'=>':0.5}[op]||0;
   if(prec<=min)break;
   this.next();
   if(op==='('){const args=[];while(!this.peek(')')){args.push(this.expr());if(!this.peek(','))break;this.next()}this.need(')');left={type:'call',callee:left,args};continue}
   if(op==='['){const index=this.expr();this.need(']');left={type:'index',object:left,index};continue}
   if(op==='.'||op==='?.'){if(op==='?.'&&this.peek('(')){this.next();const args=[];while(!this.peek(')')){args.push(this.expr());if(!this.peek(','))break;this.next()}this.need(')');left={type:'call',callee:left,args,optional:true};continue}left={type:'member',object:left,property:this.id(),optional:op==='?.'};continue}
   if(op==='?'){const yes=this.expr();this.need(':');const no=this.expr(prec-1);left={type:'conditional',test:left,yes,no};continue}
   if(op==='=>'){const params=left.type==='arrowParams'?left.params:left.type==='variable'?[left.name]:null;if(!params)throw this.err('Arrow fonksiyonu parametre listesi bekliyor');const body=this.expr(0);left={type:'arrow',params,body};continue}
   const right=this.expr(op==='**'?prec-1:prec);left={type:'binary',op,left,right};
  }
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

const LUMA_BRIDGES=new WeakMap();
function makeDomBridge(node,root,doc){
 const wrapper=Object.create(null);
 LUMA_BRIDGES.set(wrapper,{kind:'node',node,methods:['text','attr','style','addClass','removeClass','append','remove','on'],invoke(method,args,functions){
  if(!node)throw new Error('DOM öğesi bulunamadı');
  if(method==='text'){if(args.length===0)return node.textContent;node.textContent=String(args[0]??'');return wrapper}
  if(method==='attr'){if(args.length<1||args.length>2)throw new Error('attr(name[, value]) kullanımı gerekli');const name=String(args[0]);if(/^on/i.test(name)||['srcdoc','style'].includes(name.toLowerCase()))throw new Error('Bu HTML niteliğine erişim engellendi');if(args.length===1)return node.getAttribute(name);if(args[1]===null)node.removeAttribute(name);else{const value=String(args[1]);if(name.toLowerCase()==='href'||name.toLowerCase()==='action'||name.toLowerCase()==='formaction')safeUrl(value,'link');if(name.toLowerCase()==='src')safeUrl(value,'image');node.setAttribute(name,value)}return wrapper}
  if(method==='style'){if(args.length!==2)throw new Error('style(property, value) kullanımı gerekli');const key=String(args[0]).replace(/[A-Z]/g,m=>'-'+m.toLowerCase());if(!/^[a-z-]+$/.test(key))throw new Error('Geçersiz CSS özelliği');node.style.setProperty(key,String(args[1]));return wrapper}
  if(method==='addClass'){node.classList.add(...args.map(String));return wrapper}
  if(method==='removeClass'){node.classList.remove(...args.map(String));return wrapper}
  if(method==='append'){for(const child of args){const b=child&&LUMA_BRIDGES.get(child);if(!b||b.kind!=='node')throw new Error('append yalnızca LUMA DOM öğesi kabul eder');b.node.__lumaManual=true;node.appendChild(b.node)}return wrapper}
  if(method==='remove'){if(node!==root)node.remove();return null}
  if(method==='on'){if(args.length!==2)throw new Error('on(event, functionName) kullanımı gerekli');const eventName=String(args[0]),fnName=String(args[1]);if(!/^(click|input|change|submit|keydown|keyup|focus|blur|pointerdown|pointerup)$/.test(eventName))throw new Error('Desteklenmeyen DOM olayı: '+eventName);if(typeof functions[fnName]!=='function')throw new Error('Bilinmeyen olay fonksiyonu: '+fnName);node.addEventListener(eventName,event=>{const wrapped=createEventBridge(event,node,root,doc);try{const result=functions[fnName]([wrapped]);if(result&&typeof result.then==='function')result.catch(error=>console.error(error))}catch(error){console.error(error)}});return wrapper}
  throw new Error('Bilinmeyen DOM metodu: '+method)
 }});
 return wrapper;
}
function createEventBridge(event,currentTarget,root,doc){
 const targetNode=event.target&&root.contains(event.target)?event.target:null;
 const value=Object.create(null);value.type=event.type;value.key=event.key||'';value.value=targetNode&&('value' in targetNode)?targetNode.value:undefined;value.checked=targetNode&&('checked' in targetNode)?targetNode.checked:undefined;value.target=targetNode?makeDomBridge(targetNode,root,doc):null;
 value.preventDefault=()=>event.preventDefault();value.stopPropagation=()=>event.stopPropagation();
 LUMA_BRIDGES.set(value,{kind:'event',methods:['preventDefault','stopPropagation'],invoke(method,args){if(args.length)throw new Error(method+' parametre kabul etmez');return value[method]()}});
 return value;
}
function createDomApi(doc,root){
 const api=Object.create(null);
 LUMA_BRIDGES.set(api,{kind:'api',methods:['query','queryAll','create'],invoke(method,args){
  if(method==='query'){if(args.length!==1)throw new Error('dom.query(selector) kullanımı gerekli');const selector=String(args[0]);if(!selector||/[<>]/.test(selector))throw new Error('Geçersiz CSS seçici');const node=root.matches&&root.matches(selector)?root:root.querySelector(selector);return node?makeDomBridge(node,root,doc):null}
  if(method==='queryAll'){if(args.length!==1)throw new Error('dom.queryAll(selector) kullanımı gerekli');const selector=String(args[0]);if(!selector||/[<>]/.test(selector))throw new Error('Geçersiz CSS seçici');return [...root.querySelectorAll(selector)].map(node=>makeDomBridge(node,root,doc))}
  if(method==='create'){if(args.length!==1||!/^([a-z][a-z0-9-]*)$/i.test(String(args[0])))throw new Error('dom.create(tag) geçerli etiket bekliyor');const tag=String(args[0]).toLowerCase();if(['script','iframe','object','embed','style','link','meta'].includes(tag))throw new Error('Bu HTML etiketi oluşturulamaz');return makeDomBridge(doc.createElement(tag),root,doc)}
 }});
 return api;
}
const unitStyle={bg:'background',background:'background',pad:'padding',padding:'padding',radius:'borderRadius',borderRadius:'borderRadius',size:'fontSize',fontSize:'fontSize',weight:'fontWeight',fontWeight:'fontWeight',width:'width',height:'height',minWidth:'minWidth',maxWidth:'maxWidth',minHeight:'minHeight',maxHeight:'maxHeight',color:'color',gap:'gap',rowGap:'rowGap',columnGap:'columnGap',margin:'margin',marginTop:'marginTop',marginRight:'marginRight',marginBottom:'marginBottom',marginLeft:'marginLeft',paddingTop:'paddingTop',paddingRight:'paddingRight',paddingBottom:'paddingBottom',paddingLeft:'paddingLeft',align:'alignItems',alignItems:'alignItems',justify:'justifyContent',justifyContent:'justifyContent',border:'border',borderColor:'borderColor',borderWidth:'borderWidth',borderStyle:'borderStyle',display:'display',shadow:'boxShadow',boxShadow:'boxShadow',opacity:'opacity',family:'fontFamily',fontFamily:'fontFamily',textAlign:'textAlign',lineHeight:'lineHeight',letterSpacing:'letterSpacing',position:'position',top:'top',right:'right',bottom:'bottom',left:'left',overflow:'overflow',overflowX:'overflowX',overflowY:'overflowY',flex:'flex',flexDirection:'flexDirection',flexWrap:'flexWrap',gridTemplateColumns:'gridTemplateColumns',gridTemplateRows:'gridTemplateRows',placeItems:'placeItems',placeContent:'placeContent',transform:'transform',transition:'transition',cursor:'cursor',zIndex:'zIndex',objectFit:'objectFit',whiteSpace:'whiteSpace',userSelect:'userSelect'};
function toCssValue(key,value){if(value===null||value===undefined)return '';let v=String(value);if(key==='width'&&v==='full')return '100%';if(key==='weight'&&v==='bold')return '700';if(key==='align'){return ({center:'center',start:'flex-start',end:'flex-end',stretch:'stretch'})[v]||v}if(key==='justify')return ({center:'center',start:'flex-start',end:'flex-end',between:'space-between',around:'space-around'})[v]||v;if(['size','pad','radius','gap','rowGap','columnGap','margin','marginTop','marginRight','marginBottom','marginLeft','paddingTop','paddingRight','paddingBottom','paddingLeft','width','height','minWidth','maxWidth','minHeight','maxHeight','borderWidth','top','right','bottom','left','letterSpacing'].includes(key)&&typeof value==='number')return value+'px';return v}
function evaluate(node,env,functions){
 if(node.type==='await')throw new Error('await yalnızca async fn içinde kullanılabilir');
 if(node.type==='literal')return node.value;
 if(node.type==='variable'){if(node.name in env)return env[node.name];if(node.name in functions)return functions[node.name];if(node.name==='Math')return Math;if(node.name==='Object')return Object;if(node.name==='JSON')return JSON;throw new Error('Tanımsız değişken: '+node.name)}
 if(node.type==='array')return node.items.map(item=>evaluate(item,env,functions));
 if(node.type==='arrow'){
  const capturedEnv=env,capturedFunctions=functions;
  const fn=(args)=>{const local=Object.create(capturedEnv);node.params.forEach((name,index)=>{local[name]=args[index]});return evaluate(node.body,local,capturedFunctions)};
  fn.__lumaArity=node.params.length;return fn;
 }
 if(node.type==='object'){const value=Object.create(null);for(const entry of node.entries)value[entry.key]=evaluate(entry.value,env,functions);return value}
 if(node.type==='unary'){const v=evaluate(node.arg,env,functions);return node.op==='!'?!v:-Number(v)}
 if(node.type==='conditional')return evaluate(node.test,env,functions)?evaluate(node.yes,env,functions):evaluate(node.no,env,functions);
 if(node.type==='member'||node.type==='index'){
  const o=evaluate(node.object,env,functions);if(o==null&&node.optional)return undefined;if(o==null)throw new Error('Özelliğe erişilemiyor');const key=node.type==='member'?node.property:evaluate(node.index,env,functions);
  if(['__proto__','prototype','constructor','caller','callee','arguments'].includes(String(key)))throw new Error('Güvenlik nedeniyle bu özellik erişime kapalı: '+key);
  if(o==null)throw new Error('Özelliğe erişilemiyor: '+key);
  if(o===Math){if(!['abs','ceil','floor','round','max','min','pow','sqrt','trunc','sign','PI','E'].includes(key))throw new Error('Math özelliğine erişim izni yok: '+key);return o[key]}
  if(o===Object&&['keys','values','entries'].includes(key))return Object[key];
  if(o===JSON&&['stringify','parse'].includes(key))return JSON[key];
  if((Array.isArray(o)||typeof o==='string')&&key==='length')return o.length;
  const domBridge=o&&typeof o==='object'?LUMA_BRIDGES.get(o):null;if(domBridge&&domBridge.kind==='node'){const n=domBridge.node;if(key==='value'&&'value' in n)return n.value;if(key==='checked'&&'checked' in n)return n.checked;if(key==='disabled'&&'disabled' in n)return n.disabled;if(key==='id')return n.id;if(key==='className')return n.className;if(key==='tagName')return n.tagName;if(key==='textContent')return n.textContent;if(key==='href'||key==='src')return n.getAttribute(key)}
  if((Array.isArray(o)||typeof o==='string')&&/^\d+$/.test(String(key)))return o[Number(key)];
  if(typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null)&&Object.prototype.hasOwnProperty.call(o,key))return o[key];
  throw new Error('Bu nesnenin özelliklerine erişim desteklenmiyor: '+key);
 }
 if(node.type==='binary'){const a=evaluate(node.left,env,functions);if(node.op==='&&')return a&&evaluate(node.right,env,functions);if(node.op==='||')return a||evaluate(node.right,env,functions);if(node.op==='??')return a??evaluate(node.right,env,functions);const b=evaluate(node.right,env,functions);switch(node.op){case '+':return typeof a==='string'||typeof b==='string'?String(a)+String(b):Number(a)+Number(b);case '**':return Number(a)**Number(b);case '??':return a??b;case '-':return Number(a)-Number(b);case '*':return Number(a)*Number(b);case '/':return Number(a)/Number(b);case '%':return Number(a)%Number(b);case '==':case '===':return a===b;case '!=':case '!==':return a!==b;case '<':return a<b;case '>':return a>b;case '<=':return a<=b;case '>=':return a>=b}}
 if(node.type==='call'){
  if(node.callee.type==='member'){
   const method=node.callee.property;
   if(['__proto__','prototype','constructor','caller','callee','arguments'].includes(String(method)))throw new Error('Güvenlik nedeniyle bu özellik erişime kapalı: '+method);
   const object=evaluate(node.callee.object,env,functions);if(object==null&&(node.optional||node.callee.optional))return undefined;
   const mathMethods=['abs','ceil','floor','round','max','min','pow','sqrt','trunc','sign'];
   const arrayMethods=['includes','indexOf','lastIndexOf','join','slice','push','pop','shift','unshift','concat','reverse','sort','splice','at','find','findIndex','findLast','findLastIndex','filter','map','some','every','forEach','reduce','reduceRight','flat','flatMap','fill','copyWithin'];
   const stringMethods=['includes','startsWith','endsWith','indexOf','lastIndexOf','toUpperCase','toLowerCase','trim','trimStart','trimEnd','slice','substring','charAt','split','replace','replaceAll','repeat','padStart','padEnd'];
   const bridge=object&&typeof object==='object'?LUMA_BRIDGES.get(object):null;
   const objectMethods=object===Object?['keys','values','entries','hasOwn','assign','fromEntries'].includes(method):object===JSON?['stringify','parse'].includes(method):false;
   const allowed=object===Math?mathMethods.includes(method):Array.isArray(object)?arrayMethods.includes(method):typeof object==='string'?stringMethods.includes(method):objectMethods||(bridge&&bridge.methods.includes(method));
   if(!allowed)throw new Error('Yalnızca izin verilen Math, dizi ve metin fonksiyonları çağrılabilir');
   const args=node.args.map(x=>evaluate(x,env,functions));
   if(object===Math)return Math[method](...args);
   if(object===JSON)return object[method](...args);
   if(object===Object){if(method==='keys'||method==='values'||method==='entries')return Object[method](...args);if(method==='hasOwn')return !!args[0]&&Object.prototype.hasOwnProperty.call(args[0],args[1]);if(method==='fromEntries'){const result=Object.create(null);for(const pair of args[0]||[]){const key=String(pair[0]);if(['__proto__','prototype','constructor'].includes(key))throw new Error('Güvenli olmayan nesne anahtarı');result[key]=pair[1]}return result}if(method==='assign'){const target=args[0];if(!target||typeof target!=='object'||(Object.getPrototypeOf(target)!==null&&Object.getPrototypeOf(target)!==Object.prototype))throw new Error('Object.assign hedefi güvenli nesne olmalı');for(const source of args.slice(1)){if(!source||typeof source!=='object')continue;for(const key of Object.keys(source)){if(['__proto__','prototype','constructor'].includes(key))throw new Error('Güvenli olmayan nesne anahtarı');target[key]=source[key]}}return target}}
   if(bridge)return bridge.invoke(method,args,functions);
   if(Array.isArray(object)){if(method==='includes')return object.includes(...args);if(method==='indexOf')return object.indexOf(...args);if(method==='join')return object.join(...args);if(method==='slice')return object.slice(...args);if(method==='push'){object.push(...args);return object.length}if(method==='pop'){if(args.length)throw new Error('pop parametre kabul etmez');return object.pop()}if(method==='shift')return object.shift();if(method==='unshift')return object.unshift(...args);if(method==='concat')return object.concat(...args);if(method==='lastIndexOf')return object.lastIndexOf(...args);if(method==='fill')return object.fill(...args);if(method==='copyWithin')return object.copyWithin(...args);if(method==='reverse'){object.reverse();return object}if(method==='sort'){if(args.length&&typeof args[0]!=='function')throw new Error('sort karşılaştırıcısı fonksiyon olmalı');object.sort(args[0]?(a,b)=>args[0]([a,b]):undefined);return object}if(method==='splice')return object.splice(...args);if(method==='at')return object.at(...args);if(['find','findIndex','findLast','findLastIndex','filter','map','some','every','forEach','flatMap'].includes(method)){const callback=args[0];if(typeof callback!=='function')throw new Error(method+' bir fonksiyon bekliyor');if(typeof object[method]!=='function')throw new Error('Bu JavaScript ortamı '+method+' metodunu desteklemiyor');const call=(item,index)=>callback(callback.__lumaArity===undefined?[item,index,object]:[item,index,object].slice(0,callback.__lumaArity));return object[method](call)}if(method==='reduce'||method==='reduceRight'){const callback=args[0];if(typeof callback!=='function')throw new Error(method+' bir fonksiyon bekliyor');if(object.length===0&&args.length<2)throw new Error('Boş dizi başlangıç değeri olmadan indirgenemez');let index=method==='reduce'?0:object.length-1;let accumulator=args.length>1?args[1]:object[index];if(args.length===1)index+=method==='reduce'?1:-1;while(method==='reduce'?index<object.length:index>=0){const values=[accumulator,object[index],index,object];accumulator=callback(callback.__lumaArity===undefined?values:values.slice(0,callback.__lumaArity));index+=method==='reduce'?1:-1}return accumulator}if(method==='flat')return object.flat(...args)}
   if(typeof object==='string'){if(method==='includes')return object.includes(...args);if(method==='startsWith')return object.startsWith(...args);if(method==='endsWith')return object.endsWith(...args);if(method==='toUpperCase'){if(args.length)throw new Error('toUpperCase parametre kabul etmez');return object.toUpperCase()}if(method==='toLowerCase'){if(args.length)throw new Error('toLowerCase parametre kabul etmez');return object.toLowerCase()}if(method==='trim'){if(args.length)throw new Error('trim parametre kabul etmez');return object.trim()}if(method==='slice')return object.slice(...args);if(method==='indexOf')return object.indexOf(...args);if(method==='lastIndexOf')return object.lastIndexOf(...args);if(method==='trimStart')return object.trimStart();if(method==='trimEnd')return object.trimEnd();if(method==='substring')return object.substring(...args);if(method==='charAt')return object.charAt(...args);if(method==='split')return object.split(...args);if(method==='replace')return object.replace(...args);if(method==='replaceAll')return object.replaceAll(...args);if(method==='repeat')return object.repeat(...args);if(method==='padStart')return object.padStart(...args);if(method==='padEnd')return object.padEnd(...args)}
  }
  if(node.callee.type==='variable'){
   const name=node.callee.name;
   const builtins=['notify','navigate','log','len','str','num','fetchJson'];
   if(!builtins.includes(name)&&typeof functions[name]!=='function')throw new Error('Bilinmeyen fonksiyon: '+name);
   const args=node.args.map(x=>evaluate(x,env,functions));
   if(name==='notify')return alert(String(args[0]??''));
   if(name==='navigate'){const destination=String(args[0]??'/');if(/^\s*javascript:/i.test(destination))throw new Error('Güvenli olmayan gezinme engellendi');targetNavigate(destination);return}
   if(name==='log'){console.log(...args);return}
   if(name==='len')return args[0]?.length??0;
   if(name==='str')return String(args[0]);
   if(name==='num')return Number(args[0]);
   if(name==='fetchJson')return fetch(String(args[0])).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
   return functions[name](args);
  }
  throw new Error('Bu ifade çağrılabilir değil');
 }
 throw new Error('Desteklenmeyen ifade');
}
async function evaluateAsync(node,env,functions){
 if(node.type==='await')return await evaluateAsync(node.arg,env,functions);
 if(node.type==='unary'){const value=await evaluateAsync(node.arg,env,functions);return node.op==='!'?!value:-Number(value)}
 if(node.type==='conditional'){const test=await evaluateAsync(node.test,env,functions);return test?evaluateAsync(node.yes,env,functions):evaluateAsync(node.no,env,functions)}
 if(node.type==='binary'){const left=await evaluateAsync(node.left,env,functions);if(node.op==='&&')return left&&await evaluateAsync(node.right,env,functions);if(node.op==='||')return left||await evaluateAsync(node.right,env,functions);if(node.op==='??')return left??await evaluateAsync(node.right,env,functions);const right=await evaluateAsync(node.right,env,functions);return evaluate({type:'binary',op:node.op,left:{type:'literal',value:left},right:{type:'literal',value:right}},env,functions)}
 if(node.type==='array'){const values=[];for(const item of node.items)values.push(await evaluateAsync(item,env,functions));return values}
 if(node.type==='object'){const value=Object.create(null);for(const entry of node.entries)value[entry.key]=await evaluateAsync(entry.value,env,functions);return value}
 if(node.type==='call'&&node.callee.type==='variable'){const name=node.callee.name;const args=[];for(const arg of node.args)args.push(await evaluateAsync(arg,env,functions));if(name==='fetchJson'){const response=await fetch(String(args[0]));if(!response.ok)throw new Error('HTTP '+response.status);return response.json()}if(typeof functions[name]==='function')return functions[name](args);if(name==='log'){console.log(...args);return}if(name==='len')return args[0]?.length??0;if(name==='str')return String(args[0]);if(name==='num')return Number(args[0]);throw new Error('Bilinmeyen fonksiyon: '+name)}
 return evaluate(node,env,functions);
}
async function runStatementsAsync(statements,env,functions,ctx,depth=1){
 for(const s of statements){ctx.currentNode=s;if(ctx.debugger)ctx.debugger.hit(s,env,functions);try{
  if(s.type==='style'){const id='luma-style-'+String(ctx.pageName||'page').replace(/[^a-z0-9_-]/gi,'-')+'-'+(s.loc?s.loc.offset:'global');let sheet=ctx.doc.getElementById(id);if(!sheet){sheet=ctx.doc.createElement('style');sheet.id=id;ctx.doc.head.appendChild(sheet)}if(sheet.textContent!==s.css)sheet.textContent=s.css}
  else if(s.type==='throw'){const value=await evaluateAsync(s.value,env,functions);throw new Error(String(value))}
  else if(s.type==='try'){try{await runStatementsAsync(s.body,env,functions,ctx,depth)}catch(error){if(error&&error.__lumaReturn)throw error;if(s.catchName===null)throw error;const local=Object.create(env);local[s.catchName]=error&&error.message?error.message:String(error);await runStatementsAsync(s.catchBody,local,functions,ctx,depth)}finally{if(s.finallyBody.length)await runStatementsAsync(s.finallyBody,env,functions,ctx,depth)}}
  else if(s.type==='declare'){const value=await evaluateAsync(s.value,env,functions);env[s.name]=value;if(s.kind==='const'){if(!env.__lumaConstBindings)Object.defineProperty(env,'__lumaConstBindings',{value:new Set(),enumerable:false});env.__lumaConstBindings.add(s.name)}}
  else if(s.type==='assign'){const target=s.target||{type:'variable',name:s.name};const value=await evaluateAsync(s.value,env,functions);if(target.type==='variable'){let scope=env;while(scope&&!Object.prototype.hasOwnProperty.call(scope,target.name))scope=Object.getPrototypeOf(scope);if(!scope||scope===Object.prototype)throw new Error('Tanımsız değişkene atama: '+target.name);if(scope.__lumaConstBindings&&scope.__lumaConstBindings.has(target.name))throw new Error('const değişkenine yeniden değer atanamaz: '+target.name);scope[target.name]=value}else{const object=evaluate(target.object,env,functions),key=target.type==='member'?target.property:evaluate(target.index,env,functions);if(!object||typeof object!=='object'||['__proto__','prototype','constructor'].includes(String(key)))throw new Error('Güvenli olmayan özellik ataması');object[key]=value}if(ctx.refresh)ctx.refresh()}
  else if(s.type==='if')await runStatementsAsync(await evaluateAsync(s.test,env,functions)?s.yes:s.no,env,functions,ctx,depth);
  else if(s.type==='repeat'){const n=Number(await evaluateAsync(s.count,env,functions));if(!Number.isInteger(n)||n<0||n>1000)throw new Error('repeat sayısı 0 ile 1000 arasında tam sayı olmalı');for(let i=0;i<n;i++){const child=Object.create(env);child.index=i;await runStatementsAsync(s.body,child,functions,ctx,depth)}}
  else if(s.type==='for'){const list=await evaluateAsync(s.list,env,functions);if(!Array.isArray(list)&&typeof list!=='string')throw new Error('for ... in bir dizi veya metin bekliyor');if(list.length>1000)throw new Error('for en fazla 1000 öğe çalıştırabilir');for(let i=0;i<list.length;i++){const child=Object.create(env);child[s.name]=list[i];await runStatementsAsync(s.body,child,functions,ctx)}}
  else if(s.type==='return'){if(depth<1)throw new Error('return yalnızca fonksiyon içinde kullanılabilir');const e=new Error('return');e.__lumaReturn=true;e.value=await evaluateAsync(s.value,env,functions);throw e}
  else if(s.type==='expression'){const value=await evaluateAsync(s.expression,env,functions);if(value&&typeof value.then==='function')await value}
  else if(s.type==='fn'){const parentDepth=depth;functions[s.name]=async(args)=>{if(args.length!==s.args.length)throw new Error(s.name+' fonksiyonu '+s.args.length+' parametre bekliyor; '+args.length+' gönderildi');const local=Object.create(env);s.args.forEach((n,i)=>local[n]=args[i]);try{await runStatementsAsync(s.body,local,functions,ctx,parentDepth+1)}catch(e){if(e&&e.__lumaReturn)return e.value;throw e}};functions[s.name].__lumaArity=s.args.length}
  else throw new Error('Async fonksiyon içinde desteklenmeyen komut: '+s.type);
 }catch(error){if(error&&typeof error==='object'&&!error.lumaLocation&&s.loc)error.lumaLocation={line:s.loc.line,column:s.loc.column,offset:s.loc.offset};throw error}}
}
function createDebugger(){
 const breakpoints=new Set(),trace=[];let onBreakpoint=()=>{},onStep=()=>{};
 const snapshot=(node,env)=>({line:node&&node.loc?node.loc.line:null,column:node&&node.loc?node.loc.column:null,type:node&&node.type||'unknown',variables:Object.keys(env||{}).filter(k=>!k.startsWith('__')).reduce((o,k)=>{const v=env[k];o[k]=v===null||['string','number','boolean'].includes(typeof v)?v:Array.isArray(v)?'[Array '+v.length+']':typeof v==='object'?'[Object]':'['+typeof v+']';return o},{})});
 return {setBreakpoints(lines){breakpoints.clear();for(const line of lines||[])if(Number.isInteger(Number(line))&&Number(line)>0)breakpoints.add(Number(line));},addBreakpoint(line){breakpoints.add(Number(line));},removeBreakpoint(line){breakpoints.delete(Number(line));},onBreakpoint(fn){onBreakpoint=typeof fn==='function'?fn:()=>{};},onStep(fn){onStep=typeof fn==='function'?fn:()=>{};},getTrace(){return trace.slice();},clear(){trace.length=0;},hit(node,env){const frame=snapshot(node,env);trace.push(frame);if(trace.length>500)trace.shift();onStep(frame);if(frame.line&&breakpoints.has(frame.line))onBreakpoint(frame)}};
}
function targetNavigate(destination){if(typeof window!=='undefined')window.location.href=destination}
function runStatements(statements,env,functions,renderContext){for(const s of statements){renderContext.currentNode=s;if(renderContext.debugger)renderContext.debugger.hit(s,env,functions);try{switch(s.type){case 'script':break;case 'style':{const id='luma-style-'+String(renderContext.pageName||'page').replace(/[^a-z0-9_-]/gi,'-')+'-'+(s.loc?s.loc.offset:'global');let sheet=renderContext.doc.getElementById(id);if(!sheet){sheet=renderContext.doc.createElement('style');sheet.id=id;renderContext.doc.head.appendChild(sheet)}if(sheet.textContent!==s.css)sheet.textContent=s.css;break;}case 'title':renderContext.doc.title=String(evaluate(s.value,env,functions))+' · Luma';break;case 'declare':{if(!Object.prototype.hasOwnProperty.call(env,'__lumaDeclarationSites'))Object.defineProperty(env,'__lumaDeclarationSites',{value:new Map(),enumerable:false});const site=s.loc?s.loc.offset:null;if(env.__lumaDeclarationSites.has(s.name)){if(env.__lumaDeclarationSites.get(s.name)!==site)throw new Error('Bu kapsamda değişken zaten tanımlı: '+s.name);break;}env.__lumaDeclarationSites.set(s.name,site);const value=evaluate(s.value,env,functions);env[s.name]=value;if(s.kind==='const'){if(!Object.prototype.hasOwnProperty.call(env,'__lumaConstBindings'))Object.defineProperty(env,'__lumaConstBindings',{value:new Set(),enumerable:false});env.__lumaConstBindings.add(s.name)}break;}case 'assign':{
 if(renderContext.rendering&&!renderContext.inEvent&&!renderContext.functionDepth){if(renderContext.executedAssignments.has(s))break;renderContext.executedAssignments.add(s)}
 const target=s.target||{type:'variable',name:s.name};const value=evaluate(s.value,env,functions);
 if(target.type==='variable'){let scope=env;while(scope&&!Object.prototype.hasOwnProperty.call(scope,target.name))scope=Object.getPrototypeOf(scope);if(!scope||scope===Object.prototype)throw new Error('Tanımsız değişkene atama: '+target.name);if(scope.__lumaConstBindings&&scope.__lumaConstBindings.has(target.name))throw new Error('const değişkenine yeniden değer atanamaz: '+target.name);scope[target.name]=value}
 else{const object=evaluate(target.object,env,functions),key=target.type==='member'?target.property:evaluate(target.index,env,functions);const bridge=object&&typeof object==='object'?LUMA_BRIDGES.get(object):null;if(bridge&&bridge.kind==='node'){const n=bridge.node;if(!['value','checked','disabled','id','className','textContent','href','src'].includes(String(key)))throw new Error('DOM özelliğine yazma izni yok: '+key);if(key==='href'||key==='src')safeUrl(value,key==='href'?'link':'image');else if(key==='checked'||key==='disabled')n[key]=Boolean(value);else n[key]=String(value)}else{if(!object||typeof object!=='object'||(!Array.isArray(object)&&Object.getPrototypeOf(object)!==null&&Object.getPrototypeOf(object)!==Object.prototype))throw new Error('Yalnızca güvenli nesne ve dizilerde özellik güncellenebilir');if(['__proto__','prototype','constructor'].includes(String(key)))throw new Error('Güvenli olmayan özellik adı');if(Array.isArray(object)){const index=Number(key);if(!Number.isInteger(index)||index<0||index>999)throw new Error('Dizi indeksi 0–999 arasında tam sayı olmalı');object[index]=value}else object[key]=value}}
 if(renderContext.refresh&&!renderContext.rendering)renderContext.refresh();break;
}case 'try':{try{runStatements(s.body,env,functions,renderContext)}catch(error){if(error&&error.__lumaReturn)throw error;if(s.catchName===null)throw error;const local=Object.create(env);local[s.catchName]=error&&error.message?error.message:String(error);runStatements(s.catchBody,local,functions,renderContext)}finally{if(s.finallyBody.length)runStatements(s.finallyBody,env,functions,renderContext)}break;}case 'throw':throw new Error(String(evaluate(s.value,env,functions)));case 'if':runStatements(evaluate(s.test,env,functions)?s.yes:s.no,env,functions,renderContext);break;case 'repeat':{let n=Number(evaluate(s.count,env,functions));if(!Number.isInteger(n)||n<0||n>1000)throw new Error('repeat sayısı 0 ile 1000 arasında tam sayı olmalı');for(let i=0;i<n;i++){const child=Object.create(env);child.index=i;const previousPath=renderContext.iterationPath||'';renderContext.iterationPath=previousPath+'/'+(s.loc?s.loc.offset:'repeat')+':'+i;try{runStatements(s.body,child,functions,renderContext)}finally{renderContext.iterationPath=previousPath}}break}case 'for':{const list=evaluate(s.list,env,functions);if(!Array.isArray(list)&&typeof list!=='string')throw new Error('for ... in bir dizi veya metin bekliyor');if(list.length>1000)throw new Error('for en fazla 1000 öğe çalıştırabilir');for(let i=0;i<list.length;i++){const child=Object.create(env);child[s.name]=list[i];const previousPath=renderContext.iterationPath||'';renderContext.iterationPath=previousPath+'/'+(s.loc?s.loc.offset:'for')+':'+i;try{runStatements(s.body,child,functions,renderContext)}finally{renderContext.iterationPath=previousPath}}break}case 'fn':{if(!Object.prototype.hasOwnProperty.call(functions,'__lumaDeclarationSites'))Object.defineProperty(functions,'__lumaDeclarationSites',{value:new Map(),enumerable:false});const site=s.loc?s.loc.offset:null;if(functions.__lumaDeclarationSites.has(s.name)){if(functions.__lumaDeclarationSites.get(s.name)!==site)throw new Error('Fonksiyon zaten tanımlı: '+s.name);break;}functions.__lumaDeclarationSites.set(s.name,site);const invoke=asyncMode=>asyncMode?async(args)=>{if(args.length!==s.args.length)throw new Error(s.name+' fonksiyonu '+s.args.length+' parametre bekliyor; '+args.length+' gönderildi');const local=Object.create(env);s.args.forEach((n,i)=>local[n]=args[i]);const depth=renderContext.functionDepth||0;renderContext.functionDepth=depth+1;try{await runStatementsAsync(s.body,local,functions,renderContext,depth+1)}catch(e){if(e&&e.__lumaReturn)return e.value;throw e}finally{renderContext.functionDepth=depth}}:(args)=>{if(args.length!==s.args.length)throw new Error(s.name+' fonksiyonu '+s.args.length+' parametre bekliyor; '+args.length+' gönderildi');const local=Object.create(env);s.args.forEach((n,i)=>local[n]=args[i]);const depth=renderContext.functionDepth||0;renderContext.functionDepth=depth+1;try{runStatements(s.body,local,functions,renderContext)}catch(e){if(e&&e.__lumaReturn)return e.value;throw e}finally{renderContext.functionDepth=depth}};functions[s.name]=invoke(!!s.async);functions[s.name].__lumaArity=s.args.length;break;}case 'return':{if(!renderContext.functionDepth)throw new Error('return yalnızca fonksiyon içinde kullanılabilir');const e=new Error('return');e.__lumaReturn=true;e.value=evaluate(s.value,env,functions);throw e}case 'expression':{if(s.expression.type==='call'&&renderContext.rendering&&!renderContext.inEvent&&!renderContext.functionDepth){if(renderContext.executedCalls.has(s))break;renderContext.executedCalls.add(s)}const result=evaluate(s.expression,env,functions);if(result&&typeof result.then==='function')result.catch(renderContext.error);if(s.expression.type==='call'&&renderContext.refresh&&!renderContext.rendering&&!renderContext.inEvent)renderContext.refresh();break;}case 'component':renderComponent(s,env,functions,renderContext);break;default:throw new Error('Bilinmeyen komut: '+s.type)}}catch(error){if(error&&typeof error==='object'&&!error.lumaLocation&&s.loc)error.lumaLocation={line:s.loc.line,column:s.loc.column,offset:s.loc.offset};throw error}}}
function safeUrl(value,kind){const raw=String(value??'').trim();if(!raw)return '';if(/^[\u0000-\u0020]*(javascript|vbscript):/i.test(raw))throw new Error('Güvenli olmayan URL engellendi');if(kind==='link'&&/^(data|blob):/i.test(raw))throw new Error('Link için data/blob URL engellendi');if(kind==='image'&&/^data:/i.test(raw)&&!/^data:image\/(png|gif|jpeg|webp);base64,/i.test(raw))throw new Error('Güvenli olmayan görsel URL engellendi');return raw}
function renderComponent(node,env,functions,ctx){
 const doc=ctx.doc;
 const tags={box:'div',text:'p',button:'button',input:'input',image:'img',link:'a',form:'form',div:'div',p:'p',a:'a',img:'img',audio:'audio',track:'track',fieldset:'fieldset',legend:'legend',datalist:'datalist',optgroup:'optgroup',output:'output',canvas:'canvas',header:'header',nav:'nav',main:'main',section:'section',article:'article',aside:'aside',footer:'footer',h1:'h1',h2:'h2',h3:'h3',h4:'h4',h5:'h5',h6:'h6',span:'span',strong:'strong',em:'em',small:'small',ul:'ul',ol:'ol',li:'li',label:'label',textarea:'textarea',select:'select',option:'option',hr:'hr',br:'br',table:'table',thead:'thead',tbody:'tbody',tr:'tr',th:'th',td:'td',details:'details',summary:'summary',figure:'figure',figcaption:'figcaption',address:'address',blockquote:'blockquote',code:'code',pre:'pre',kbd:'kbd',mark:'mark',sub:'sub',sup:'sup',dl:'dl',dt:'dt',dd:'dd',caption:'caption',colgroup:'colgroup',col:'col',progress:'progress',meter:'meter',time:'time',picture:'picture',video:'video',source:'source'};
 const tag=tags[node.tag];
 const key=(ctx.iterationPath||'')+':'+(node.loc?node.loc.offset:String(node));
 let el=ctx.previousNodes.get(key);
 if(el&&el.tagName.toLowerCase()!==tag)el=null;
 if(!el)el=doc.createElement(tag);
 ctx.nextNodes.set(key,el);
 if(node.name)el.id=node.name;else if(el.__lumaHadName)el.removeAttribute('id');
 el.__lumaHadName=!!node.name;
 if(node.tag==='box'){el.style.display='flex';el.style.flexDirection='column';el.style.boxSizing='border-box'}
 if(node.tag==='button'){el.type='button';el.style.cursor='pointer'}
 const labelValue=node.labelExpr?evaluate(node.labelExpr,env,functions):node.label;
 if(node.tag==='input'){el.type=String(node.props.type?evaluate(node.props.type,env,functions):'text');if(labelValue!==null&&labelValue!==undefined)el.placeholder=String(labelValue)}
 else if(node.tag==='image'||node.tag==='img'){el.alt=labelValue||''}
 else{
  if(labelValue!==null&&labelValue!==undefined){
   if(!el.__lumaLabelNode)el.__lumaLabelNode=doc.createTextNode('');
   el.__lumaLabelNode.nodeValue=String(labelValue);
   if(el.__lumaLabelNode.parentNode!==el)el.insertBefore(el.__lumaLabelNode,el.firstChild);
  }else if(el.__lumaLabelNode){el.__lumaLabelNode.remove();el.__lumaLabelNode=null}
 }
 const previousProps=el.__lumaProps||new Set();
 const currentProps=new Set(Object.keys(node.props));
 for(const oldKey of previousProps){
  if(currentProps.has(oldKey))continue;
  if(unitStyle[oldKey])el.style[unitStyle[oldKey]]='';
  else if(['disabled','required','checked','selected','multiple','hidden','controls','loop','muted','autoplay'].includes(oldKey)&&oldKey in el)el[oldKey]=false;
  else if(oldKey==='value')el.value='';
  else if(oldKey==='placeholder')el.placeholder='';
  else if(['role','title','name','for','target','rel','tabindex','tabIndex','autocomplete','method','action','enctype','download','placeholder','alt','colspan','colSpan','rowspan','rowSpan','poster','src','href','type','accept','pattern','min','max','step','rows','cols','wrap','open','scope','headers','cite','datetime','dateTime'].includes(oldKey)||/^(aria|data)[A-Z]/.test(oldKey)){const attr=({tabIndex:'tabindex',colSpan:'colspan',rowSpan:'rowspan',dateTime:'datetime'})[oldKey]||oldKey.replace(/[A-Z]/g,m=>'-'+m.toLowerCase());el.removeAttribute(attr)}
  else if(oldKey==='class')el.className='';
  else if(oldKey==='id'||oldKey==='src'||oldKey==='href'||oldKey==='type')el.removeAttribute(oldKey);
 }
 for(const [k,v] of Object.entries(node.props)){
  let val;
  try{val=evaluate(v,env,functions)}catch(err){if(v.type==='variable')val=v.name;else throw err}
  if(k==='src'){const url=safeUrl(val,'image');if(el.getAttribute('src')!==url)el.setAttribute('src',url)}
  else if(k==='href'){const url=safeUrl(val,'link');if(el.getAttribute('href')!==url)el.setAttribute('href',url)}
  else if(k==='value'&&'value' in el){const value=String(val);if(el.value!==value)el.value=value}
  else if(k==='placeholder'&&'placeholder' in el)el.placeholder=String(val)
  else if(unitStyle[k]){const css=toCssValue(k,val);if(el.style[unitStyle[k]]!==css)el.style[unitStyle[k]]=css}
  else if(k==='id')el.id=String(val);
  else if(k==='type'&&'type' in el)el.type=String(val);
  else if(['disabled','required','checked','selected','multiple','hidden','controls','loop','muted'].includes(k)&&k in el)el[k]=Boolean(val);
  else if(k==='autoPlay'&&'autoplay' in el)el.autoplay=Boolean(val);
  else if(k==='class')el.className=String(val);
  else if(['role','title','name','for','target','rel','tabindex','tabIndex','autocomplete','method','action','enctype','download','placeholder','alt','colspan','colSpan','rowspan','rowSpan','poster','accept','pattern','min','max','step','rows','cols','wrap','open','scope','headers','cite','datetime','dateTime'].includes(k)||/^(aria|data)[A-Z]/.test(k)){
   const attr=({tabIndex:'tabindex',colSpan:'colspan',rowSpan:'rowspan',dateTime:'datetime'})[k]||k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase());
   if(['action','href'].includes(attr))safeUrl(val,'link');
   if(['src','poster'].includes(attr))safeUrl(val,'image');
   if(val===false||val===null||val===undefined)el.removeAttribute(attr);else el.setAttribute(attr,String(val));
  }
 }
 el.__lumaProps=currentProps;
 el.__lumaEventState={node,env,functions,ctx};
 if(!el.__lumaListeners){
  el.__lumaListeners=true;
  el.addEventListener('click',event=>{const s=el.__lumaEventState;if(!s||!s.node.events.onClick)return;const previous=s.ctx.inEvent;s.ctx.inEvent=true;try{const local=Object.create(s.env);local.event=createEventBridge(event,el,s.ctx.root,doc);runStatements(s.node.events.onClick,local,s.functions,s.ctx)}catch(e){s.ctx.error(e)}finally{s.ctx.inEvent=previous}});
  el.addEventListener('input',event=>{const s=el.__lumaEventState;if(!s||!s.node.events.onInput)return;const previous=s.ctx.inEvent;s.ctx.inEvent=true;try{const local=Object.create(s.env);local.value=el.value;local.event=createEventBridge(event,el,s.ctx.root,doc);runStatements(s.node.events.onInput,local,s.functions,s.ctx)}catch(e){s.ctx.error(e)}finally{s.ctx.inEvent=previous}});
  el.addEventListener('submit',e=>{const s=el.__lumaEventState;if(!s||!s.node.events.onSubmit)return;e.preventDefault();const previous=s.ctx.inEvent;s.ctx.inEvent=true;try{const local=Object.create(s.env);local.form=el;local.event=createEventBridge(e,el,s.ctx.root,doc);runStatements(s.node.events.onSubmit,local,s.functions,s.ctx)}catch(err){s.ctx.error(err)}finally{s.ctx.inEvent=previous}});
 }
 const parent=ctx.parent;
 let cursor=ctx.parentCursors.get(parent);
 if(cursor===undefined)cursor=parent.firstChild;
 if(el.parentNode!==parent||el!==cursor)parent.insertBefore(el,cursor||null);
 ctx.parentCursors.set(parent,el.nextSibling);
 const oldParent=ctx.parent;
 ctx.parent=el;
 ctx.parentCursors.set(el,el.__lumaLabelNode?el.__lumaLabelNode.nextSibling:el.firstChild);
 try{runStatements(node.children,env,functions,ctx)}
 finally{
  let stale=ctx.parentCursors.get(el);
  while(stale){const next=stale.nextSibling;if(!stale.__lumaManual)el.removeChild(stale);stale=next}
  ctx.parent=oldParent;
 }
}
function executeLuma(source,targetWindow){
 const ast=typeof source==='string'?compile(source):source;
 const doc=targetWindow.document;
 const root=doc.getElementById('app');
 if(!root)throw new Error('HTML içinde #app kökü bulunamadı');
 doc.querySelectorAll('style[id^="luma-style-"]').forEach(sheet=>sheet.remove());
 doc.querySelectorAll('script[data-luma-generated]').forEach(script=>script.remove());
 root.replaceChildren();
 const style=doc.createElement('style');
 style.textContent='body{margin:0;padding:24px;background:#0d0d12;color:#f5f3ff;font:15px system-ui}#app{width:100%;max-width:760px;margin:auto}.luma-error{white-space:pre-wrap;background:#351820;color:#ffd9df;padding:16px;border-radius:12px}button,input{font:inherit;padding:10px;border-radius:8px}';
 if(!doc.getElementById('luma-runtime-style')){style.id='luma-runtime-style';doc.head.appendChild(style)}
 const page=ast.pages[0];
 const env=Object.create(null),functions=Object.create(null);env.dom=createDomApi(doc,root);
 const ctx={
  doc,parent:root,root,pageName:page.name,debugger:createDebugger(),error:e=>{
   console.error(e);
   const loc=e&&e.lumaLocation;
   const message=(e&&e.message||String(e))+(loc?'\\nSatır '+loc.line+', sütun '+loc.column:'');
   root.replaceChildren();
   const panel=doc.createElement('pre');
   panel.className='luma-error';
   panel.setAttribute('role','alert');
   panel.textContent='Luma çalışma hatası: '+message;
   root.appendChild(panel);
  },refresh:null,currentNode:null,
  previousNodes:new Map(),nextNodes:new Map(),parentCursors:new WeakMap(),rendering:false,inEvent:false,executedAssignments:new WeakSet(),executedCalls:new WeakSet()
 };
 const render=()=>{
  ctx.previousNodes=ctx.nextNodes;
  ctx.nextNodes=new Map();
  ctx.parentCursors=new WeakMap();
  ctx.parent=root;
  ctx.parentCursors.set(root,root.firstChild);
  ctx.rendering=true;
  try{runStatements(page.body,env,functions,ctx)}
  catch(e){if(!e.__lumaReturn)throw e}
  finally{ctx.rendering=false}
  let stale=ctx.parentCursors.get(root);
  while(stale){const next=stale.nextSibling;if(!stale.__lumaManual)root.removeChild(stale);stale=next}
 };
 ctx.refresh=()=>{
  if(ctx.refreshQueued)return;
  ctx.refreshQueued=true;
  queueMicrotask(()=>{ctx.refreshQueued=false;try{render()}catch(e){ctx.error(e)}});
 };
 render();
 for(const block of page.body.filter(statement=>statement.type==='script')){
  const script=doc.createElement('script');
  script.setAttribute('data-luma-generated','');
  if(block.module)script.type='module';
  script.textContent=block.code+String.fromCharCode(10)+'//# sourceURL=luma-'+String(page.name).replace(/[^a-z0-9_-]/gi,'-')+'.js';
  doc.body.appendChild(script);
 }
 targetWindow.LumaDebugger=ctx.debugger;
 return page.name;
}
function mountProject(entrySource,files,targetWindow,entryPath='main.luma'){
 const project=files||{},visiting=new Set(),moduleExports=new Map(),exported=[];
 const normalize=(base,path)=>{const parts=(base?base.split('/').slice(0,-1):[]).concat(String(path).split('/'));const out=[];for(const p of parts){if(!p||p==='.')continue;if(p==='..')out.pop();else out.push(p)}return out.join('/')};
 const findFile=path=>{if(Object.prototype.hasOwnProperty.call(project,path))return project[path];const base=path.split('/').pop();if(Object.prototype.hasOwnProperty.call(project,base))return project[base];throw new Error('LUMA modülü bulunamadı: '+path)};
 const visit=(source,path)=>{const ast=compile(source);for(const item of ast.imports||[]){const resolved=normalize(path,item.path);if(visiting.has(resolved))throw new Error('Döngüsel modül bağımlılığı: '+resolved);let available=moduleExports.get(resolved);if(!available){visiting.add(resolved);const moduleAst=visit(findFile(resolved),resolved);visiting.delete(resolved);available=[];for(const page of moduleAst.pages)for(const statement of page.body)if(statement.exported)available.push(statement);moduleExports.set(resolved,available)}for(const name of item.names||[]){const found=available.find(s=>s.name===name);if(!found)throw new Error(resolved+' modülünde dışa aktarılan isim yok: '+name);if(exported.some(s=>s.name===found.name))throw new Error('Aynı isim birden fazla kez içe aktarılamaz: '+found.name);exported.push(found)}}return ast};
 const entry=visit(entrySource,String(entryPath||'main.luma'));const page=entry.pages[0];if(!page)throw new Error('Giriş LUMA dosyasında page bulunamadı');return executeLuma({type:'program',pages:[{...page,body:[...exported,...page.body]}]},targetWindow);
}
function createState(initial={},onChange=()=>{}){if(!initial||typeof initial!=='object'||Array.isArray(initial))throw new TypeError('state başlangıcı bir nesne olmalı');const proxy=new Proxy({...initial},{set(target,key,value){const old=target[key];if(Object.is(old,value))return true;target[key]=value;onChange({key, value, old, state:proxy});return true},deleteProperty(target,key){if(!(key in target))return true;const old=target[key];delete target[key];onChange({key, value:undefined, old, state:proxy});return true}});return proxy;}
const LumaRuntime={lex, Parser, compile, evaluate, mount:executeLuma, mountProject, createState, createDebugger, version:"1.5.0"};
if(typeof window!=="undefined")window.LumaRuntime=LumaRuntime;
if(typeof module!=="undefined"&&module.exports)module.exports=LumaRuntime;
