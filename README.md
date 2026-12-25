# ✨ Luma Studio (`v0.5.0`)

[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=111)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Playground](https://img.shields.io/badge/Live-Playground-7C3AED?logo=vercel&logoColor=white)](https://luma-studio-playground.vercel.app/) [![Repository](https://img.shields.io/badge/GitHub-Repository-181717?logo=github)](https://github.com/emirhanayyildiz/luma-studio)

**Luma**, sıfır dış bağımlılıkla (zero-dependency) geliştirilmiş, modern ve sade sözdizimine sahip bildirimsel (declarative) bir **Web UI programlama dili** ve bağımsız çalışma zamanı (**standalone runtime**) motorudur.

**Luma** is a zero-dependency, declarative **Web UI programming language** and standalone runtime engine built from scratch with its own tokenizer, parser, AST compiler, and reactive state system.

---

## 🚀 Öne Çıkan Özellikler / Key Features

* **Sıfır Bağımlılık (Zero-Dependency):** React, Vue veya harici hiçbir kütüphane gerektirmez. Saf JavaScript ile yazılmıştır.
* **Tam Kapsamlı Dil Motoru:** Kendi `lexer` (tokenizer), `Parser` ve AST derleyicisine (`compile`) sahiptir.
* **Zengin Dil Yapıları:** `page`, `box`, `text`, `button`, `input`, `image`, `link`, `form` bileşenlerinin yanı sıra `let`/`const`, `if/else`, `for`, `repeat` ve özel fonksiyon (`fn`) tanımlamalarını destekler.
* **Reaktif State ve Akıllı Rerender:** `Proxy` tabanlı `createState` API'si ile durum değişikliklerini izler; arayüz yenilenirken form değerlerini, imleç konumunu ve kaydırma (scroll) pozisyonunu korur.
* **Dahili Güvenlik:** Zararlı `javascript:`, `vbscript:` ve güvenli olmayan `data:` URL'lerini otomatik engelleyen koruma katmanına sahiptir.
* **Hata Takibi:** Sözdizimi ve çalışma zamanı hatalarını tam satır ve sütun numarasıyla (`satır X, sütun Y`) bildirir.

---

## 💻 Örnek Luma Kodu / Example Code

```luma
page SayacUygulamasi {
  title: "Luma Sayaç"
  let sayac = 0

  box [bg: "#181825", pad: 24, radius: 12, gap: 16, align: center] {
    text "Luma UI Motoruna Hoş Geldiniz!" [size: 20, weight: bold, color: "#cba6f7"]
    text "Mevcut Değer: " + sayac [size: 16]

    box [display: flex, gap: 10] {
      button "Arttır (+1)" [bg: "#a6e3a1", color: "#11111b"] {
        onClick {
          sayac = sayac + 1
        }
      }
      button "Sıfırla" [bg: "#f38ba8", color: "#11111b"] {
        onClick {
          sayac = 0
        }
      }
    }
  }
}
```

---

## 🧪 Web Playground

Tarayıcı üzerinden Luma sözdizimini deneyebilir ve desteklenen statik bileşenleri önizleyebilirsiniz:

**[Luma Web Playground — Canlı Demo](https://luma-studio-playground.vercel.app/)** · [Playground kaynak kodu](playground.html)

> İlk sürüm, gerçek Luma parser'ı ile derleme/doğrulama yapar ve temel statik bileşenleri DOM üzerinden önizler. Event handler yürütme, tam runtime ve tüm dil özellikleri henüz desteklenmez.

## 🛠️ Kurulum ve Testler / Setup & Testing

Projeyi yerel bilgisayarınızda test etmek için **Node.js 18+** yeterlidir:

```bash
# Depoyu klonlayın / Clone the repository
git clone https://github.com/emirhanayyildiz/luma-studio.git
cd luma-studio

# Birim ve sözdizimi testlerini çalıştırın / Run unit & syntax checks
npm run check
npm run test:unit
```

---

## 🗺️ Yol Haritası / Roadmap

- [x] Tokenizer, Parser ve AST kaynak konumları
- [x] Bağımsız `luma-runtime.js` ve tek HTML dışa aktarma
- [x] Odak ve form verisi korumalı akıllı rerender
- [ ] Tam DOM diff / hedefli güncelleme
- [ ] Canlı tarayıcı oyun alanı (Web Playground) dağıtımı

---

## 👨‍💻 Geliştirici / Author

**Emirhan Ayyıldız** — 14 yaşında yapay zekâ ve yazılım geliştiricisi, **GökRadar AR-GE** kurucusu (Çumra / Konya, Türkiye).

## 📄 Lisans / License

Bu proje [MIT Lisansı](LICENSE) altında açık kaynak olarak sunulmaktadır.
