# ✨ Luma Studio (`v1.5.0`)

[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=111)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Live Playground](https://img.shields.io/badge/Live-Playground-7C3AED?logo=vercel&logoColor=white)](https://luma-studio-delta.vercel.app/) [![Repository](https://img.shields.io/badge/GitHub-Repository-181717?logo=github)](https://github.com/emirhanayyildiz/luma-studio)

**Luma**, sıfır dış bağımlılıkla geliştirilmiş, bildirimsel sözdizimine sahip bir **Web UI programlama dili** ve bağımsız çalışma zamanı motorudur.

**Live demo:** [Luma Studio Playground](https://luma-studio-playground.vercel.app/)

## Key features

- **Zero dependencies:** Runs with plain JavaScript without requiring React, Vue, or another UI framework.
- **Language engine:** Includes its own tokenizer, parser, and AST compiler.
- **Language constructs:** Supports `page`, semantic HTML5 elements, CSS blocks, `let`/`const`, conditionals, loops, custom functions, DOM events, modules, and async functions.
- **Reactive state:** A Proxy-based state API tracks changes and updates the UI.
- **Safety checks:** Blocks unsafe URL schemes such as `javascript:` and `vbscript:`.
- **Diagnostics:** Reports syntax and runtime errors with line and column information.

## Example

```luma
page Counter {
  title: "Luma Counter"
  let count = 0

  box [pad: 24, gap: 16] {
    text "Current value: " + count
    button "Increase" {
      onClick {
        count = count + 1
      }
    }
  }
}
```

## Luma Studio IDE 1.0.0

The browser IDE now supports multi-file LUMA, HTML, CSS, JavaScript, and JSON projects; per-language syntax coloring; live sandboxed previews; basic language-aware validation; project import/export; diagnostics; command palette; find/replace; auto-indentation; and local autosave. The LUMA runtime remains a focused UI language runtime, not a full JavaScript implementation or a replacement for VS Code.

### Compatibility snapshot

| Capability | LUMA Studio 0.7.0 | Mature HTML/CSS/JS IDEs |
|---|---|---|
| LUMA / HTML / CSS / JS syntax coloring | Included (lightweight overlay) | Full parser-based tooling |
| Multi-file editing | Included | Included |
| Live preview | Included | Included |
| Find/replace and command palette | Included | Included |
| Syntax diagnostics | LUMA parser + basic HTML/CSS/JS checks | Language servers and full linters |
| HTML/CSS/JS editing | Multi-file editing and preview | Full language support |
| Breakpoint debugger | Not included | Commonly included |
| Extensions and Git UI | Not included | Commonly included |



## LUMA language 1.2 — CSS and semantic HTML

LUMA now accepts real CSS inside a page-level `style { ... }` block. The stylesheet is parsed as a balanced raw CSS block, so nested selectors, pseudo-classes, custom properties, keyframes, and media queries do not need to be rewritten as LUMA tokens.

```luma
page Landing {
  title: "LUMA Landing"

  style {
    :root { --accent: #8b5cf6; }
    body { margin: 0; background: #080b14; color: white; }
    .hero { min-height: 80vh; display: grid; place-items: center; }
    .hero h1 { color: var(--accent); }
    @media (max-width: 700px) {
      .hero { min-height: 60vh; padding: 24px; }
    }
  }

  header [class: "site-header"] {
    nav { link "Home" [href: "#home"] }
  }
  main [id: "home", class: "hero"] {
    section {
      h1 "Build with LUMA"
      p "HTML structure, CSS and behavior in one source language."
      button "Explore" { onClick { dom.query("#home").addClass("is-active") } }
    }
  }
}
```

### Semantic HTML and attributes

The component set includes semantic landmarks and content elements such as `header`, `nav`, `main`, `section`, `article`, `aside`, `footer`, headings, lists, tables, media, and text-formatting elements. Common HTML attributes are supported, including `role`, `title`, `name`, `href`, `src`, `alt`, `target`, `rel`, `tabIndex`, and camelCase ARIA/data attributes such as `ariaLabel`, `ariaHidden`, and `dataState`.

Inline component styling also supports expanded CSS properties including grid/flex layout, sizing constraints, spacing, typography, positioning, overflow, transforms, transitions, and object fitting. For full CSS selectors and responsive rules, use a `style` block.

**Error handling:** LUMA supports `try`/`catch`/`finally` and `throw` in synchronous and asynchronous function bodies. A caught error is exposed to the catch variable as its message string.

**Scope note:** LUMA 1.2 is a declarative web UI language with a JavaScript-like expression/runtime layer. It is not yet a complete ECMAScript implementation; advanced JavaScript syntax and APIs remain on the roadmap.

## Advanced LUMA runtime (1.2)

### Arrays and objects

Arrays support mutation and query helpers including `push`, `pop`, `shift`, `unshift`, `splice`, `slice`, `concat`, `reverse`, `sort`, `at`, `map`, `filter`, `find`, `findIndex`, `findLast`, `findLastIndex`, `some`, `every`, `forEach`, `reduce`, `reduceRight`, `flat`, `flatMap`, `fill`, and `copyWithin`. Callback arguments follow JavaScript conventions `(item, index, array)` and LUMA functions receive only their declared parameter count. Safe object helpers include `Object.keys`, `Object.values`, `Object.entries`, `Object.hasOwn`, `Object.assign`, `Object.fromEntries`, and JSON parse/stringify. Common string helpers such as `split`, `replace`, `replaceAll`, `substring`, `padStart`, and `padEnd` are also available.

### DOM and events

The runtime exposes a scoped `dom` API; selectors are restricted to the LUMA app root.

```luma
page DomExample {
  fn update(event) {
    dom.query("#status").text("Clicked: " + event.type)
  }
  text "Ready" [id: "status"]
  button "Run" [id: "run"]
  dom.query("#run").on("click", "update")
}
```

Use `dom.query`, `dom.queryAll`, and `dom.create`. DOM wrappers expose `text`, `attr`, `style`, `addClass`, `removeClass`, `append`, `remove`, and `on`. Event objects expose safe event metadata, `target`, `preventDefault()`, and `stopPropagation()`. Script, iframe, object, embed, style, link, and meta elements cannot be created through this bridge.

### Modules

LUMA modules use named imports and exports. Add the imported `.luma` file to the same Studio project:

```luma
// math.luma
page Math {
  export fn double(value) {
    return value * 2
  }
}
```

```luma
// main.luma
import { double } from "math.luma";
page App {
  text double(21)
}
```

The project loader resolves imports from project files and reports missing exports and circular dependencies. Exported declarations are linked into the entry page; keep exported functions self-contained for now.

### Async / await

```luma
page AsyncExample {
  let status = "Loading"
  async fn load() {
    let result = await fetchJson("https://example.com/data.json")
    status = result.message
  }
  text status
  button "Load" {
    onClick { load() }
  }
}
```

Async functions return promises. `await` is valid inside `async fn`; rejected async calls are forwarded to the runtime error panel.

### Debugging

The runtime exposes `window.LumaDebugger` with source-line breakpoints, a bounded execution trace, variable snapshots, and breakpoint callbacks. In Studio, place the editor cursor on a LUMA line and select **Kesme noktası**; breakpoint hits are reported in the IDE console. This release provides trace/breakpoint notifications, not a pausable step-through debugger.

## Performance benchmark

The current semantic compatibility and performance tests are documented in [BENCHMARK-REPORT.md](BENCHMARK-REPORT.md). In the 0.7.0 run, LUMA's median mount was 0.60 ms versus 0.20 ms for vanilla HTML/CSS/JS; median update time was 0.415 ms versus 0.070 ms. The correctness checks passed, but the runtime still needs optimization before claiming performance parity.

## Web playground

Try the supported Luma syntax in the browser:

**[Open Luma Studio Playground](https://luma-studio-playground.vercel.app/)**

The playground currently compiles and previews the supported static components. Full event-handler execution and every runtime feature are not represented as complete in the playground.

## Setup and tests

Node.js 18+ is required:

```bash
git clone https://github.com/emirhanayyildiz/luma-studio.git
cd luma-studio
npm run check
npm run test:unit
```

## Roadmap

- [x] Tokenizer, parser, and AST source locations
- [x] Standalone runtime and single-HTML export
- [x] Focus and form-state preservation during rerender
- [ ] Full DOM diff and targeted updates

## Developer

**Emirhan Ayyıldız** — Software developer focused on web technologies and language tooling.

## License

MIT. See [LICENSE](LICENSE).


## Modern JavaScript expression support (1.4.0)

The runtime now supports additional modern expression operators: nullish coalescing (`??`), exponentiation (`**`, right-associative), conditional expressions (`test ? yes : no`), optional member access (`value?.property`), and optional method calls (`value?.method()`). These features are covered by runtime smoke tests.

**Compatibility boundary:** This is an incremental expansion, not full ECMAScript compatibility. Arrow function expressions (single and parenthesized parameters) are supported. Template literals, destructuring, spread/rest, classes, generators, the complete Promise API, and full browser Web APIs remain outside the current compatibility scope. LUMA 1.4.0 must not be described as a JavaScript replacement.


## Native JavaScript blocks (1.5.0)

LUMA pages now support `script { ... }` and `script module { ... }` blocks. The block is parsed as raw JavaScript and executed by the browser's native ECMAScript engine in the preview document after the LUMA UI has rendered. This enables current browser JavaScript syntax and semantics—including template literals, destructuring, spread/rest, classes, generators, promises, async/await, static and dynamic ES module imports/exports where supported by the browser, and the full browser DOM/Web API surface—without reimplementing the ECMAScript language parser inside LUMA.

```luma
page NativeExample {
  text "Waiting" [id: "result"]
  button "Run" [id: "run"]

  script {
    const values = [1, 2, 3];
    const [first, ...rest] = values;
    class Counter {
      constructor(value) { this.value = value; }
      next() { return this.value + 1; }
    }
    document.querySelector("#run").addEventListener("click", async () => {
      const message = `Result: ${new Counter(first).next()} / ${rest.join(", ")}`;
      const { message: output } = await Promise.resolve({ message });
      document.querySelector("#result").textContent = output;
    });
  }
}
```

The native block executes inside Luma Studio's sandboxed preview iframe. JavaScript inside that block has the same capabilities as ordinary JavaScript in that preview frame; it is not restricted by the smaller safe expression evaluator used by LUMA's declarative expressions. The standalone exported HTML runs in the page's normal browser context, as expected for user-authored JavaScript.

**Compatibility model:** LUMA's declarative expression syntax and the native `script` block are complementary. The former remains a compact UI language; the latter delegates JavaScript compatibility to the browser engine. Module blocks use the browser's native module loader; imports still depend on URL resolution, CORS and browser module-loading rules.
