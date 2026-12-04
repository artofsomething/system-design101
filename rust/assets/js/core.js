/* ==========================================================================
   System Design 101 — core runtime
   --------------------------------------------------------------------------
   Loaded synchronously in <head> on every page, right after course-data.js.

   Responsibilities
     • SD.store     — localStorage wrapper that never throws (falls back to memory)
     • SD.progress  — lesson completion, quiz scores, last visited lesson
     • SD.theme     — light/dark, applied before first paint to avoid a flash
     • SD.course    — lookups over the course registry (lesson by id, neighbours)
     • SD.ready     — "run after the shell is built" hook for modules and lessons
     • App shell    — top bar, sidebar, lesson header, section pills, pager
     • Small UI     — toasts, diagram legends, range <output> binding, shortcuts

   Everything hangs off one global, window.SD, so each file can be a classic
   script that works when opened from file:// (ES modules would not).
   ========================================================================== */
(function () {
  'use strict';

  var SD = (window.SD = window.SD || {});
  var COURSE = window.SD_COURSE;
  if (!COURSE) {
    console.error('[SD] course-data.js must load before core.js');
    return;
  }

  /* ------------------------------------------------------------------------
     Tiny helpers
     ------------------------------------------------------------------------ */

  /** Escape text for safe insertion into innerHTML. */
  SD.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /** querySelector / querySelectorAll shorthands. */
  SD.$ = function (sel, root) { return (root || document).querySelector(sel); };
  SD.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /** Dispatch a namespaced event on window so any widget can react. */
  function emit(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }
  SD.emit = emit;

  /* ------------------------------------------------------------------------
     Storage: a JSON blob under one key. Every access is wrapped in try/catch
     because localStorage can throw (Safari private mode, disabled storage,
     quota exceeded, some browsers on file://). When it fails we keep state in
     memory so the page still works for the current visit.
     ------------------------------------------------------------------------ */
  var KEY = COURSE.storageKey || 'sd101.v1';
  var memoryState = null;
  var storageOk = true;

  function defaultState() {
    return { version: 1, lessons: {}, lastLesson: null, theme: null };
  }

  function readState() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        // Merge onto defaults so new fields added later always exist.
        var s = defaultState();
        for (var k in parsed) if (Object.prototype.hasOwnProperty.call(parsed, k)) s[k] = parsed[k];
        if (!s.lessons || typeof s.lessons !== 'object') s.lessons = {};
        return s;
      }
    } catch (e) {
      storageOk = false;
    }
    return memoryState ? JSON.parse(JSON.stringify(memoryState)) : defaultState();
  }

  function writeState(s) {
    memoryState = s;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(s));
      storageOk = true;
    } catch (e) {
      storageOk = false;
    }
  }

  /** Read-modify-write, then notify listeners. */
  function mutate(fn) {
    var s = readState();
    fn(s);
    writeState(s);
    emit('sd:progress', s);
    return s;
  }

  SD.store = {
    read: readState,
    write: writeState,
    mutate: mutate,
    get available() { return storageOk; }
  };

  /* ------------------------------------------------------------------------
     Course lookups
     ------------------------------------------------------------------------ */
  // Flatten parts → lessons once, keeping a back-reference to each part.
  var flat = [];
  COURSE.parts.forEach(function (part) {
    part.lessons.forEach(function (lesson) {
      lesson.part = part;
      lesson.file = 'lessons/' + lesson.id + '-' + lesson.slug + '.html';
      flat.push(lesson);
    });
  });

  SD.course = {
    data: COURSE,
    lessons: flat,
    total: flat.length,
    lesson: function (id) {
      for (var i = 0; i < flat.length; i++) if (flat[i].id === id) return flat[i];
      return null;
    },
    index: function (id) {
      for (var i = 0; i < flat.length; i++) if (flat[i].id === id) return i;
      return -1;
    },
    neighbours: function (id) {
      var i = SD.course.index(id);
      return { prev: i > 0 ? flat[i - 1] : null, next: i >= 0 && i < flat.length - 1 ? flat[i + 1] : null };
    },
    isReady: function (lesson) { return !!(lesson && lesson.part.ready); },
    /** Relative URL from the current page to a lesson file. */
    href: function (lesson) { return (document.body ? document.body.getAttribute('data-root') || '' : '') + lesson.file; }
  };

  /* ------------------------------------------------------------------------
     Progress API
     ------------------------------------------------------------------------ */
  SD.progress = {
    get: function (id) { return readState().lessons[id] || {}; },
    isDone: function (id) { return !!SD.progress.get(id).done; },

    setDone: function (id, done) {
      mutate(function (s) {
        var l = (s.lessons[id] = s.lessons[id] || {});
        l.done = !!done;
        l.doneAt = done ? Date.now() : null;
      });
    },

    visit: function (id) {
      mutate(function (s) {
        var l = (s.lessons[id] = s.lessons[id] || {});
        l.visitedAt = Date.now();
        s.lastLesson = id;
      });
    },

    /** Store a quiz attempt; keeps last and best score. Returns the lesson record. */
    recordQuiz: function (id, score, total) {
      var out;
      mutate(function (s) {
        var l = (s.lessons[id] = s.lessons[id] || {});
        var q = (l.quiz = l.quiz || { attempts: 0, best: 0, total: total });
        q.attempts += 1;
        q.last = score;
        q.total = total;
        q.best = Math.max(q.best || 0, score);
        q.at = Date.now();
        // Passing the quiz counts as finishing the lesson.
        if (score / total >= COURSE.passMark && !l.done) {
          l.done = true;
          l.doneAt = Date.now();
          l.doneByQuiz = true;
        }
        out = l;
      });
      return out;
    },

    stats: function () {
      var s = readState();
      var done = 0, quizzes = 0, quizSum = 0;
      flat.forEach(function (lesson) {
        var l = s.lessons[lesson.id];
        if (!l) return;
        if (l.done) done++;
        if (l.quiz && l.quiz.total) { quizzes++; quizSum += l.quiz.best / l.quiz.total; }
      });
      return {
        done: done,
        total: flat.length,
        percent: Math.round((done / flat.length) * 100),
        quizzesTaken: quizzes,
        quizAverage: quizzes ? quizSum / quizzes : null,
        lastLesson: s.lastLesson ? SD.course.lesson(s.lastLesson) : null
      };
    },

    partStats: function (part) {
      var s = readState(), done = 0;
      part.lessons.forEach(function (l) { if (s.lessons[l.id] && s.lessons[l.id].done) done++; });
      return { done: done, total: part.lessons.length };
    },

    reset: function () {
      mutate(function (s) {
        var theme = s.theme;
        var fresh = defaultState();
        for (var k in fresh) s[k] = fresh[k];
        s.theme = theme; // keep the theme preference, it isn't "progress"
      });
    }
  };

  /* ------------------------------------------------------------------------
     Theme. Applied immediately (this script runs in <head>) so the page never
     flashes the wrong colours. With no stored choice we follow the OS setting,
     including live changes.
     ------------------------------------------------------------------------ */
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    emit('sd:theme', { theme: t });
  }

  SD.theme = {
    get: function () { return document.documentElement.getAttribute('data-theme') || 'light'; },
    set: function (t) {
      mutate(function (s) { s.theme = t; });
      applyTheme(t);
    },
    toggle: function () { SD.theme.set(SD.theme.get() === 'dark' ? 'light' : 'dark'); }
  };

  (function initTheme() {
    var stored = readState().theme;
    applyTheme(stored || (darkQuery && darkQuery.matches ? 'dark' : 'light'));
    if (darkQuery) {
      var onChange = function (e) { if (!readState().theme) applyTheme(e.matches ? 'dark' : 'light'); };
      if (darkQuery.addEventListener) darkQuery.addEventListener('change', onChange);
      else if (darkQuery.addListener) darkQuery.addListener(onChange);
    }
  })();

  /* ------------------------------------------------------------------------
     Reduced motion — exposed live so simulations can skip tweening.
     ------------------------------------------------------------------------ */
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  SD.reducedMotion = function () { return !!(motionQuery && motionQuery.matches); };

  /* ------------------------------------------------------------------------
     Ready queue. core builds the shell on DOMContentLoaded, then runs every
     callback in registration order. Module scripts (highlight, quiz, sim) and
     lesson scripts register with SD.ready(fn). Late registrations run at once.
     ------------------------------------------------------------------------ */
  var readyQueue = [];
  var isReady = false;
  SD.ready = function (fn) {
    if (isReady) { safeRun(fn); } else { readyQueue.push(fn); }
  };
  function safeRun(fn) {
    try { fn(SD); } catch (e) { console.error('[SD] ready callback failed:', e); }
  }

  /* ------------------------------------------------------------------------
     Toasts
     ------------------------------------------------------------------------ */
  SD.toast = function (message, kind, ms) {
    var host = SD.$('.toasts');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toasts';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    var t = document.createElement('div');
    t.className = 'toast' + (kind ? ' ' + kind : '');
    t.textContent = message;
    host.appendChild(t);
    setTimeout(function () {
      t.classList.add('leaving');
      setTimeout(function () { t.remove(); }, 260);
    }, ms || 2600);
  };

  /* ------------------------------------------------------------------------
     Icons (inline SVG strings, stroke = currentColor)
     ------------------------------------------------------------------------ */
  var ICON = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    moon: '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    sun: '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
  };

  /* ------------------------------------------------------------------------
     Shell construction
     ------------------------------------------------------------------------ */
  function root() { return document.body.getAttribute('data-root') || ''; }
  function currentLessonId() { return document.body.getAttribute('data-lesson'); }

  function buildTopbar() {
    var bar = document.createElement('header');
    bar.className = 'topbar';
    bar.innerHTML =
      '<button class="icon-btn menu-btn" type="button" aria-label="Open lesson menu" aria-controls="sidebar" aria-expanded="false">' + ICON.menu + '</button>' +
      '<a class="brand" href="' + root() + 'index.html"><span class="brand-mark">' + SD.esc(COURSE.brandMark || 'SD') + '</span><span class="brand-name">' + SD.esc(COURSE.title) + '</span></a>' +
      '<div class="topbar-progress" title="Course progress"><div class="progress bar"><span></span></div><span class="pct">0%</span></div>' +
      '<button class="icon-btn theme-btn" type="button" aria-label="Toggle dark mode" title="Toggle dark mode (t)">' + ICON.moon + ICON.sun + '</button>';
    return bar;
  }

  /** Sidebar: summary card + one collapsible group per part. */
  function renderSidebar(nav) {
    var current = currentLessonId();
    var s = readState();
    var st = SD.progress.stats();
    var html =
      '<div class="sidebar-summary">' +
      '<div class="row"><span>Progress</span><strong>' + st.done + ' / ' + st.total + ' lessons</strong></div>' +
      '<div class="progress"><span style="width:' + st.percent + '%"></span></div>' +
      '</div>';

    COURSE.parts.forEach(function (part) {
      var ps = SD.progress.partStats(part);
      html += '<details class="nav-part" open><summary>Part ' + part.number + ' · ' + SD.esc(part.title) +
        '<span class="count">' + ps.done + '/' + ps.total + '</span></summary><ol>';
      part.lessons.forEach(function (lesson) {
        var rec = s.lessons[lesson.id] || {};
        var cls = 'nav-lesson' + (lesson.id === current ? ' current' : '') + (rec.done ? ' done' : '');
        var state = '';
        if (!part.ready) state = '<span class="badge">soon</span>';
        else if (rec.done) state = '✓';
        else if (rec.quiz) state = rec.quiz.best + '/' + rec.quiz.total;
        var inner = '<span class="num">' + lesson.id + '</span><span class="t">' + SD.esc(lesson.title) + '</span><span class="state">' + state + '</span>';
        if (part.ready) {
          html += '<li><a class="' + cls + '" href="' + root() + lesson.file + '"' + (lesson.id === current ? ' aria-current="page"' : '') + '>' + inner + '</a></li>';
        } else {
          html += '<li><span class="' + cls + ' locked" title="Coming in a later phase">' + inner + '</span></li>';
        }
      });
      html += '</ol></details>';
    });
    nav.innerHTML = html;
  }

  function updateTopProgress() {
    var st = SD.progress.stats();
    var bar = SD.$('.topbar-progress .bar > span');
    var pct = SD.$('.topbar-progress .pct');
    if (bar) bar.style.width = st.percent + '%';
    if (pct) pct.textContent = st.percent + '%';
  }

  /** Lesson header (eyebrow, title, summary, meta, section pills). */
  function buildLessonHead(article, lesson) {
    var idx = SD.course.index(lesson.id) + 1;
    var head = document.createElement('header');
    head.className = 'lesson-head';
    head.innerHTML =
      '<p class="eyebrow">Part ' + lesson.part.number + ' · ' + SD.esc(lesson.part.title) + ' — Lesson ' + idx + ' of ' + SD.course.total + '</p>' +
      '<h1>' + SD.esc(lesson.title) + '</h1>' +
      '<p class="lede">' + SD.esc(lesson.summary) + '</p>' +
      '<div class="lesson-meta">' +
      '<span>⏱ ~' + lesson.minutes + ' min</span>' +
      '<span>▶ ' + SD.esc(lesson.sim) + '</span>' +
      '<span class="spacer"></span>' +
      '<button type="button" class="btn btn-sm mark-done" data-mark-done></button>' +
      '</div>';

    // Section pills come from <section class="block" data-title="..."> in the lesson.
    var sections = SD.$$('section.block[data-title]', article);
    if (sections.length) {
      var pills = document.createElement('nav');
      pills.className = 'section-pills';
      pills.setAttribute('aria-label', 'Sections in this lesson');
      pills.innerHTML = sections.map(function (sec) {
        if (!sec.id) sec.id = sec.getAttribute('data-title').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return '<a href="#' + sec.id + '">' + SD.esc(sec.getAttribute('data-title')) + '</a>';
      }).join('');
      head.appendChild(pills);
      watchSections(pills, sections);
    }
    article.insertBefore(head, article.firstChild);
  }

  /** Highlight the pill of the section currently in view. */
  function watchSections(pills, sections) {
    if (!('IntersectionObserver' in window)) return;
    var links = SD.$$('a', pills);
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      var activeId = null;
      for (var i = 0; i < sections.length; i++) {
        if (visible[sections[i].id]) { activeId = sections[i].id; break; }
      }
      if (!activeId) return;
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + activeId;
        a.classList.toggle('active', on);
        if (on && a.scrollIntoView && pills.scrollWidth > pills.clientWidth) {
          pills.scrollLeft = a.offsetLeft - pills.clientWidth / 2 + a.clientWidth / 2;
        }
      });
    }, { rootMargin: '-120px 0px -55% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  }

  /** Lesson footer: completion card + prev/next pager. */
  function buildLessonFoot(article, lesson) {
    var n = SD.course.neighbours(lesson.id);
    var foot = document.createElement('footer');
    foot.className = 'lesson-foot';

    function pagerItem(l, dir) {
      if (!l) return dir === 'next' ? '<a class="next" href="' + root() + 'index.html">Back to<strong>Course map</strong></a>' : '';
      var label = (dir === 'prev' ? '← Previous' : 'Next →');
      var body = label + '<strong>' + l.id + ' · ' + SD.esc(l.title) + '</strong>';
      if (!SD.course.isReady(l)) return '<span class="' + dir + '">' + body + '<em class="muted"> coming soon</em></span>';
      return '<a class="' + dir + '" href="' + root() + l.file + '" data-pager="' + dir + '">' + body + '</a>';
    }

    foot.innerHTML =
      '<div class="complete-row"><p>Finished the lesson? Passing the quiz (' + Math.round(COURSE.passMark * 100) + '%+) marks it complete automatically.</p>' +
      '<button type="button" class="btn mark-done" data-mark-done></button></div>' +
      '<nav class="pager" aria-label="Lesson navigation">' + pagerItem(n.prev, 'prev') + pagerItem(n.next, 'next') + '</nav>';
    article.appendChild(foot);
  }

  /** Keep every "mark complete" button in sync with stored state. */
  function syncDoneButtons() {
    var id = currentLessonId();
    if (!id) return;
    var done = SD.progress.isDone(id);
    SD.$$('[data-mark-done]').forEach(function (b) {
      b.textContent = done ? '✓ Completed' : 'Mark complete';
      b.classList.toggle('is-done', done);
      b.setAttribute('aria-pressed', String(done));
    });
  }

  /** Thin bar under the top bar that tracks scroll position in the lesson. */
  function initReadingProgress() {
    var el = document.createElement('div');
    el.className = 'reading-progress';
    el.innerHTML = '<span></span>';
    document.body.appendChild(el);
    var bar = el.firstChild;
    var ticking = false;
    function update() {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  function buildShell() {
    var body = document.body;
    var lessonId = currentLessonId();
    var lesson = lessonId ? SD.course.lesson(lessonId) : null;

    // Move the page's own content into <main>. Script elements that already
    // ran are moved too; that is harmless (scripts never execute twice).
    var main = document.createElement('main');
    main.className = 'main';
    main.id = 'main';
    main.tabIndex = -1;
    while (body.firstChild) main.appendChild(body.firstChild);

    var skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#main';
    skip.textContent = 'Skip to content';

    var nav = document.createElement('nav');
    nav.className = 'sidebar';
    nav.id = 'sidebar';
    nav.setAttribute('aria-label', 'Course lessons');
    renderSidebar(nav);

    var scrim = document.createElement('div');
    scrim.className = 'scrim';

    var layout = document.createElement('div');
    layout.className = 'layout';
    layout.appendChild(nav);
    layout.appendChild(scrim);
    layout.appendChild(main);

    body.appendChild(skip);
    body.appendChild(buildTopbar());
    body.appendChild(layout);

    // Lesson-only chrome
    if (lesson) {
      var article = SD.$('article.lesson', main);
      if (article) {
        buildLessonHead(article, lesson);
        buildLessonFoot(article, lesson);
      }
      document.title = lesson.id + ' · ' + lesson.title + ' — ' + COURSE.title;
      SD.progress.visit(lesson.id);
      initReadingProgress();
      syncDoneButtons();
    }

    // Scroll the current lesson into view inside the sidebar.
    var cur = SD.$('.nav-lesson.current', nav);
    if (cur) nav.scrollTop = cur.offsetTop - nav.clientHeight / 3;

    updateTopProgress();
    wireShellEvents();
  }

  /* ------------------------------------------------------------------------
     Shell events: menu, theme, mark-complete, keyboard shortcuts
     ------------------------------------------------------------------------ */
  function setNavOpen(open) {
    document.body.classList.toggle('nav-open', open);
    var btn = SD.$('.menu-btn');
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }

  function wireShellEvents() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.menu-btn')) { setNavOpen(!document.body.classList.contains('nav-open')); return; }
      if (t.closest('.scrim')) { setNavOpen(false); return; }
      if (t.closest('.theme-btn')) { SD.theme.toggle(); return; }
      if (t.closest('[data-mark-done]')) {
        var id = currentLessonId();
        var next = !SD.progress.isDone(id);
        SD.progress.setDone(id, next);
        SD.toast(next ? 'Lesson marked complete.' : 'Lesson marked as not complete.', next ? 'ok' : '');
        return;
      }
      if (t.closest('.sidebar a')) setNavOpen(false);
    });

    // Keyboard: [ and ] for prev/next lesson, t for theme, Esc closes the menu.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setNavOpen(false); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
      if (e.key === '[' || e.key === ']') {
        var link = SD.$('[data-pager="' + (e.key === '[' ? 'prev' : 'next') + '"]');
        if (link) location.href = link.href;
      } else if (e.key === 't') {
        SD.theme.toggle();
      }
    });

    // Re-render progress UI whenever progress changes (here or in another tab).
    window.addEventListener('sd:progress', refreshProgressUI);
    window.addEventListener('storage', function (e) {
      if (e.key === KEY) {
        refreshProgressUI();
        var t = readState().theme;
        if (t && t !== SD.theme.get()) applyTheme(t);
      }
    });
  }

  function refreshProgressUI() {
    var nav = SD.$('#sidebar');
    if (nav) {
      var scroll = nav.scrollTop;
      // Preserve which part groups the user collapsed.
      var closed = SD.$$('.nav-part', nav).map(function (d) { return !d.open; });
      renderSidebar(nav);
      SD.$$('.nav-part', nav).forEach(function (d, i) { if (closed[i]) d.open = false; });
      nav.scrollTop = scroll;
    }
    updateTopProgress();
    syncDoneButtons();
  }

  /* ------------------------------------------------------------------------
     Content enhancements that any page can use declaratively
     ------------------------------------------------------------------------ */

  /** <div class="legend" data-items="client lb server"></div> → colour legend. */
  SD.renderLegends = function (scope) {
    SD.$$('.legend[data-items]', scope).forEach(function (el) {
      el.innerHTML = el.getAttribute('data-items').split(/\s+/).filter(Boolean).map(function (type) {
        var label = COURSE.components[type] || type;
        return '<span class="legend-item"><span class="legend-swatch" style="--c: var(--c-' + type + ')"></span>' + SD.esc(label) + '</span>';
      }).join('');
    });
  };

  /**
   * Range inputs with a paired <output for="inputId">: keep the label live.
   * Optional data-unit (suffix) and data-format ("pct" multiplies by 100,
   * "x" adds a multiplier sign, "k" uses thousands separators).
   */
  SD.bindOutputs = function (scope) {
    SD.$$('output[for]', scope).forEach(function (out) {
      var input = document.getElementById(out.getAttribute('for'));
      if (!input || input._sdBound) return;
      input._sdBound = true;
      var render = function () {
        var v = parseFloat(input.value);
        var fmt = input.getAttribute('data-format');
        var unit = input.getAttribute('data-unit') || '';
        var text;
        if (fmt === 'pct') text = Math.round(v * 100) + '%';
        else if (fmt === 'x') text = v + '×';
        else if (fmt === 'k') text = v.toLocaleString('en-US');
        else text = String(input.value);
        out.textContent = text + unit;
      };
      input.addEventListener('input', render);
      render();
    });
  };

  /** Shared arrowhead markers so any SVG can use marker-end="url(#sd-arrow)". */
  function injectSvgDefs() {
    var holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    holder.setAttribute('width', '0');
    holder.setAttribute('height', '0');
    holder.setAttribute('aria-hidden', 'true');
    holder.style.position = 'absolute';
    holder.innerHTML =
      '<defs>' +
      marker('sd-arrow', '') + marker('sd-arrow-accent', 'accent') + marker('sd-arrow-bad', 'bad') +
      '</defs>';
    document.body.appendChild(holder);

    function marker(id, cls) {
      return '<marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
        '<path class="sd-arrowhead ' + cls + '" d="M0,0 L10,5 L0,10 z"/></marker>';
    }
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function boot() {
    buildShell();
    injectSvgDefs();
    SD.renderLegends(document);
    SD.bindOutputs(document);
    isReady = true;
    var q = readyQueue;
    readyQueue = [];
    q.forEach(safeRun);
    // Honour a #hash after the shell has shifted layout.
    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
