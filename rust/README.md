# Rust 101: from scratch to web & mobile projects

Plain HTML, CSS and vanilla JavaScript. No build step, no frameworks, no CDN.
Open `index.html` by double-clicking it. Part of the Learning Hub repository
(served at `/rust/`); see the README at the repository root for deployment.

Same engine as the other two courses, plus:
- Rust and Cargo.toml syntax highlighting (lifetimes, macros, attributes, raw strings)
- **Run in Playground**: Rust snippets marked `data-playground` open the official
  Rust Playground (play.rust-lang.org) in a new tab, only when the reader clicks
- memory-diagram colours for stack, heap, `&` and `&mut` borrows, moved values
- its own progress key (`rust101.v1`)

## Delivery phases

| Phase | Contents | Status |
|---|---|---|
| 1 | Outline, engine, home page, component showcase | ✅ done |
| 2 | Part 1 – Rust from scratch (01–07) | ✅ done |
| 3 | Part 2 – Going deeper (08–13) | ✅ done |
| 4 | Part 3 – Web development projects (14–19) | next |
| 5 | Part 4 – Mobile development projects (20–24) | |

## Lesson format

Every lesson: concept + analogy, SVG diagram, interactive simulation, code, trade-offs
table, interview questions, quiz, key takeaways. Code is Rust first, with comparison
tabs in languages a full-stack/mobile developer already knows where they help:

```html
<div class="code-group">
  <script type="text/plain" class="code" data-lang="rust" data-title="main.rs" data-playground>…</script>
  <script type="text/plain" class="code" data-lang="go" data-title="main.go">…</script>
  <script type="text/plain" class="code" data-lang="ts" data-title="main.ts">…</script>
  <script type="text/plain" class="code" data-lang="js" data-run>…</script>
</div>
```

Project lessons use the same eight sections: *Concept* becomes "what we're building",
*Diagram* the architecture, and *Code* the project's files (`Cargo.toml`, `main.rs`, …).

Diagram types: `stack`, `heap`, `borrow`, `mutb` (memory diagrams) and `client`, `server`,
`db`, `cache`, `queue`, `ui`, `repo` (Rust core), `external` (architectures).

## Full course outline

### Part 1 – Rust from scratch
| # | Lesson | Simulation |
|---|---|---|
| 01 | Why Rust, and your first program (rustup, Cargo) | Bug catcher: which languages stop which bugs, and when |
| 02 | Variables, types, functions, control flow | Integer lab: overflow in debug vs release, checked/saturating math |
| 03 | Ownership: move, copy, clone, drop | Ownership visualizer: stack, heap, moves, drops |
| 04 | Borrowing, references, slices | Borrow checker playground with rustc-style errors |
| 05 | Structs, enums, pattern matching | Order state machine; exhaustive match catches missing cases |
| 06 | Error handling: Result, Option, ? | Error propagation through a call chain |
| 07 | Collections, strings, iterators, closures | Lazy iterator pipeline, item by item |

### Part 2 – Going deeper
| # | Lesson | Simulation |
|---|---|---|
| 08 | Traits and generics | Static vs dynamic dispatch: code size vs speed |
| 09 | Lifetimes without fear | Scope visualizer: when would a reference dangle? |
| 10 | Modules, crates, Cargo, testing | Workspace: what recompiles, which tests run |
| 11 | Smart pointers: Box, Rc, RefCell, Arc | Reference counts, cycles and Weak |
| 12 | Fearless concurrency | Race lab: no sync vs Mutex vs atomics vs channels |
| 13 | Async Rust and Tokio | Executor: yielding tasks vs a blocking call |

### Part 3 – Web development projects
| # | Lesson | Simulation |
|---|---|---|
| 14 | Project: log-analyser CLI (clap, streaming, tests) | Streaming vs loading a huge file |
| 15 | Project: REST API with Axum + SQLx + Postgres | A request's journey through the stack |
| 16 | Project: auth (Argon2, JWT), middleware, rate limiting | Middleware layers rejecting requests |
| 17 | Project: WebSocket chat server (Tokio broadcast) | Rooms, slow clients and buffers |
| 18 | Project: Rust in the browser with WebAssembly | Same image filter in JS vs Wasm |
| 19 | Project: production deployment (tracing, Docker, Cloud Run) | Naive vs multi-stage vs distroless images |

### Part 4 – Mobile development projects
| # | Lesson | Simulation |
|---|---|---|
| 20 | Rust for mobile: shared cores and FFI | Cost calculator: features × platforms |
| 21 | Project: one Rust core for Kotlin and Swift (UniFFI) | Rust API → generated Kotlin and Swift |
| 22 | Project: Flutter + Rust (flutter_rust_bridge) | UI thread: Dart vs isolate vs Rust |
| 23 | Project: React Native + Rust (Turbo Module) | Chatty vs batched bridge calls |
| 24 | Capstone: full-stack notes app | One edit traced from phone to API to another device |

## Tools you'll install along the way

`rustup` (Rust toolchain), Cargo (comes with it), `cargo-watch`, `sqlx-cli`, `wasm-pack`,
Docker, and for Part 4 Android Studio / Xcode with `uniffi-bindgen`, `flutter_rust_bridge_codegen`
and `uniffi-bindgen-react-native`. Each lesson says exactly what it needs.
