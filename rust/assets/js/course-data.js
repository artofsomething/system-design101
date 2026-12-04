/* ==========================================================================
   Rust 101 — course registry
   --------------------------------------------------------------------------
   Rust from scratch, then real projects for web and mobile developers.
   Single source of truth for the course map, navigation and progress.
   Flip a Part's `ready` flag to publish it.

   Code: Rust first in every lesson, with comparison tabs in languages the
   reader already knows (Go, TypeScript, Kotlin, Swift, Dart) where they help.
   Same engine as the other courses, with its own storage key.
   ========================================================================== */
window.SD_COURSE = {
  title: 'Rust 101',
  brandMark: 'RS',
  storageKey: 'rust101.v1',
  defaultLang: 'rust',
  passMark: 0.6,

  parts: [
    {
      id: 'p1', number: 1, title: 'Rust from Scratch',
      blurb: 'Install the toolchain and learn the language core: types, ownership, borrowing, enums, errors and iterators.',
      ready: true,
      lessons: [
        { id: '01', slug: 'why-rust-setup', minutes: 25,
          title: 'Why Rust, and Your First Program',
          summary: 'What Rust guarantees, rustup and Cargo, compiling and running, and how it compares to Go, Java and TypeScript.',
          sim: 'Bug catcher: pick a classic bug and see which languages stop it at compile time, at runtime, or never' },
        { id: '02', slug: 'basics', minutes: 35,
          title: 'Variables, Types, Functions and Control Flow',
          summary: 'Immutability by default, shadowing, integer types and overflow, expressions vs statements, if/loop/match basics.',
          sim: 'Integer lab: pick a type and an operation; see debug panics, release wrapping, checked and saturating math' },
        { id: '03', slug: 'ownership', minutes: 40,
          title: 'Ownership: Move, Copy, Clone and Drop',
          summary: 'The rule that replaces a garbage collector: one owner, moves, copies, clones and deterministic drop.',
          sim: 'Ownership visualizer: step through code and watch stack slots, heap allocations, moves and drops' },
        { id: '04', slug: 'borrowing', minutes: 40,
          title: 'Borrowing, References and Slices',
          summary: 'Shared & vs exclusive &mut, the borrow checker\'s rules, slices, and why they prevent data races.',
          sim: 'Borrow checker playground: compose statements and get rustc-style errors with explanations' },
        { id: '05', slug: 'structs-enums', minutes: 40,
          title: 'Structs, Enums and Pattern Matching',
          summary: 'Modelling data with structs and enums, methods with impl, Option instead of null, exhaustive match.',
          sim: 'State machine: model an order\'s lifecycle as an enum and watch match catch missing cases' },
        { id: '06', slug: 'error-handling', minutes: 35,
          title: 'Error Handling: Result, Option and ?',
          summary: 'Recoverable vs unrecoverable errors, the ? operator, custom error types, thiserror and anyhow.',
          sim: 'Error propagation: inject failures in a call chain and follow Result values up the stack' },
        { id: '07', slug: 'collections-iterators', minutes: 40,
          title: 'Collections, Strings, Iterators and Closures',
          summary: 'Vec, String vs &str, HashMap, lazy iterator chains, closures and zero-cost abstractions.',
          sim: 'Iterator pipeline: watch items flow lazily through map/filter/take, one at a time' }
      ]
    },
    {
      id: 'p2', number: 2, title: 'Going Deeper',
      blurb: 'Abstraction without overhead, lifetimes, project structure, smart pointers, fearless concurrency and async.',
      ready: false,
      lessons: [
        { id: '08', slug: 'traits-generics', minutes: 40,
          title: 'Traits and Generics',
          summary: 'Shared behaviour with traits, generic functions and types, trait bounds, impl Trait vs dyn Trait.',
          sim: 'Dispatch explorer: static (monomorphised) vs dynamic (vtable) dispatch, code size vs speed' },
        { id: '09', slug: 'lifetimes', minutes: 35,
          title: 'Lifetimes Without Fear',
          summary: 'What lifetimes are, elision rules, functions and structs that hold references, \'static.',
          sim: 'Scope visualizer: drag variable scopes and see when a reference would dangle' },
        { id: '10', slug: 'modules-cargo-testing', minutes: 35,
          title: 'Modules, Crates, Cargo and Testing',
          summary: 'Organising code, workspaces, features, dependencies, unit and integration tests, docs and clippy.',
          sim: 'Workspace builder: change a crate and see what recompiles and which tests run' },
        { id: '11', slug: 'smart-pointers', minutes: 40,
          title: 'Smart Pointers: Box, Rc, RefCell, Arc',
          summary: 'Heap allocation, shared ownership, interior mutability, reference cycles and Weak.',
          sim: 'Reference counts: build Rc graphs, create a cycle, watch the leak, fix it with Weak' },
        { id: '12', slug: 'concurrency', minutes: 45,
          title: 'Fearless Concurrency: Threads, Channels, Mutex',
          summary: 'Threads and move closures, message passing, Arc<Mutex<T>>, Send and Sync, Rayon.',
          sim: 'Race lab: counters with no sync, Mutex, atomics and channels; Rust refuses the unsafe one' },
        { id: '13', slug: 'async', minutes: 45,
          title: 'Async Rust and Tokio',
          summary: 'Futures, async/await, the Tokio runtime, tasks, select!, and never blocking the executor.',
          sim: 'Executor visualizer: tasks yielding on I/O vs one blocking call stalling everything' }
      ]
    },
    {
      id: 'p3', number: 3, title: 'Web Development Projects',
      blurb: 'Build and ship real backends in Rust: CLI warm-up, REST API, auth, real-time chat, WebAssembly and deployment.',
      ready: false,
      lessons: [
        { id: '14', slug: 'project-cli', minutes: 50,
          title: 'Project: A Log-Analyser CLI',
          summary: 'clap for arguments, reading files, streaming large input, errors, tests and a release build.',
          sim: 'Streaming vs loading: process a huge log file with each approach and compare memory' },
        { id: '15', slug: 'project-rest-api', minutes: 60,
          title: 'Project: REST API with Axum and SQLx',
          summary: 'Routing, extractors, shared state, Postgres with compile-checked queries, migrations, pagination.',
          sim: 'Request journey: follow a request through router, extractors, handler, pool and back' },
        { id: '16', slug: 'project-auth', minutes: 55,
          title: 'Project: Authentication, Middleware and Rate Limiting',
          summary: 'Argon2 password hashing, JWT access + refresh tokens, auth extractors, tower middleware and rate limits.',
          sim: 'Middleware stack: send requests through tracing, rate limit and auth layers; see who gets rejected where' },
        { id: '17', slug: 'project-realtime-chat', minutes: 55,
          title: 'Project: Real-Time Chat Server with WebSockets',
          summary: 'Axum WebSockets, Tokio broadcast channels, rooms, presence and backpressure for slow clients.',
          sim: 'Chat rooms: connect clients, send messages, slow one client down and watch the broadcast buffer' },
        { id: '18', slug: 'project-wasm', minutes: 50,
          title: 'Project: Rust in the Browser with WebAssembly',
          summary: 'wasm-bindgen and wasm-pack, calling Rust from JavaScript, an image filter, and where Leptos fits.',
          sim: 'JS vs Wasm: run the same image filter in both and compare times' },
        { id: '19', slug: 'project-deploy', minutes: 45,
          title: 'Project: Production Deployment',
          summary: 'Configuration, tracing and metrics, graceful shutdown, multi-stage Docker images and Cloud Run.',
          sim: 'Image builder: compare naive, multi-stage and distroless images on size and cold start' }
      ]
    },
    {
      id: 'p4', number: 4, title: 'Mobile Development Projects',
      blurb: 'Share one Rust core across Android, iOS, Flutter and React Native, then build a full-stack capstone.',
      ready: false,
      lessons: [
        { id: '20', slug: 'rust-for-mobile', minutes: 40,
          title: 'Rust for Mobile: Shared Cores and FFI',
          summary: 'When a shared Rust core pays off, how FFI works, UniFFI, threading and binary size on devices.',
          sim: 'Cost calculator: features × platforms with and without a shared core' },
        { id: '21', slug: 'project-native-core', minutes: 60,
          title: 'Project: One Rust Core for Kotlin and Swift (UniFFI)',
          summary: 'An offline sync core in Rust, generated Kotlin and Swift bindings, and wiring it into both apps.',
          sim: 'Binding generator: change the Rust API and see the generated Kotlin and Swift' },
        { id: '22', slug: 'project-flutter-rust', minutes: 55,
          title: 'Project: Flutter + Rust with flutter_rust_bridge',
          summary: 'Heavy work (image processing, crypto) in Rust, called from Dart without blocking the UI.',
          sim: 'UI thread meter: run the work in Dart, a Dart isolate, and Rust; watch frames' },
        { id: '23', slug: 'project-react-native-rust', minutes: 55,
          title: 'Project: React Native + Rust',
          summary: 'A Rust core exposed to React Native through a Turbo Module with uniffi-bindgen-react-native.',
          sim: 'Bridge cost: chatty calls vs batched calls across the JS ↔ native boundary' },
        { id: '24', slug: 'capstone', minutes: 75,
          title: 'Capstone: Full-Stack Notes App',
          summary: 'Axum backend, shared Rust sync core, mobile clients, tests, CI and deployment, end to end.',
          sim: 'System map: trace one edit from a phone, through the core and the API, to another device' }
      ]
    }
  ],

  /* Diagram component types (colours in course.css as --c-<type>). */
  components: {
    stack:    'Stack',
    heap:     'Heap',
    borrow:   'Shared borrow (&)',
    mutb:     'Exclusive borrow (&mut)',
    client:   'Client',
    server:   'Server / service',
    db:       'Database',
    cache:    'Cache',
    queue:    'Queue / channel',
    ui:       'App UI (Kotlin / Swift / Flutter / RN)',
    repo:     'Rust core / library',
    external: 'External'
  }
};
