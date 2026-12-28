/* Luma Studio Pro: project explorer, diagnostics, live preview and editor shortcuts. */
(()=>{
'use strict';
const byId=id=>document.getElementById(id);
const editor=byId('code');
if(!editor||!byId('tabs')||!window.LumaRuntime)return;
const main=document.querySelector('main.main');
if(!main||document.querySelector('.ide-workspace'))return;
const workspace=document.createElement('div');workspace.className='ide-workspace';
const explorer=document.createElement('aside');explorer.className='ide-explorer';explorer.innerHTML='<div class="ide-panel-title"><span>EXPLORER</span><span>PROJECT</span></div><div class="ide-file-list" id="ideFiles"></div><div class="ide-explorer-actions"><button class="ide-mini" id="ideNew">＋ Yeni dosya</button><button class="ide-mini" id="ideDelete">Sil</button></div>';
const center=document.createElement('section');center.className='ide-center';
const preview=document.createElement('aside');preview.className='ide-preview';preview.innerHTML='<div class="ide-panel-title"><span>LIVE PREVIEW</span><button class="ide-mini" id="ideRefresh" style="flex:0">Yenile</button></div><div class="ide-preview-content"><iframe class="ide-preview-frame" id="ideFrame" title="Luma canlı önizleme" sandbox="allow-scripts allow-forms allow-modals"></iframe></div><div class="ide-console" id="ideConsole" aria-live="polite">LUMA Studio hazır. Çalıştırma çıktıları burada görünür.</div><div class="ide-diagnostics" id="ideDiagnostics">Tanılama bekleniyor…</div><div class="ide-command-hint">Ctrl + Enter: Çalıştır · Ctrl + S: Kaydet · Ctrl + Space: Tamamlama</div>';
main.parentNode.insertBefore(workspace,main);workspace.append(explorer,center,preview);center.append(main);
const head=document.querySelector('.editorhead');
if(head){const tools=document.createElement('div');tools.className='ide-toolbar';tools.innerHTML='<button id="ideFormat" title="Girintileri düzenle">Biçimle</button><button id="ideBreakpoint" title="İmleç satırına kesme noktası ekle">● Kesme noktası</button><button id="ideRun" class="primary">▶ Çalıştır</button>';head.append(tools)}
const filesEl=byId('ideFiles'),diagnostics=byId('ideDiagnostics'),consoleEl=byId('ideConsole'),frame=byId('ideFrame');
const words=['script','page','title','box','text','button','input','image','link','form','let','const','if','else','repeat','for','in','fn','async','await','return','import','export','from','onClick','onInput','onSubmit','notify','navigate','log','fetchJson','dom','Object','JSON','Math','map','filter','reduce','find','forEach','true','false','null'];
let completion=null,diagnosticTimer=0,previewTimer=0;const breakpoints=new Set();
window.addEventListener('message',e=>{if(e.source!==frame.contentWindow||!e.data)return;if(e.data.type==='luma-preview-ready'){window.__lumaPreviewText=e.data.text||'';if(breakpoints.size)frame.contentWindow.postMessage({type:'luma-set-breakpoints',lines:[...breakpoints]},'*');}if(e.data.type==='luma-debug-breakpoint'){const f=e.data.frame||{};log('Breakpoint satır '+f.line+' · '+f.type,'warn')}});
function log(message,kind='info'){const line=document.createElement('div');line.className=kind;line.textContent='› '+message;consoleEl.prepend(line);while(consoleEl.children.length>80)consoleEl.lastChild.remove()}
function refreshFiles(){filesEl.replaceChildren();Object.keys(files).sort((a,b)=>a.localeCompare(b,'tr')).forEach(name=>{const b=document.createElement('button');b.className='ide-file'+(name===active?' active':'');b.textContent='◇ '+name;b.type='button';b.addEventListener('click',()=>{if(name!==active){activate(name);refreshFiles();validate()}});filesEl.append(b)})}
function fileType(name=active){return String(name).split('.').pop().toLowerCase()}
function validate(){
 try{
  const ext=fileType(),source=editor.value;
  if(ext==='luma')LumaRuntime.compile(source);
  else if(ext==='json')JSON.parse(source);
  else if(ext==='js')new Function(source);
  else if(ext==='css'){if(typeof CSSStyleSheet!=='undefined'){const sheet=new CSSStyleSheet();sheet.replaceSync(source)}}
  else if(ext==='html'){if(!/<html|<body|<head|<main|<div|<section|<h[1-6]|<!doctype/i.test(source))throw new Error('HTML içinde tanınan bir belge veya eleman bulunamadı')}
  else throw new Error('Desteklenmeyen dosya türü: .'+ext);
  diagnostics.className='ide-diagnostics ok';diagnostics.textContent='✓ '+ext.toUpperCase()+' denetimi geçti · '+source.split('\n').length+' satır';return true;
 }catch(e){diagnostics.className='ide-diagnostics error';diagnostics.textContent='Hata: '+String(e.message||e);return false}
}
function saveProject(){files[active]=editor.value;try{localStorage.setItem('luma-studio-files',JSON.stringify(files));log('Proje tarayıcıya kaydedildi.','ok');byId('status').textContent='Kaydedildi · '+active}catch(e){log('Kayıt başarısız: '+e.message,'err')}}
async function renderPreview(){
 files[active]=editor.value;
 if(!validate()){log('Önizleme durduruldu: önce sözdizimi hatalarını düzelt.','err');return}
 try{
  const ext=fileType(),source=editor.value;
  if(ext==='luma'){
   const response=await fetch('./luma-runtime.js',{cache:'no-cache'});
   if(!response.ok)throw new Error('Runtime yüklenemedi: HTTP '+response.status);
   const runtime=await response.text();
   const safeRuntime=runtime.replace(/<\/script/gi,'<\\/script');
   const encoded=JSON.stringify(source).replace(/</g,'\\u003c');const encodedFiles=JSON.stringify(window.LumaStudioAPI.getFiles()).replace(/</g,'\\u003c');
   frame.srcdoc='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:18px;background:#0d0d12;color:#f5f3ff;font:15px system-ui}#app{max-width:760px;margin:auto}</style></head><body><main id="app"></main><script>'+safeRuntime+';LumaRuntime.mountProject('+encoded+', '+encodedFiles+', window, '+JSON.stringify(active)+');if(window.LumaDebugger){window.LumaDebugger.onBreakpoint(frame=>window.parent.postMessage({type:"luma-debug-breakpoint",frame},"*"));window.addEventListener("message",event=>{if(event.data&&event.data.type==="luma-set-breakpoints")window.LumaDebugger.setBreakpoints(event.data.lines||[])});}window.parent.postMessage({type:"luma-preview-ready",text:document.body.innerText},"*");<\/script></body></html>';
  }else{
   const all=window.LumaStudioAPI.getFiles();
   let html='';
   if(ext==='html'){
    html=source;
    html=html.replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi,(tag,href)=>{
      const name=href.split('/').pop().split(/[?#]/)[0];
      return /\.css$/i.test(name)&&all[name]!==undefined?'<style>'+all[name]+'</style>':tag;
    });
    html=html.replace(/<script\b([^>]*?)src=["']([^"']+)["']([^>]*)><\/script>/gi,(tag,before,src,after)=>{
      const name=src.split('/').pop().split(/[?#]/)[0];
      return /\.js$/i.test(name)&&all[name]!==undefined?'<script>'+all[name].replace(/<\/script/gi,'<\\/script')+'<\/script>':tag;
    });
    if(!/<meta[^>]+name=["']viewport/i.test(html))html=html.replace(/<head([^>]*)>/i,'<head$1><meta name="viewport" content="width=device-width,initial-scale=1">');
   }else if(ext==='css'){
    html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px system-ui;padding:24px;background:#f5f5f7;color:#20202a}'+source+'</style></head><body><main class="demo-card"><h1>CSS Önizleme</h1><p>Stil dosyan burada uygulanıyor.</p><button>Örnek buton</button></main></body></html>';
   }else if(ext==='js'){
    html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="app"><h1>JavaScript Önizleme</h1><p id="result">Kod çalıştırılıyor…</p><div id="hello">Preview target</div></main><script>'+source.replace(/<\/script/gi,'<\\/script')+'<\/script></body></html>';
   }else{
    html='<!doctype html><html><head><meta charset="utf-8"></head><body><pre id="out"></pre><script>document.getElementById("out").textContent='+JSON.stringify(source)+'<\/script></body></html>';
   }
   frame.srcdoc=html;
  }
  log('Önizleme yenilendi: '+active,'ok');
 }catch(e){log('Önizleme açılamadı: '+e.message,'err')}
}
function schedulePreview(){clearTimeout(previewTimer);previewTimer=setTimeout(renderPreview,650)}
function formatCode(){const lines=editor.value.replace(/\r/g,'').split('\n');let depth=0;const formatted=lines.map(raw=>{const line=raw.trim();if(!line)return '';if(/^[}\]]/.test(line))depth=Math.max(0,depth-1);const result='  '.repeat(depth)+line;if(/[\[{]\s*$/.test(line)&&!/[}\]]/.test(line.slice(-1)))depth++;return result}).join('\n');editor.value=formatted;files[active]=formatted;editor.dispatchEvent(new Event('input',{bubbles:true}));log('Girintiler düzenlendi.','ok')}
function closeCompletion(){if(completion){completion.remove();completion=null}}
function showCompletion(){closeCompletion();const pos=editor.selectionStart;const before=editor.value.slice(0,pos);const match=before.match(/[A-Za-z_][\w]*$/);const prefix=match?match[0]:'';const choices=words.filter(w=>w.toLowerCase().startsWith(prefix.toLowerCase())&&w!==prefix).slice(0,9);if(!choices.length)return;completion=document.createElement('div');completion.className='ide-complete';const rect=editor.getBoundingClientRect();completion.style.left=Math.min(rect.left+editor.clientWidth-210,window.innerWidth-205)+'px';completion.style.top=Math.min(rect.top+Math.min(editor.clientHeight-20,Math.max(25,(editor.value.slice(0,pos).split('\n').length)*22)),window.innerHeight-225)+'px';choices.forEach(word=>{const b=document.createElement('button');b.type='button';b.textContent=word;b.addEventListener('mousedown',e=>{e.preventDefault();const start=pos-prefix.length;editor.setRangeText(word,start,pos,'end');editor.dispatchEvent(new Event('input',{bubbles:true}));closeCompletion();editor.focus()});completion.append(b)});document.body.append(completion)}
editor.addEventListener('input',()=>{files[active]=editor.value;clearTimeout(diagnosticTimer);diagnosticTimer=setTimeout(validate,250);schedulePreview();refreshFiles();});
editor.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();renderPreview();return}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveProject();return}
 if(e.ctrlKey&&e.code==='Space'){e.preventDefault();showCompletion();return}
 if(e.key==='Escape'){closeCompletion();return}
 if(e.key==='Tab'){e.preventDefault();const start=editor.selectionStart,end=editor.selectionEnd;editor.setRangeText('  ',start,end,'end');editor.dispatchEvent(new Event('input',{bubbles:true}));return}
 const pairs={'{':'}','[':']','(':')','"':'"'};if(pairs[e.key]&&editor.selectionStart===editor.selectionEnd){const p=editor.selectionStart;editor.setRangeText(e.key+pairs[e.key],p,p,'end');editor.setSelectionRange(p+1,p+1);editor.dispatchEvent(new Event('input',{bubbles:true}));e.preventDefault()}
});
document.addEventListener('click',e=>{if(completion&&!completion.contains(e.target))closeCompletion()});
byId('ideBreakpoint').addEventListener('click',()=>{const line=editor.value.slice(0,editor.selectionStart).split('\n').length;if(breakpoints.has(line)){breakpoints.delete(line);log('Kesme noktası kaldırıldı: satır '+line,'info')}else{breakpoints.add(line);log('Kesme noktası eklendi: satır '+line,'ok')}frame.contentWindow.postMessage({type:'luma-set-breakpoints',lines:[...breakpoints]},'*')});byId('ideRun').addEventListener('click',renderPreview);byId('ideRefresh').addEventListener('click',renderPreview);byId('ideFormat').addEventListener('click',formatCode);byId('ideNew').addEventListener('click',()=>byId('addBtn').click());byId('ideDelete').addEventListener('click',()=>{if(Object.keys(files).length<=1){log('Projede en az bir dosya kalmalı.','err');return}if(!confirm(active+' dosyası silinsin mi?'))return;delete files[active];const next=Object.keys(files)[0];const tab=document.querySelector('.tab[data-file="'+CSS.escape(active)+'"]');if(tab)tab.remove();activate(next);refreshFiles();saveProject();validate();renderPreview()});
const oldActivate=window.activate; // existing tab handlers remain authoritative
byId('tabs').addEventListener('click',()=>setTimeout(()=>{refreshFiles();validate()},0));
byId('runBtn').addEventListener('click',()=>setTimeout(renderPreview,0));
window.addEventListener('beforeunload',()=>{try{files[active]=editor.value;localStorage.setItem('luma-studio-files',JSON.stringify(files))}catch(e){}});
window.LumaStudioAPI={refreshFiles,validate,renderPreview,saveProject,getFiles:()=>files,getActive:()=>active};
refreshFiles();validate();renderPreview();
})();
