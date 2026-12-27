# Luma roadmap

## 0.4.0 — runtime sağlamlaştırma
- [x] Runtime API sürümleme
- [x] AST komutlarına kaynak konumu ekleme
- [x] Lexer kaynak hatalarında satır/sütun
- [x] Runtime hata paneli
- [x] State değişim bildirimleri ve const AST testi
- [x] Tek HTML dışa aktarmada güncel runtime kodunu gömme
- [x] Rerender sırasında odak, seçim, kaydırma ve form değerlerini korumaya çalışma

## Sonraki sürüm öncesi
- [ ] CI üzerinde gerçek tarayıcı otomasyon testleri (bu ortamda Chromium smoke testi tamamlanamadı)
- [ ] Expression/props/event kaynak konumlarını AST'de tutma
- [ ] Tam DOM diff / hedefli güncelleme
- [ ] State API ile Luma değişken semantiğini tam birleştirme
- [ ] Güvenlik politikası ve daha kapsamlı testler
- [ ] Responsive CSS, erişilebilirlik ve performans benchmark'ları
- [ ] Netlify canlı dağıtımı ve smoke test


## 0.5.0 tamamlanan altyapı
- Studio preview ve HTML export artık aynı `luma-runtime.js` kaynağını kullanır.
- Parser kaynak konumları ve runtime testleri eklendi.
- Vercel statik dağıtım yapılandırması ve temel güvenlik yanıt başlıkları eklendi.
- Tarayıcı smoke testi Chromium mevcut olduğunda çalışır; container uyumsuzluğunda açıkça atlanır.


## 0.7.0 — IDE experience
- [x] LUMA syntax highlighting overlay without replacing the lightweight native editor
- [x] Find and replace within the active file
- [x] Command palette and keyboard shortcuts
- [x] Auto-indentation and cursor status
- [x] Automatic local project saving
- [x] Full project JSON backup and restore
- [x] File rename workflow
- [ ] Full language server, semantic completion, and cross-file diagnostics
- [ ] Step-through debugger and breakpoints
- [ ] Native HTML/CSS/JavaScript language modes and browser DevTools integration
- [ ] Automated mobile-device and accessibility regression coverage


## 1.0.0 — language and IDE compatibility
- [x] Make luma-runtime.js the single source of truth for parsing and compilation
- [x] Add array and object literals, index/member reads and safe property updates
- [x] Add safe string and array helpers
- [x] Correct adjacent-identifier subtraction tokenization and malformed numeric literals
- [x] Reject return statements outside functions
- [x] Refresh the UI after collection mutation statements
- [x] Add multi-file HTML, CSS, JavaScript and JSON editing
- [x] Add language-aware basic validation and isolated previews for web files
- [x] Add semantic browser comparison against native JavaScript rendering and event updates
- [x] Add project import/rename support for web source files
- [ ] Full language server, advanced semantic completion and cross-file diagnostics
- [x] Source-line breakpoints, execution trace and variable snapshots\n- [ ] Pausable step-through debugger and source maps
- [x] Named LUMA module imports and exported declarations (project-file resolver)\n- [x] Async functions and await for promise-returning built-ins\n- [ ] Full JavaScript module interoperability and advanced async iterators
- [ ] Native mobile-device regression matrix and accessibility audit
