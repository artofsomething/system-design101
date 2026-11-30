/* ==========================================================================
   Mobile System Design 101 — course registry
   --------------------------------------------------------------------------
   Single source of truth for the course map, navigation and progress.
   Flip a Part's `ready` flag to publish it.

   Code in every lesson: Kotlin, Swift, Flutter (Dart), React Native (TS).
   Same engine as System Design 101 (core.js, quiz.js, sim.js, highlight.js),
   with its own storage key so progress never mixes between the two courses.
   ========================================================================== */
window.SD_COURSE = {
  title: 'Mobile System Design 101',
  brandMark: 'MSD',
  storageKey: 'msd101.v1',
  defaultLang: 'kotlin',   // first code tab shown until the learner picks one
  passMark: 0.6,

  parts: [
    {
      id: 'p1', number: 1, title: 'Foundations',
      blurb: 'What makes mobile different, how to structure an app, and the numbers that matter on a phone.',
      ready: true,
      lessons: [
        { id: '01', slug: 'what-is-mobile-system-design', minutes: 25,
          title: 'What Mobile System Design Is & How to Approach It',
          summary: 'Device constraints, old app versions in the wild, and a framework for mobile design interviews.',
          sim: 'Constraint explorer: change network, battery and device class and watch the design react' },
        { id: '02', slug: 'app-architecture', minutes: 35,
          title: 'App Architecture: Layers, MVVM/MVI and Unidirectional Data Flow',
          summary: 'UI, state holder, repository and data sources; Compose and SwiftUI state as a function of data.',
          sim: 'Event → state → UI loop: dispatch actions and watch state flow through each layer' },
        { id: '03', slug: 'networking-layer', minutes: 35,
          title: 'The Networking Layer: Timeouts, Retries, Pagination and Connectivity',
          summary: 'Designing the HTTP client, cursor vs offset pagination, request coalescing and flaky networks.',
          sim: 'Flaky-network lab: 3G/4G/Wi-Fi profiles, packet loss, retry policies and infinite scroll' },
        { id: '04', slug: 'mobile-performance', minutes: 30,
          title: 'Mobile Performance Metrics: Startup, Jank, Memory, Battery and App Size',
          summary: 'Cold vs warm start, the 16 ms frame budget, ANRs and hangs, and what drains a battery.',
          sim: 'Frame-budget timeline: put work on the main thread and watch frames drop' }
      ]
    },
    {
      id: 'p2', number: 2, title: 'Data on the Device',
      blurb: 'Storing, caching and syncing data so the app is fast and works without a network.',
      ready: true,
      lessons: [
        { id: '05', slug: 'local-persistence', minutes: 35,
          title: 'Local Persistence: Room, SQLDelight, SwiftData, Key-Value and Secure Storage',
          summary: 'Choosing on-device storage, schema migrations across app versions, Keystore and Keychain.',
          sim: 'Storage picker: data shape and size in, the right store and its trade-offs out' },
        { id: '06', slug: 'device-caching', minutes: 35,
          title: 'Caching on the Device: Memory, Disk, Images and HTTP Caches',
          summary: 'Two-level caches, stale-while-revalidate, image pipelines and eviction under memory pressure.',
          sim: 'Scroll a feed and watch memory/disk/network hits; trigger a low-memory warning' },
        { id: '07', slug: 'offline-sync', minutes: 45,
          title: 'Offline-First and Sync: Single Source of Truth, Outbox and Conflicts',
          summary: 'Local DB as the source of truth, the outbox pattern, delta sync, and resolving conflicts.',
          sim: 'Two devices edit offline, reconnect, and resolve with last-write-wins vs merge' },
        { id: '08', slug: 'background-work', minutes: 30,
          title: 'Background Work: WorkManager, BGTaskScheduler and OS Limits',
          summary: 'Constraints, Doze and background limits, guaranteed uploads, and what the OS will kill.',
          sim: 'Schedule jobs with constraints and watch the OS defer, batch and kill them' }
      ]
    },
    {
      id: 'p3', number: 3, title: 'Talking to the Backend',
      blurb: 'Push, real-time, authentication and APIs designed for clients you cannot update instantly.',
      ready: false,
      lessons: [
        { id: '09', slug: 'push-notifications', minutes: 35,
          title: 'Push Notifications: FCM, APNs, Tokens and Delivery',
          summary: 'Device tokens, silent vs visible push, collapse keys, fan-out on the server and delivery limits.',
          sim: 'Send a campaign to a million devices: token churn, throttling and delivery rates' },
        { id: '10', slug: 'realtime-mobile', minutes: 35,
          title: 'Real-Time on Mobile: WebSocket, SSE and Polling Under Battery Limits',
          summary: 'Keeping a connection alive, reconnect with backoff and jitter, and when to fall back to push.',
          sim: 'Go into a tunnel: watch reconnect strategies, battery cost and missed messages' },
        { id: '11', slug: 'auth-security', minutes: 40,
          title: 'Authentication and Security: OAuth 2 + PKCE, Token Refresh, Pinning',
          summary: 'Sign-in flows, refresh-token races, secure storage, certificate pinning and tampered devices.',
          sim: 'Ten requests hit a 401 at once: compare naive refresh with a single-flight refresher' },
        { id: '12', slug: 'api-design-mobile', minutes: 35,
          title: 'API Design for Mobile: BFF, Versioning and Backward Compatibility',
          summary: 'Backend-for-frontend, payload shaping, supporting app versions that are years old.',
          sim: 'Ship an API change and see which app versions break across your install base' }
      ]
    },
    {
      id: 'p4', number: 4, title: 'Shipping and Operating at Scale',
      blurb: 'Releasing safely to millions of devices and knowing what happens on them.',
      ready: false,
      lessons: [
        { id: '13', slug: 'feature-flags', minutes: 30,
          title: 'Feature Flags, Remote Config and A/B Testing',
          summary: 'Decoupling deploy from release, flag evaluation on device, experiments and kill switches.',
          sim: 'Roll a feature out by percentage and watch crash rate and conversion per cohort' },
        { id: '14', slug: 'releases', minutes: 30,
          title: 'Releases: Phased Rollouts, Forced Updates and Store Review',
          summary: 'Staged rollouts, halting a bad release, minimum supported versions and adoption curves.',
          sim: 'Release a version with a hidden crash: phased vs full rollout, and when to halt' },
        { id: '15', slug: 'mobile-observability', minutes: 30,
          title: 'Observability on Mobile: Crashes, Logs, Analytics and Privacy',
          summary: 'Crash reporting, batching events to save battery, sampling, and privacy rules.',
          sim: 'Event pipeline: batch size and flush policy vs battery, data use and event loss' },
        { id: '16', slug: 'modular-builds', minutes: 30,
          title: 'Modularization and Builds at Scale: Gradle Modules, SPM, CI and App Size',
          summary: 'Feature modules, dependency graphs, build caching, and keeping the download small.',
          sim: 'Change a module and see what rebuilds in a flat vs layered dependency graph' }
      ]
    },
    {
      id: 'p5', number: 5, title: 'Case Studies',
      blurb: 'End-to-end mobile designs, each evolved from 1K → 1M → 100M users.',
      ready: false,
      lessons: [
        { id: '17', slug: 'chat-app', minutes: 50,
          title: 'Case Study: Chat App',
          summary: 'Local-first messages, delivery and read receipts, push when the app is closed, media upload.',
          sim: 'Send messages between two phones through spotty networks; watch receipts and retries' },
        { id: '18', slug: 'photo-feed', minutes: 45,
          title: 'Case Study: Photo Feed',
          summary: 'Image pipeline, prefetching, pagination, upload with progress and resumable transfers.',
          sim: 'Fast scroll with different prefetch windows: blank cells vs wasted data' },
        { id: '19', slug: 'ride-hailing-app', minutes: 50,
          title: 'Case Study: Ride-Hailing App',
          summary: 'Location updates vs battery, map rendering, live driver tracking and trip state machines.',
          sim: 'Location update interval and accuracy vs battery drain and map smoothness' },
        { id: '20', slug: 'offline-notes', minutes: 45,
          title: 'Case Study: Offline-First Notes App',
          summary: 'Sync engine, conflict resolution with CRDTs, attachments and multi-device consistency.',
          sim: 'Edit the same note on three devices offline and merge with a text CRDT' },
        { id: '21', slug: 'commerce-checkout', minutes: 45,
          title: 'Case Study: E-Commerce App and Checkout',
          summary: 'Cart sync, idempotent checkout over flaky networks, in-app purchases and receipts.',
          sim: 'Tap "Pay" on a dropping connection: with and without idempotency keys' }
      ]
    }
  ],

  /* Diagram component types (colours in course.css as --c-<type>). */
  components: {
    ui:       'Screen (Compose / SwiftUI)',
    state:    'State holder (ViewModel / store)',
    repo:     'Repository / data layer',
    localdb:  'On-device database',
    cache:    'Cache (memory / disk)',
    queue:    'Queue / outbox / background job',
    api:      'Backend / API / BFF',
    push:     'Push service (FCM / APNs)',
    cdn:      'CDN',
    storage:  'Object storage',
    external: 'External service'
  }
};
