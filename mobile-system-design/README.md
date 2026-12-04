# Mobile System Design 101: interactive course

Plain HTML, CSS and vanilla JavaScript. No build step, no frameworks, no CDN.
Open `index.html` by double-clicking it.

Built on the same engine as System Design 101 (`../system-design`), with its
own course map, colours for mobile components, Kotlin, Swift, Dart and TypeScript highlighting, and a
separate progress key (`msd101.v1`), so the two courses never mix progress.

## Delivery phases

| Phase | Contents | Status |
|---|---|---|
| 1 | Outline, file structure, shared CSS/JS, home page, component showcase | ✅ done |
| 2 | Part 1 – Foundations (01–04) | ✅ done |
| 3 | Part 2 – Data on the device (05–08) | ✅ done |
| 4 | Part 3 – Talking to the backend (09–12) | ✅ done |
| 5 | Part 4 – Shipping and operating at scale (13–16) | ✅ done |
| 6 | Part 5 – Case studies (17–21) | ✅ done |

## File structure

```
index.html                     Course map, progress overview, reset
assets/
  css/course.css               Same design system + mobile component colours and a device frame
  js/course-data.js            Course registry (parts, lessons, component names)
  js/core.js                   Storage, progress, theme, shell (sidebar, header, pager), toasts
  js/highlight.js              Highlighter: kotlin, swift, dart, ts, go, java, js, sql, bash, json, yaml, http
  js/quiz.js                   Quiz engine
  js/sim.js                    Simulation toolkit (Loop, packets, LineChart, Log, RNG…)
lessons/
  00-showcase.html             Every component in use (outbox sync demo); lesson template
  01-what-is-mobile-system-design.html  02-app-architecture.html
  03-networking-layer.html  04-mobile-performance.html
  05-local-persistence.html  06-device-caching.html  07-offline-sync.html
  08-background-work.html
  09-… 21-…                    added part by part
```

## Lesson format

Every lesson has: concept + analogy, SVG diagram, interactive simulation, code
(Kotlin, Swift, Flutter/Dart and React Native/TypeScript in tabs, plus runnable JavaScript where it helps), trade-offs table,
interview questions, quiz, key takeaways.

```html
<div class="code-group">
  <script type="text/plain" class="code" data-lang="kotlin" data-title="Repo.kt">…</script>
  <script type="text/plain" class="code" data-lang="swift" data-title="Repo.swift">…</script>
  <script type="text/plain" class="code" data-lang="dart" data-title="repo.dart">…</script>
  <script type="text/plain" class="code" data-lang="ts" data-title="repo.ts">…</script>
  <script type="text/plain" class="code" data-lang="js" data-run>…</script>
</div>
```

Diagram types for mobile: `ui`, `state`, `repo`, `localdb`, `cache`, `queue`, `api`,
`push`, `cdn`, `storage`, `external`. Wrap on-device parts in `<rect class="device">`.

## Full course outline

### Part 1 – Foundations
| # | Lesson | Simulation |
|---|---|---|
| 01 | What mobile system design is; constraints; interview framework | Constraint explorer: network, battery, device class → design |
| 02 | App architecture: layers, MVVM/MVI, unidirectional data flow | Event → state → UI loop across layers |
| 03 | Networking layer: timeouts, retries, pagination, connectivity | Flaky-network lab with retry policies and infinite scroll |
| 04 | Performance: startup, jank, memory, battery, app size | Frame-budget timeline with main-thread work |

### Part 2 – Data on the device
| # | Lesson | Simulation |
|---|---|---|
| 05 | Local persistence: Room, SQLDelight, SwiftData, key-value, Keystore/Keychain | Storage picker |
| 06 | Caching on device: memory, disk, images, HTTP cache | Feed scroll with memory/disk/network hits and low-memory warnings |
| 07 | Offline-first and sync: source of truth, outbox, conflicts | Two devices edit offline and merge |
| 08 | Background work: WorkManager, BGTaskScheduler, OS limits | OS defers, batches and kills scheduled jobs |

### Part 3 – Talking to the backend
| # | Lesson | Simulation |
|---|---|---|
| 09 | Push notifications: FCM, APNs, tokens, delivery | Campaign to a million devices |
| 10 | Real-time on mobile: WebSocket, SSE, polling, battery | Tunnel reconnects and missed messages |
| 11 | Auth and security: OAuth 2 + PKCE, refresh, pinning | Concurrent 401s: naive vs single-flight refresh |
| 12 | API design for mobile: BFF, versioning, compatibility | API change vs install base by version |

### Part 4 – Shipping and operating at scale
| # | Lesson | Simulation |
|---|---|---|
| 13 | Feature flags, remote config, A/B tests | Percentage rollout with crash rate and conversion |
| 14 | Releases: phased rollouts, forced updates, store review | Hidden crash: phased vs full rollout |
| 15 | Observability: crashes, logs, analytics, privacy | Event batching vs battery, data use and loss |
| 16 | Modularization and builds: Gradle modules, SPM, CI, app size | What rebuilds after a change |

### Part 5 – Case studies (1K → 1M → 100M users)
| # | Lesson | Simulation |
|---|---|---|
| 17 | Chat app | Two phones, spotty networks, receipts and retries |
| 18 | Photo feed | Prefetch window vs blank cells and wasted data |
| 19 | Ride-hailing app | Location interval vs battery and map smoothness |
| 20 | Offline-first notes app | Three devices, text CRDT merge |
| 21 | E-commerce checkout | Pay on a dropping connection, with and without idempotency keys |

## Deploy

This course lives in the `mobile-system-design/` folder of the Learning Hub repository and is
deployed together with System Design 101 in one container, served at `/mobile-system-design/`.
See the README at the repository root:

```bash
cd .. && gcloud run deploy learning-hub --source . --region europe-west4 --allow-unauthenticated
```

The course still works standalone: open `index.html`, or host this folder as static files.
