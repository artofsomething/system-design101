# System Design 101 — interactive course

Plain HTML, CSS and vanilla JavaScript. No build step, no frameworks, no CDN.
Open `index.html` by double-clicking it.

## Deploy to Google Cloud Run

The site is static and served by nginx in a small container (`Dockerfile`,
`nginx/default.conf.template`). nginx listens on the `$PORT` Cloud Run provides,
gzips text, sends security headers, and marks HTML `no-cache` so a new deploy
shows up right away.

From this folder:

```bash
gcloud run deploy system-design-101 --source . --region europe-west4 --allow-unauthenticated
```

`--source .` uploads the folder, builds the image with Cloud Build and deploys it.
The first run may ask to enable the Cloud Run, Cloud Build and Artifact Registry
APIs and to create a repository: answer yes. Leave out `--allow-unauthenticated`
to keep the site private (access then needs IAM). Run the same command again to
publish updates, e.g. after a new Part is added.

Optional, cheap settings for a personal site:

```bash
gcloud run services update system-design-101 --region europe-west4 --min-instances 0 --max-instances 2
```

Test the container locally first:

```bash
docker build -t sd101 . && docker run --rm -p 8080:8080 sd101
```

Then open http://localhost:8080.

Progress is stored in each browser's localStorage per site address, so progress
made from the local files does not carry over to the deployed URL.

## Delivery phases

| Phase | Contents | Status |
|---|---|---|
| 1 | Outline, file structure, shared CSS/JS, home page, component showcase | ✅ done |
| 2 | Part 1 – Foundations (lessons 01–04) + Java examples | ✅ done |
| 3 | Part 2 – Small scale (05–10) | ✅ done |
| 4 | Part 3 – Large scale (11–19) | next |
| 5 | Part 4 – Dynamic systems (20–24) | |
| 6 | Part 5 – Case studies (25–29) | |

## File structure

```
index.html                     Course map, progress overview, reset
README.md                      This file
assets/
  css/course.css               Tokens (light/dark), shell, diagrams, sims, code, quiz
  js/course-data.js            Course registry: parts, lessons, component colours
  js/core.js                   Storage, progress, theme, shell (sidebar, header, pager), toasts
  js/highlight.js              Tiny syntax highlighter (go, java, js, sql, bash, json, yaml, http), copy, Run, language tabs
  js/quiz.js                   Quiz engine with instant feedback and saved scores
  js/sim.js                    Simulation toolkit: Loop, tween, packets, LineChart, Log, RNG, hashing
lessons/
  00-showcase.html             Every component in use; also the lesson template
  01-what-is-system-design.html  02-core-metrics.html  03-estimation.html  04-networking.html
  05-single-server.html  06-scaling.html  07-databases.html  08-caching.html
  09-load-balancers.html  10-stateless.html
  11-… 29-payments.html          (added part by part)
```

One file per lesson, not per Part: every lesson has its own simulation and a single
Part file would run to several thousand lines.

## How a lesson page is put together

```html
<head>
  <link rel="stylesheet" href="../assets/css/course.css">
  <script src="../assets/js/course-data.js"></script>
  <script src="../assets/js/core.js"></script>          <!-- applies theme before paint -->
</head>
<body data-root="../" data-lesson="08">                 <!-- id from course-data.js -->
  <article class="lesson">
    <section class="block" id="concept" data-title="Concept">…</section>
    <section class="block" id="diagram" data-title="Diagram">…</section>
    <section class="block" id="simulation" data-title="Simulation">…</section>
    <section class="block" id="code" data-title="Code">…</section>
    <section class="block" id="tradeoffs" data-title="Trade-offs">…</section>
    <section class="block" id="interview" data-title="Interview">…</section>
    <section class="block" id="quiz" data-title="Quiz">…</section>
    <section class="block" id="takeaways" data-title="Takeaways">…</section>
  </article>
  <script src="../assets/js/highlight.js"></script>
  <script src="../assets/js/quiz.js"></script>
  <script src="../assets/js/sim.js"></script>
  <script>SD.ready(function () { /* lesson simulation + SD.quiz(...) */ });</script>
</body>
```

Code examples in several languages go in a tab group; the chosen language is remembered across pages:

```html
<div class="code-group">
  <script type="text/plain" class="code" data-lang="go" data-title="main.go">…</script>
  <script type="text/plain" class="code" data-lang="java" data-title="Main.java">…</script>
  <script type="text/plain" class="code" data-lang="js" data-run>…</script>
</div>
```

`core.js` builds the sidebar, top bar, lesson header (from the registry), section pills,
"mark complete" button and prev/next pager. To publish a Part, set `ready: true` on it in
`course-data.js`.

Progress is stored under the `sd101.v1` key in localStorage. Every access is wrapped
in try/catch, and if storage is blocked the course keeps progress in memory for that visit.

## Full course outline

Every lesson has the same eight sections: concept + analogy, SVG diagram, interactive simulation,
code (Go and Java in tabs, plus runnable JS where useful), trade-offs table, interview questions, quiz, key takeaways.

