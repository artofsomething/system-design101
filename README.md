# Learning Hub: interactive courses for full-stack and mobile developers

One repository, three courses, one Cloud Run container. Plain HTML, CSS and vanilla
JavaScript: no build step, no frameworks, no CDN. Every page opens by double-clicking.

| URL path | Course | Folder | Code languages |
|---|---|---|---|
| `/` | Landing page: all courses, published parts, your progress | `index.html` | — |
| `/system-design/` | System Design 101 | `system-design/` | Go, Java, JavaScript |
| `/mobile-system-design/` | Mobile System Design 101 | `mobile-system-design/` | Kotlin, Swift, Flutter (Dart), React Native (TS), JavaScript |
| `/rust/` | Rust 101: from scratch to web & mobile projects | `rust/` | Rust (+ Go, TypeScript, Kotlin, Swift, Dart comparisons) |

Each course is self-contained: its own `assets/` (CSS + JS engine), `lessons/`,
course map and README with the full outline. Progress is stored per course
(`sd101.v1`, `msd101.v1` and `rust101.v1` in localStorage), so they never mix.

## Repository layout

```
index.html                    landing page (reads every course's registry)
system-design/                System Design 101
  index.html  assets/  lessons/  README.md
mobile-system-design/         Mobile System Design 101
  index.html  assets/  lessons/  README.md
rust/                         Rust 101
  index.html  assets/  lessons/  README.md
Dockerfile                    nginx image serving everything above
nginx/default.conf.template   $PORT from Cloud Run, gzip, caching, security headers
.claude/launch.json           local preview server (python http.server)
```

The courses share the same engine design but each keeps its own copy of
`assets/`, so they can evolve separately. A fix to shared code (core.js, quiz.js,
sim.js, course.css) has to be copied to the other courses if they should get it too.

## Development phases (independent per course)

Publishing a Part means setting `ready: true` for it in that course's
`assets/js/course-data.js`. The landing page reads those flags, so it always shows
what is live.

### System Design 101 (`system-design/`)
| Phase | Contents | Status |
|---|---|---|
| 1 | Outline, shared CSS/JS, home page, showcase | ✅ done |
| 2 | Part 1 – Foundations (01–04) | ✅ done |
| 3 | Part 2 – Small scale (05–10) | ✅ done |
| 4 | Part 3 – Large scale (11–19) | ✅ done |
| 5 | Part 4 – Dynamic systems (20–24) | ✅ done |
| 6 | Part 5 – Case studies (25–29) | ✅ done |

### Mobile System Design 101 (`mobile-system-design/`)
| Phase | Contents | Status |
|---|---|---|
| 1 | Outline, shared CSS/JS (+ Kotlin/Swift/Dart/TS highlighting), home page, showcase | ✅ done |
| 2 | Part 1 – Foundations (01–04) | ✅ done |
| 3 | Part 2 – Data on the device (05–08) | ✅ done |
| 4 | Part 3 – Talking to the backend (09–12) | ✅ done |
| 5 | Part 4 – Shipping and operating at scale (13–16) | ✅ done |
| 6 | Part 5 – Case studies (17–21) | ✅ done |

### Rust 101 (`rust/`)
| Phase | Contents | Status |
|---|---|---|
| 1 | Outline, engine (+ Rust/TOML highlighting, Playground button, memory-diagram colours), home page, showcase | ✅ done |
| 2 | Part 1 – Rust from scratch (01–07) | ✅ done |
| 3 | Part 2 – Going deeper (08–13) | ✅ done |
| 4 | Part 3 – Web development projects (14–19) | next |
| 5 | Part 4 – Mobile development projects (20–24) | |

## Run locally

Double-click `index.html`, or serve the folder:

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Deploy to Google Cloud Run

From the repository root:

```bash
gcloud run deploy learning-hub --source . --region europe-west4 --allow-unauthenticated
```

Run the same command again to publish updates. Test the container locally first:

```bash
docker build -t learning-hub . && docker run --rm -p 8080:8080 learning-hub
```

Then open http://localhost:8080.

The site is static, so free static hosts work too (Cloudflare Pages, GitHub Pages,
Firebase Hosting): publish the repository root with no build command.

## Adding another course later

Create a new folder (copy one course's `assets/` as a starting point, with a new
`storageKey` in its `course-data.js`), add three `COPY` lines to the `Dockerfile`,
add it to the `COURSES` list in the landing `index.html`, and add its path to the
`/lessons/` redirect in `nginx/default.conf.template`.
