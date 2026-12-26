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
if(head){const tools=document.createElement('div');tools.className='ide-toolbar';tools.innerHTML='<button id="ideFormat" title="Girintileri düzenle">Biçimle</button><button id="ideRun" class="primary">▶ Çalıştır</button>';head.append(tools)}
const filesEl=byId('ideFiles'),diagnostics=byId('ideDiagnostics'),consoleEl=byId('ideConsole'),frame=byId('ideFrame');
const words=['page','title','box','text','button','input','image','link','form','let','const','if','else','repeat','for','in','fn','return','onClick','onInput','onSubmit','notify','navigate','log','fetchJson','Math','true','false','null'];
let completion=null,diagnosticTimer=0,previewTimer=0;
window.addEventListener('message',e=>{if(e.source===frame.contentWindow&&e.data&&e.data.type==='luma-preview-ready'){window.__lumaPreviewText=e.data.text||''}});
function log(message,kind='info'){const line=document.createElement('div');line.className=kind;line.textContent='› '+message;consoleEl.prepend(line);while(consoleEl.children.length>80)consoleEl.lastChild.remove()}
function refreshFiles(){filesEl.replaceChildren();Object.keys(files).sort((a,b)=>a.localeCompare(b,'tr')).forEach(name=>{const b=document.createElement('button');b.className='ide-file'+(name===active?' active':'');b.textContent='◇ '+name;b.type='button';b.addEventListener('click',()=>{if(name!==active){activate(name);refreshFiles();validate()}});filesEl.append(b)})}
function validate(){try{LumaRuntime.compile(editor.value);diagnostics.className='ide-diagnostics ok';diagnostics.textContent='✓ Sözdizimi doğru · '+editor.value.split('\n').length+' satır';return true}catch(e){diagnostics.className='ide-diagnostics error';diagnostics.textContent='Hata: '+String(e.message||e);return false}}
function saveProject(){files[active]=editor.value;try{localStorage.setItem('luma-studio-files',JSON.stringify(files));log('Proje tarayıcıya kaydedildi.','ok');byId('status').textContent='Kaydedildi · '+active}catch(e){log('Kayıt başarısız: '+e.message,'err')}}
async function renderPreview(){files[active]=editor.value;if(!validate()){log('Önizleme durduruldu: önce sözdizimi hatalarını düzelt.','err');return}try{const response=await fetch('./luma-runtime.js',{cache:'no-cache'});if(!response.ok)throw new Error('Runtime yüklenemedi: HTTP '+response.status);const runtime=await response.text();const source=JSON.stringify(editor.value).replace(/</g,'\\u003c');const safeRuntime=runtime.replace(/<\/script/gi,'<\\/script');frame.srcdoc='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:18px;background:#0d0d12;color:#f5f3ff;font:15px system-ui}#app{max-width:760px;margin:auto}</style></head><body><main id="app"></main><script>'+safeRuntime+';LumaRuntime.mount('+source+',window);window.parent.postMessage({type:"luma-preview-ready",text:document.body.innerText},"*");<\/script></body></html>';log('Önizleme yenilendi: '+active,'ok')}catch(e){log('Önizleme açılamadı: '+e.message,'err')}}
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
byId('ideRun').addEventListener('click',renderPreview);byId('ideRefresh').addEventListener('click',renderPreview);byId('ideFormat').addEventListener('click',formatCode);byId('ideNew').addEventListener('click',()=>byId('addBtn').click());byId('ideDelete').addEventListener('click',()=>{if(Object.keys(files).length<=1){log('Projede en az bir dosya kalmalı.','err');return}if(!confirm(active+' dosyası silinsin mi?'))return;delete files[active];const next=Object.keys(files)[0];const tab=document.querySelector('.tab[data-file="'+CSS.escape(active)+'"]');if(tab)tab.remove();activate(next);refreshFiles();saveProject();validate();renderPreview()});
const oldActivate=window.activate; // existing tab handlers remain authoritative
byId('tabs').addEventListener('click',()=>setTimeout(()=>{refreshFiles();validate()},0));
byId('runBtn').addEventListener('click',()=>setTimeout(renderPreview,0));
window.addEventListener('beforeunload',()=>{try{files[active]=editor.value;localStorage.setItem('luma-studio-files',JSON.stringify(files))}catch(e){}});

/* Command palette: discover and run common editor actions without leaving the keyboard. */
const commandItems=[
 {name:'Çalıştır ve önizle',hint:'Ctrl + Enter',run:()=>renderPreview()},
 {name:'Projeyi kaydet',hint:'Ctrl + S',run:()=>saveProject()},
 {name:'Kodu biçimlendir',hint:'',run:()=>formatCode()},
 {name:'Yeni dosya oluştur',hint:'',run:()=>byId('addBtn').click()},
 {name:'Seçili dosyayı sil',hint:'',run:()=>byId('ideDelete').click()},
 {name:'Önizlemeyi göster / gizle',hint:'',run:()=>workspace.classList.toggle('preview-hidden')}
];
let palette=null;
function closePalette(){if(palette){palette.remove();palette=null}}
function openPalette(){
 closePalette();
 const backdrop=document.createElement('div');backdrop.className='ide-command-palette-backdrop';
 const panel=document.createElement('section');panel.className='ide-command-palette';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Komut paleti');
 const search=document.createElement('input');search.type='search';search.placeholder='Komut ara…';search.setAttribute('aria-label','Komut ara');
 const list=document.createElement('div');list.className='ide-command-palette-list';panel.append(search,list);backdrop.append(panel);document.body.append(backdrop);palette=backdrop;
 function draw(){
  const q=search.value.trim().toLocaleLowerCase('tr');
  const filtered=commandItems.filter(item=>item.name.toLocaleLowerCase('tr').includes(q));
  list.replaceChildren();
  if(!filtered.length){const empty=document.createElement('div');empty.className='ide-command-empty';empty.textContent='Eşleşen komut bulunamadı.';list.append(empty);return}
  filtered.forEach(item=>{const button=document.createElement('button');button.type='button';const name=document.createElement('span');name.textContent=item.name;const hint=document.createElement('span');hint.textContent=item.hint;button.append(name,hint);button.addEventListener('click',()=>{closePalette();item.run()});list.append(button)});
 }
 search.addEventListener('input',draw);
 backdrop.addEventListener('mousedown',event=>{if(event.target===backdrop)closePalette()});
 search.addEventListener('keydown',event=>{if(event.key==='Escape'){closePalette();editor.focus()}if(event.key==='Enter'){const first=list.querySelector('button');if(first)first.click()}});
 draw();search.focus();
}
document.addEventListener('keydown',event=>{
 if((event.ctrlKey||event.metaKey)&&event.shiftKey&&event.key.toLowerCase()==='p'){event.preventDefault();openPalette();return}
 if(event.key==='Escape'&&palette){closePalette();editor.focus()}
});

refreshFiles();validate();renderPreview();
})();