### Part 1 – Foundations
| # | Lesson | Simulation |
|---|---|---|
| 01 | What system design is; the approach: requirements → estimates → high-level design → deep dive → trade-offs | Design-interview stepper: toggle requirements and watch the architecture react |
| 02 | Core metrics: latency, throughput, availability (nines), durability, consistency | Latency histogram (p50/p95/p99) + availability composer for serial/parallel components |
| 03 | Back-of-the-envelope estimation (QPS, storage, bandwidth) | Live capacity calculator: DAU, peak factor, read/write ratio, object size, retention |
| 04 | Networking: DNS, HTTP/HTTPS, TCP vs UDP, REST vs gRPC vs WebSocket | Request waterfall (DNS → TCP → TLS → HTTP) with RTT slider; polling vs WebSocket |

### Part 2 – Small scale
| # | Lesson | Simulation |
|---|---|---|
| 05 | Single-server architecture and where it breaks | Raise users on one server; watch CPU, queue length, p99 explode near saturation |
| 06 | Vertical vs horizontal scaling | Capacity + cost planner comparing scale-up and scale-out |
| 07 | Databases: SQL vs NoSQL, indexing, transactions, ACID vs BASE | B-tree index vs full scan; isolation-level anomaly playground |
| 08 | Caching: cache-aside, write-through, write-back, TTL, LRU/LFU, stampede | Cache size + policy on a Zipf request stream with live hit ratio; stampede demo |
| 09 | Load balancers: round robin, least connections, consistent hashing, health checks | Send requests, watch distribution, kill a server |
| 10 | Stateless services and session management | Kill a server and see who gets logged out under sticky vs shared-store vs token sessions |

### Part 3 – Large scale
| # | Lesson | Simulation |
|---|---|---|
| 11 | Replication: leader-follower, multi-leader, replication lag | Write to the leader, watch follower lag, read stale data |
| 12 | Sharding & partitioning, hot keys | Add/remove nodes: modulo vs consistent hashing data movement; hot-key heatmap |
| 13 | CAP, PACELC, consistency models | Partition the replicas, choose CP or AP, see what clients read |
| 14 | CDN and edge caching | World map: toggle CDN, compare latency and origin load |
| 15 | Message queues & event streaming; delivery guarantees | Partitions, consumer groups, offsets; crash a consumer and watch redelivery |
| 16 | Microservices vs monolith, API gateway, service discovery | Compose a call graph; watch latency and failure probability compound |
| 17 | Rate limiting: token bucket, leaky bucket, sliding window | Fire bursts; watch the bucket fill and drain, algorithms side by side |
| 18 | Distributed IDs, locks, consensus (Raft) | Snowflake ID decoder; lock with fencing tokens; Raft leader election |
| 19 | Observability: logs, metrics, traces, SLIs/SLOs/SLAs | Trace waterfall + error-budget burn-rate calculator |

### Part 4 – Dynamic systems
| # | Lesson | Simulation |
|---|---|---|
| 20 | Autoscaling: reactive vs predictive, metrics, cooldowns, thrashing | Traffic slider drives an autoscaler with provisioning lag and cooldown |
| 21 | Backpressure, load shedding, graceful degradation | Overload a service with/without bounded queues and shedding |
| 22 | Retries + backoff + jitter, timeouts, circuit breaker, bulkhead | Inject failures: breaker closed → open → half-open; retry timing plot |
| 23 | Feedback loops and failure cascades | Short outage → retry storm that keeps the system down (metastable failure) |
| 24 | Chaos engineering and failover | Fail a region; compare active-passive vs active-active on RTO and RPO |

### Part 5 – Case studies (each evolved from 1K → 1M → 100M users)
| # | Lesson | Simulation |
|---|---|---|
| 25 | URL shortener | Scale slider morphs the architecture; base62 encoder |
| 26 | Chat app (WebSocket, presence, delivery) | Message delivery with acks, offline users, reconnects |
| 27 | News feed (fan-out on write vs read) | Fan-out cost calculator with a celebrity toggle |
| 28 | Ride-hailing / food delivery (geospatial, matching) | Geohash grid with moving drivers; nearest-driver matching |
| 29 | Payment system (idempotency, ledger, exactly-once) | Retry payments with/without idempotency keys; ledger balance |

## Shared JS API (quick reference)

| API | Purpose |
|---|---|
| `SD.ready(fn)` | Run after the shell is built (use for all lesson code) |
| `SD.progress.get / setDone / recordQuiz / stats / reset` | Progress tracking |
| `SD.theme.toggle()` | Light/dark |
| `SD.quiz(el, { questions })` | Quiz with feedback and saved best score |
| `SD.highlight(code, lang)` | Highlight a string (blocks are auto-enhanced) |
| `new SD.Loop(step, { el, onState })` | rAF loop; `step(dt, t)` in simulated seconds; `.speed` |
| `SD.packet(svg, points, opts)` | Animate a dot along a path → Promise |
| `SD.tween(opts)` | One-off animation (instant with reduced motion) |
| `new SD.LineChart(canvas, opts)` | Rolling multi-series chart, theme-aware |
| `new SD.Log(ul)` | Newest-first event log |
| `SD.rng(seed)` | Seeded random: `int`, `pick`, `chance`, `exp`, `normal`, `zipf` |
| `SD.hash32(str)` | FNV-1a hash for sharding sims |
| `SD.fmt.num / bytes / bps / ms / pct / duration` | Formatting |
| `SD.h(tag, attrs, kids)` / `SD.s(...)` / `SD.svgNode(opts)` | DOM/SVG builders |
| `SD.toast(msg, kind)` | Notification |
