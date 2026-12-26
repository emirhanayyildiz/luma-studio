# Luma Studio

[![CI](https://github.com/emirhanayyildiz/luma-studio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/emirhanayyildiz/luma-studio/actions) [![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=111)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Live Playground](https://img.shields.io/badge/Live-Playground-7C3AED?logo=vercel&logoColor=white)](https://luma-studio-playground.vercel.app/)

**Luma Studio**, kendi sözdizimi, tokenizer, parser, AST tabanlı derleme hattı ve bağımsız JavaScript çalışma zamanı bulunan bir Web UI dili ve geliştirme ortamıdır.

- **Canlı Playground:** https://luma-studio-playground.vercel.app/
- **Mimari:** [ARCHITECTURE.md](ARCHITECTURE.md)
- **Sürüm ve otomasyon:** [GitHub Actions](https://github.com/emirhanayyildiz/luma-studio/actions) · [Releases](https://github.com/emirhanayyildiz/luma-studio/releases)

## Öne çıkan yetenekler

- Framework bağımsız, sıfır runtime bağımlılıklı JavaScript motoru.
- Tokenizer, parser, AST ve kaynak konumlu hata raporlaması.
- Sayfa, bileşen, değişken, koşul, döngü ve fonksiyon yapıları.
- Bağımsız çıktı/runtime yaklaşımı.
- Güvenli olmayan URL şemalarına karşı kontroller.
- Tarayıcı tabanlı Studio ve canlı Playground.

## İşleme hattı

```mermaid
flowchart LR
  A[Luma source] --> B[Tokenizer]
  B --> C[Parser]
  C --> D[AST]
  D --> E[Compiler]
  E --> F[Runtime]
  F --> G[Browser DOM]
```

## Hızlı başlangıç

Node.js 18+ gerekir.

```bash
git clone https://github.com/emirhanayyildiz/luma-studio.git
cd luma-studio
npm install
npm run check
npm test
```

Studio'yu yerel olarak açmak için `index.html` dosyasını bir yerel web sunucusuyla servis edin.

## Docker ile çalıştırma

Docker ve Docker Compose yüklüyse:

```bash
docker compose up --build -d
```

Ardından http://localhost:8080 adresini açın. Bu container web Studio'nun statik tarayıcı sürümünü sunar; Electron masaüstü paketi veya Android/iOS native uygulamalarını oluşturmaz.

## Kalite ve güvenlik

- Her PR ve ana dal push'unda GitHub Actions; birim, tarayıcı, stres, editör entegrasyonu ve benchmark kontrollerini çalıştırır.
- URL şeması doğrulamasını koruyun; kullanıcı kaynak kodunu güvenilmeyen girdi olarak ele alın.
- Gizli anahtarları depoya koymayın.
- Container Nginx üzerinde statik dosya sunar, salt okunur dosya sistemi ve temel güvenlik başlıkları kullanır.

## Test komutları

| Komut | Amaç |
|---|---|
| `npm run check` | JavaScript sözdizimi ve editör entegrasyon kontrolü |
| `npm run test:unit` | Engine ve runtime birim testleri |
| `npm run test:browser` | Tarayıcı, Studio ve stres testleri |
| `npm test` | Birim ve tarayıcı testlerinin tamamı |
| `npm run benchmark` | HTML/CSS/JS karşılaştırmalı benchmark |

## Proje yapısı

- `luma-runtime.js`, `luma-engine.js`: dil motoru ve runtime
- `studio-pro.js`, `studio-pro.css`: Studio arayüzü
- `tests/`: otomatik testler
- `deploy/`: Nginx container yapılandırması

## Yol haritası

- [x] Tokenizer, parser ve AST kaynak konumları
- [x] Bağımsız runtime ve tek HTML dışa aktarma
- [x] Temel otomatik test ve CI hattı
- [x] Statik web container kurulumu
- [ ] DOM diff ve hedefli güncellemelerin genişletilmesi
- [ ] Playground ile tam runtime özellik eşitliği

## Lisans

MIT — [LICENSE](LICENSE).
