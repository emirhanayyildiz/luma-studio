/* Luma Studio IDE enhancements — vanilla HTML/CSS/JS, no framework. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const editor = $('code');
  if (!editor || !$('ideFiles')) return;

  const wrap = editor.parentElement;
  const syntax = document.createElement('pre');
  syntax.id = 'ideSyntax';
  syntax.setAttribute('aria-hidden', 'true');
  wrap.insertBefore(syntax, editor);

  const status = document.createElement('div');
  status.className = 'ide-statusbar';
  status.innerHTML = '<span id="ideCursor">Ln 1, Col 1</span><span id="ideLanguage">LUMA · UTF-8</span><span id="ideSaved">● Yerel proje</span>';
  document.querySelector('.ide-center').append(status);

  const tools = document.querySelector('.ide-toolbar');
  if (tools) {
    const add = (id, label, title) => {
      if ($(id)) return;
      const b = document.createElement('button');
      b.id = id; b.type = 'button'; b.textContent = label; b.title = title || label;
      tools.insertBefore(b, tools.firstChild);
    };
    add('ideFind', '⌕ Bul', 'Dosyada bul ve değiştir');
    add('ideRename', 'Adlandır', 'Aktif dosyayı yeniden adlandır');
    add('ideProjectExport', 'Proje ⇩', 'Tüm proje dosyalarını JSON olarak dışa aktar');
    add('ideProjectImport', 'Proje ⇧', 'proje yedeğini içe aktar');
  }

  const projectInput = document.createElement('input');
  projectInput.type = 'file'; projectInput.accept = 'application/json,.lumaproject';
  projectInput.hidden = true; projectInput.id = 'ideProjectFile';
  document.body.append(projectInput);

  const search = document.createElement('section');
  search.className = 'ide-search-panel';
  search.id = 'ideSearchPanel';
  search.hidden = true;
  search.innerHTML = '<div class="ide-search-row"><input id="ideFindInput" type="search" placeholder="Bul..." aria-label="Bul"><input id="ideReplaceInput" type="text" placeholder="Şununla değiştir" aria-label="Şununla değiştir"><button id="ideFindNext">Sonraki</button><button id="ideReplace">Değiştir</button><button id="ideReplaceAll">Tümünü değiştir</button><button id="ideSearchClose" aria-label="Kapat">×</button></div><div id="ideSearchResult" role="status"></div>';
  document.querySelector('.ide-center').insertBefore(search, document.querySelector('.ide-center .main'));

  const palette = document.createElement('div');
  palette.className = 'ide-palette-backdrop';
  palette.id = 'idePalette';
  palette.hidden = true;
  palette.innerHTML = '<section class="ide-palette" role="dialog" aria-modal="true" aria-label="Komut paleti"><input id="ideCommandInput" placeholder="Komut ara..." autocomplete="off"><div id="ideCommandList"></div><small>↑ ↓ gezin · Enter çalıştır · Esc kapat</small></section>';
  document.body.append(palette);

  const keywords = new Set(['page','title','box','text','button','input','image','link','form','let','const','if','else','repeat','for','in','fn','return','onClick','onInput','onSubmit','function','class','new','import','export','from','async','await','var','while','try','catch','throw','switch','case','break','continue','this','typeof','true','false','null','undefined']);
  const builtins = new Set(['notify','navigate','log','fetchJson','Math','Object','JSON','dom','len','str','num','true','false','null']);
  function escapeHtml(s) { return s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
  function highlight(source) {
    const ext = typeof active === 'string' ? active.split('.').pop().toLowerCase() : 'luma';
    let pattern;
    if (ext === 'html') pattern = /<!--[\s\S]*?-->|<\/?[A-Za-z][^>]*>|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g;
    else if (ext === 'css') pattern = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[0-9a-fA-F]{3,8}\b|\b[\w-]+(?=\s*:)|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw)?\b/g;
    else if (ext === 'js' || ext === 'mjs') pattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\x60(?:\\.|[^\x60\\])*\x60|\b(?:function|class|new|return|import|export|from|async|await|const|let|var|if|else|for|while|try|catch|throw|switch|case|break|continue|this|typeof|true|false|null|undefined)\b|\b(?:console|document|window|Math|Array|Object|Promise|fetch)\b|\b\d+(?:\.\d+)?\b/g;
    else pattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[\w-]+|\b(?:page|title|box|text|button|input|image|link|form|let|const|if|else|repeat|for|in|fn|return|onClick|onInput|onSubmit)\b|\b(?:notify|navigate|log|fetchJson|Math|Object|JSON|dom|map|filter|reduce|find|forEach|len|str|num|true|false|null)\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw)?\b/g;
    let out = '', last = 0, match;
    while ((match = pattern.exec(source))) {
      out += escapeHtml(source.slice(last, match.index));
      const token = match[0];
      const cls = token.startsWith('//') || token.startsWith('/*') || token.startsWith('<!--') ? 'comment' :
        token[0] === '"' || token[0] === "'" || token.charCodeAt(0) === 96 ? 'string' :
        token[0] === '#' ? 'color' :
        /^\d/.test(token) ? 'number' :
        ext === 'html' || ext === 'css' ? 'keyword' :
        keywords.has(token) ? 'keyword' : 'builtin';
      out += '<span class="tok-' + cls + '">' + escapeHtml(token) + '</span>';
      last = pattern.lastIndex;
    }
    out += escapeHtml(source.slice(last));
    return out + (source.endsWith('\n') ? ' ' : '');
  }
  function updateHighlight() {
    syntax.innerHTML = highlight(editor.value);
    syntax.scrollTop = editor.scrollTop;
    syntax.scrollLeft = editor.scrollLeft;
    const gutter = $('gutter');
    if (gutter) gutter.scrollTop = editor.scrollTop;
  }
  function updateCursor() {
    const before = editor.value.slice(0, editor.selectionStart);
    const line = before.split('\n').length;
    const col = before.length - before.lastIndexOf('\n');
    const cursor = $('ideCursor');
    if (cursor) cursor.textContent = 'Ln ' + line + ', Col ' + col;
    const language = $('ideLanguage');
    if (language) language.textContent = (typeof active === 'string' ? active.split('.').pop().toUpperCase() : 'LUMA') + ' · UTF-8';
  }
  function persist() {
    try {
      if (typeof files !== 'undefined' && typeof active !== 'undefined') {
        files[active] = editor.value;
        localStorage.setItem('luma-studio-files', JSON.stringify(files));
      }
      const saved = $('ideSaved');
      if (saved) saved.textContent = '● Kaydedildi';
    } catch (e) {
      const saved = $('ideSaved');
      if (saved) saved.textContent = '● Depolama dolu';
    }
  }
  let saveTimer = 0;
  function scheduleSave() {
    const saved = $('ideSaved');
    if (saved) saved.textContent = '● Kaydediliyor…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 500);
  }

  editor.addEventListener('input', () => { updateHighlight(); updateCursor(); scheduleSave(); });
  editor.addEventListener('scroll', updateHighlight, {passive:true});
  ['click','keyup','select'].forEach(type => editor.addEventListener(type, updateCursor));
  updateHighlight(); updateCursor();

  // Enter keeps the current indentation and adds one level after an opening block.
  editor.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    const start = editor.selectionStart, end = editor.selectionEnd;
    const lineStart = editor.value.lastIndexOf('\n', start - 1) + 1;
    const line = editor.value.slice(lineStart, start);
    const indent = (line.match(/^\s*/) || [''])[0];
    const extra = /[\[{]\s*$/.test(line.trimEnd()) ? '  ' : '';
    e.preventDefault();
    editor.setRangeText('\n' + indent + extra, start, end, 'end');
    editor.dispatchEvent(new Event('input', {bubbles:true}));
  });

  function openSearch() {
    search.hidden = false;
    $('ideFindInput').focus();
    $('ideFindInput').select();
  }
  function closeSearch() { search.hidden = true; editor.focus(); }
  function findNext() {
    const q = $('ideFindInput').value;
    if (!q) return;
    const start = editor.selectionEnd;
    let at = editor.value.indexOf(q, start);
    if (at < 0) at = editor.value.indexOf(q, 0);
    if (at < 0) { $('ideSearchResult').textContent = 'Eşleşme bulunamadı.'; return; }
    editor.focus(); editor.setSelectionRange(at, at + q.length);
    $('ideSearchResult').textContent = 'Bulundu · karakter ' + (at + 1);
  }
  $('ideFind').addEventListener('click', openSearch);
  $('ideSearchClose').addEventListener('click', closeSearch);
  $('ideFindNext').addEventListener('click', findNext);
  $('ideFindInput').addEventListener('keydown', e => { if (e.key === 'Enter') findNext(); if (e.key === 'Escape') closeSearch(); });
  $('ideReplace').addEventListener('click', () => {
    const q = $('ideFindInput').value, replacement = $('ideReplaceInput').value;
    if (!q) return;
    const a = editor.selectionStart, b = editor.selectionEnd;
    if (editor.value.slice(a,b) === q) {
      editor.setRangeText(replacement, a, b, 'end');
      editor.dispatchEvent(new Event('input', {bubbles:true}));
    } else findNext();
  });
  $('ideReplaceAll').addEventListener('click', () => {
    const q = $('ideFindInput').value;
    if (!q) return;
    const before = editor.value;
    const count = before.split(q).length - 1;
    if (!count) { $('ideSearchResult').textContent = 'Eşleşme bulunamadı.'; return; }
    editor.value = before.split(q).join($('ideReplaceInput').value);
    editor.dispatchEvent(new Event('input', {bubbles:true}));
    $('ideSearchResult').textContent = count + ' eşleşme değiştirildi.';
  });

  function download(name, content, type) {
    const blob = new Blob([content], {type:type || 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  $('ideProjectExport').addEventListener('click', () => {
    if (typeof files === 'undefined') return;
    files[active] = editor.value;
    const payload = {format:'LUMA_PROJECT',version:1,createdAt:new Date().toISOString(),active,files};
    download('luma-project.lumaproject', JSON.stringify(payload,null,2), 'application/json');
  });
  $('ideProjectImport').addEventListener('click', () => projectInput.click());
  projectInput.addEventListener('change', async () => {
    const file = projectInput.files && projectInput.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.format !== 'LUMA_PROJECT' || !data.files || typeof data.files !== 'object' || Array.isArray(data.files)) throw new Error('Geçerli LUMA proje yedeği değil.');
      const entries = Object.entries(data.files);
      if (!entries.length || entries.length > 100) throw new Error('Dosya sayısı geçersiz (1–100).');
      for (const [name, value] of entries) {
        if (!/^[\w .-]+\.(?:luma|html|css|js|json)$/i.test(name) || typeof value !== 'string' || value.length > 500000) throw new Error('Dosya adı veya içeriği geçersiz: ' + name);
      }
      files = Object.fromEntries(entries);
      active = files[data.active] !== undefined ? data.active : entries[0][0];
      editor.value = files[active];
      document.querySelectorAll('.tab[data-file]').forEach(el => el.remove());
      for (const name of Object.keys(files)) {
        const b = document.createElement('button'); b.className = 'tab'; b.dataset.file = name; b.textContent = name;
        $('tabs').insertBefore(b, $('addBtn'));
      }
      activate(active); window.LumaStudioAPI.refreshFiles(); window.LumaStudioAPI.validate(); window.LumaStudioAPI.renderPreview(); updateHighlight(); persist();
      $('ideConsole').textContent = 'Proje içe aktarıldı: ' + entries.length + ' dosya.';
    } catch (error) {
      $('ideConsole').textContent = 'Proje içe aktarılamadı: ' + error.message;
    } finally { projectInput.value = ''; }
  });

  $('ideRename').addEventListener('click', () => {
    const next = prompt('Yeni dosya adı (.luma, .html, .css, .js, .json):', active);
    if (next === null) return;
    const name = next.trim();
    if (!/^[\w .-]+\.(?:luma|html|css|js|json)$/i.test(name)) { alert('Dosya uzantısı .luma, .html, .css, .js veya .json olmalı.'); return; }
    if (name !== active && files[name] !== undefined) { alert('Bu dosya zaten var.'); return; }
    files[name] = editor.value;
    if (name !== active) delete files[active];
    const old = document.querySelector('.tab[data-file="' + CSS.escape(active) + '"]');
    if (old) old.remove();
    const b = document.createElement('button'); b.className = 'tab active'; b.dataset.file = name; b.textContent = name;
    $('tabs').insertBefore(b, $('addBtn'));
    active = name; $('fileLabel').textContent = name;
    window.LumaStudioAPI.refreshFiles(); persist();
  });

  const commands = [
    ['Çalıştır / Önizlemeyi yenile', () => $('ideRun').click()],
    ['Projeyi kaydet', persist],
    ['Biçimlendir', () => $('ideFormat').click()],
    ['Yeni proje dosyası', () => $('ideNew').click()],
    ['Dosyada bul ve değiştir', openSearch],
    ['HTML olarak dışa aktar', () => $('exportBtn').click()],
    ['Tüm projeyi yedekle', () => $('ideProjectExport').click()],
    ['Önizlemeyi yenile', () => $('ideRefresh').click()]
  ];
  let commandIndex = 0;
  function showPalette() {
    palette.hidden = false;
    $('ideCommandInput').value = '';
    renderCommands('');
    $('ideCommandInput').focus();
  }
  function hidePalette() { palette.hidden = true; editor.focus(); }
  function renderCommands(query) {
    const list = $('ideCommandList'); list.replaceChildren();
    const found = commands.filter(c => c[0].toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')));
    found.forEach((item, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = item[0];
      b.className = i === commandIndex ? 'selected' : '';
      b.addEventListener('click', () => { hidePalette(); item[1](); });
      list.append(b);
    });
    commandIndex = 0;
  }
  $('ideCommandInput').addEventListener('input', e => renderCommands(e.target.value));
  $('ideCommandInput').addEventListener('keydown', e => {
    const items = [...$('ideCommandList').querySelectorAll('button')];
    if (e.key === 'Escape') { hidePalette(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); commandIndex = Math.max(0, Math.min(items.length - 1, commandIndex + (e.key === 'ArrowDown' ? 1 : -1)));
      items.forEach((b,i) => b.classList.toggle('selected', i === commandIndex));
    }
    if (e.key === 'Enter' && items[commandIndex]) { e.preventDefault(); items[commandIndex].click(); }
  });
  palette.addEventListener('click', e => { if (e.target === palette) hidePalette(); });

  editor.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); openSearch(); }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') { e.preventDefault(); showPalette(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !palette.hidden) hidePalette();
  });

  // Keep the syntax layer and diagnostics in sync after file-tab changes.
  $('tabs').addEventListener('click', () => setTimeout(() => { updateHighlight(); updateCursor(); }, 0));
  $('ideFiles').addEventListener('click', () => setTimeout(() => { updateHighlight(); updateCursor(); }, 0));
  window.addEventListener('beforeunload', persist);
})();