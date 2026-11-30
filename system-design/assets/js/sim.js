/* ==========================================================================
   System Design 101 — simulation toolkit
   --------------------------------------------------------------------------
   Small, dependency-free building blocks shared by every lesson's widget:

     SD.h(tag, attrs, children)       build HTML elements
     SD.s(tag, attrs, children)       build SVG elements (correct namespace)
     SD.fmt.*                         number / bytes / ms / % / duration formatting
     SD.rng(seed)                     seeded random: int, pick, chance, exp, normal, zipf
     SD.hash32(str)                   FNV-1a 32-bit hash (for sharding / consistent hashing)
     new SD.Loop(step)                requestAnimationFrame loop with dt, speed, auto-pause
     SD.tween(opts)                   one-off animation that respects reduced motion
     SD.packet(svg, points, opts)     animate a dot along a polyline → Promise
     new SD.LineChart(canvas, opts)   rolling multi-series line chart on <canvas>
     new SD.Log(listEl, opts)         capped, newest-first event log

   Design rules followed by all sims:
     • Simulation state is updated in step(dt) using *simulated* seconds, so
       the speed slider and pausing behave consistently.
     • Rendering reads state; it never mutates it.
     • With prefers-reduced-motion, packets jump instead of gliding and the
       state still updates — the lesson remains fully usable.
   ========================================================================== */
(function () {
  'use strict';
  var SD = (window.SD = window.SD || {});
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ------------------------------------------------------------------------
     DOM builders
     attrs: plain attributes, plus
       class   string
       text    textContent
       html    innerHTML (only for trusted strings we write ourselves)
       style   object or string
       on      { click: fn, input: fn }
     children: Node | string | array of those
     ------------------------------------------------------------------------ */
  function build(el, attrs, children) {
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'class') el.setAttribute('class', v);
      else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach(function (p) { el.style.setProperty(p, v[p]); });
      else if (k === 'on') Object.keys(v).forEach(function (ev) { el.addEventListener(ev, v[ev]); });
      else el.setAttribute(k, v === true ? '' : v);
    });
    [].concat(children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return el;
  }
  SD.h = function (tag, attrs, children) { return build(document.createElement(tag), attrs, children); };
  SD.s = function (tag, attrs, children) { return build(document.createElementNS(SVGNS, tag), attrs, children); };

  /** Convenience: an SVG node group (<g class="node TYPE">) with a rect and label. */
  SD.svgNode = function (opts) {
    // opts: { type, x, y, w, h, label, sub, rx }
    var w = opts.w || 110, h = opts.h || 48;
    var g = SD.s('g', { class: 'node ' + (opts.type || 'server'), transform: 'translate(' + opts.x + ',' + opts.y + ')' });
    g.appendChild(SD.s('rect', { width: w, height: h, rx: opts.rx === undefined ? 9 : opts.rx }));
    if (opts.sub) {
      g.appendChild(SD.s('text', { x: w / 2, y: h / 2 - 7, text: opts.label }));
      g.appendChild(SD.s('text', { class: 'sub', x: w / 2, y: h / 2 + 10, text: opts.sub }));
    } else {
      g.appendChild(SD.s('text', { x: w / 2, y: h / 2, text: opts.label }));
    }
    // Centre and anchor points are handy for drawing edges and packets.
    g.cx = opts.x + w / 2; g.cy = opts.y + h / 2;
    g.left = { x: opts.x, y: opts.y + h / 2 };
    g.right = { x: opts.x + w, y: opts.y + h / 2 };
    g.top = { x: opts.x + w / 2, y: opts.y };
    g.bottom = { x: opts.x + w / 2, y: opts.y + h };
    return g;
  };

  /* ------------------------------------------------------------------------
     Formatting
     ------------------------------------------------------------------------ */
  function trim(n, digits) {
    // 3 significant-ish digits without trailing zeros: 1.50 → 1.5, 12.0 → 12
    var s = n.toFixed(digits === undefined ? (n < 10 ? 2 : n < 100 ? 1 : 0) : digits);
    return s.indexOf('.') >= 0 ? s.replace(/\.?0+$/, '') : s;
  }

  SD.fmt = {
    /** 1234 → "1.23K", 5.4e9 → "5.4B" */
    num: function (n, digits) {
      if (!isFinite(n)) return '∞';
      var a = Math.abs(n), units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
      for (var i = 0; i < units.length; i++) if (a >= units[i][0]) return trim(n / units[i][0], digits) + units[i][1];
      return trim(n, digits === undefined ? (a < 10 && a % 1 ? 2 : 0) : digits);
    },
    /** Integer with thousands separators: 1234567 → "1,234,567" */
    int: function (n) { return Math.round(n).toLocaleString('en-US'); },
    /** Bytes in decimal units by default (1 KB = 1000 B), as used in estimates. */
    bytes: function (b, binary) {
      var base = binary ? 1024 : 1000;
      var units = binary ? ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB'] : ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
      var i = 0;
      while (Math.abs(b) >= base && i < units.length - 1) { b /= base; i++; }
      return trim(b) + ' ' + units[i];
    },
    /** Bits per second: 1.2e9 → "1.2 Gbps" */
    bps: function (bitsPerSec) {
      var units = ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps'], i = 0;
      while (bitsPerSec >= 1000 && i < units.length - 1) { bitsPerSec /= 1000; i++; }
      return trim(bitsPerSec) + ' ' + units[i];
    },
    /** Milliseconds: 0.25 → "250 µs", 1500 → "1.5 s" */
    ms: function (ms) {
      if (!isFinite(ms)) return '∞';
      if (ms < 1) return trim(ms * 1000) + ' µs';
      if (ms < 1000) return trim(ms) + ' ms';
      return trim(ms / 1000) + ' s';
    },
    /** Ratio 0..1 → "95.1%" */
    pct: function (r, digits) { return (r * 100).toFixed(digits === undefined ? 1 : digits) + '%'; },
    /** Seconds → "8h 45m", "5m 15s", "31.5 s", "3.65 days" */
    duration: function (sec) {
      if (!isFinite(sec)) return '∞';
      if (sec < 1) return trim(sec * 1000) + ' ms';
      if (sec < 60) return trim(sec) + ' s';
      if (sec < 3600) return Math.floor(sec / 60) + 'm ' + Math.round(sec % 60) + 's';
      if (sec < 86400) return Math.floor(sec / 3600) + 'h ' + Math.round((sec % 3600) / 60) + 'm';
      return trim(sec / 86400) + ' days';
    }
  };

  /* ------------------------------------------------------------------------
     Seeded random numbers (mulberry32). Seeding makes a sim reproducible:
     "reset" replays the same request stream so comparisons are fair.
     ------------------------------------------------------------------------ */
  SD.rng = function (seed) {
    var a = (seed === undefined ? Date.now() : seed) >>> 0;
    var zipfCache = {};

    function next() {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    return {
      next: next,
      /** Integer in [min, max] inclusive. */
      int: function (min, max) { return min + Math.floor(next() * (max - min + 1)); },
      range: function (min, max) { return min + next() * (max - min); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      chance: function (p) { return next() < p; },
      /** Exponential inter-arrival time for a Poisson process with `rate` events/sec. */
      exp: function (rate) { return -Math.log(1 - next()) / rate; },
      /** Normal distribution via Box–Muller. */
      normal: function (mean, sd) {
        var u = 1 - next(), v = next();
        return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      },
      /**
       * Zipf-distributed item index in [0, n). Real workloads are skewed: a few
       * keys get most traffic. s≈1 is typical; higher s = more skew.
       * We precompute the CDF once per (n, s) and binary-search it.
       */
      zipf: function (n, s) {
        var key = n + ':' + s;
        var cdf = zipfCache[key];
        if (!cdf) {
          cdf = new Float64Array(n);
          var sum = 0;
          for (var i = 0; i < n; i++) { sum += 1 / Math.pow(i + 1, s); cdf[i] = sum; }
          for (var j = 0; j < n; j++) cdf[j] /= sum;
          zipfCache[key] = cdf;
        }
        var r = next(), lo = 0, hi = n - 1;
        while (lo < hi) { var mid = (lo + hi) >> 1; if (cdf[mid] < r) lo = mid + 1; else hi = mid; }
        return lo;
      }
    };
  };

  /** FNV-1a 32-bit hash → unsigned int. Fast, decent spread, fine for teaching. */
  SD.hash32 = function (str) {
    var h = 0x811c9dc5;
    str = String(str);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    // Final avalanche so similar keys ("user1","user2") land far apart on a ring.
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
    return h >>> 0;
  };

  SD.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  SD.lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ------------------------------------------------------------------------
     Loop: a requestAnimationFrame driver.
       step(dt, simTime) — dt is in simulated seconds (real dt × speed)
     Pauses automatically when the tab is hidden, and clamps big dt jumps
     (e.g. after a long frame) so a sim never "teleports" through time.
     Optional `el`: pause while that element is off-screen.
     ------------------------------------------------------------------------ */
  SD.Loop = function (step, opts) {
    opts = opts || {};
    var self = this;
    this.speed = opts.speed || 1;
    this.running = false;
    this.time = 0;
    var last = 0, raf = 0, visible = true;

    function frame(now) {
      raf = 0;
      if (!self.running) return;
      var dt = Math.min(0.1, (now - last) / 1000); // max 100 ms per frame
      last = now;
      if (visible && !document.hidden) {
        var sdt = dt * self.speed;
        self.time += sdt;
        step(sdt, self.time);
      }
      raf = requestAnimationFrame(frame);
    }

    this.start = function () {
      if (self.running) return self;
      self.running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
      if (opts.onState) opts.onState(true);
      return self;
    };
    this.stop = function () {
      self.running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (opts.onState) opts.onState(false);
      return self;
    };
    this.toggle = function () { return self.running ? self.stop() : self.start(); };
    this.reset = function () { self.time = 0; return self; };

    if (opts.el && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) last = performance.now(); // avoid a dt spike when scrolling back
      }).observe(opts.el);
    }
  };

  /* ------------------------------------------------------------------------
     Easing + tween
     ------------------------------------------------------------------------ */
  SD.ease = {
    linear: function (t) { return t; },
    inOut: function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    out: function (t) { return 1 - Math.pow(1 - t, 3); }
  };

  /**
   * SD.tween({ duration: ms, ease, onUpdate(t), onDone }) → { cancel() }
   * With reduced motion the tween completes on the next frame.
   */
  SD.tween = function (o) {
    var dur = SD.reducedMotion && SD.reducedMotion() ? 0 : (o.duration || 400);
    var ease = o.ease || SD.ease.inOut;
    var start = performance.now(), raf = 0, cancelled = false;
    function tick(now) {
      if (cancelled) return;
      var t = dur ? Math.min(1, (now - start) / dur) : 1;
      if (o.onUpdate) o.onUpdate(ease(t));
      if (t < 1) raf = requestAnimationFrame(tick);
      else if (o.onDone) o.onDone();
    }
    raf = requestAnimationFrame(tick);
    return { cancel: function () { cancelled = true; cancelAnimationFrame(raf); } };
  };

  /**
   * Animate a dot along a polyline inside an SVG.
   *   SD.packet(svg, [{x,y},{x,y},...], { className: 'packet ok', r: 5, duration: 600 })
   * Resolves when it arrives; the dot removes itself unless keep: true.
   * The speed is constant across segments (duration covers the whole path).
   */
  SD.packet = function (svg, points, opts) {
    opts = opts || {};
    var dot = SD.s('circle', { class: opts.className || 'packet', r: opts.r || 5, cx: points[0].x, cy: points[0].y });
    (opts.layer || svg).appendChild(dot);

    // Pre-compute cumulative segment lengths for constant-speed interpolation.
    var lens = [0];
    for (var i = 1; i < points.length; i++) {
      lens.push(lens[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    }
    var total = lens[lens.length - 1] || 1;

    return new Promise(function (resolve) {
      var handle = SD.tween({
        duration: opts.duration || 600,
        ease: opts.ease || SD.ease.linear,
        onUpdate: function (t) {
          var d = t * total, k = 1;
          while (k < lens.length - 1 && lens[k] < d) k++;
          var segT = (d - lens[k - 1]) / ((lens[k] - lens[k - 1]) || 1);
          dot.setAttribute('cx', SD.lerp(points[k - 1].x, points[k].x, segT));
          dot.setAttribute('cy', SD.lerp(points[k - 1].y, points[k].y, segT));
        },
        onDone: function () {
          if (!opts.keep) dot.remove();
          resolve(dot);
        }
      });
      dot._cancel = function () { handle.cancel(); dot.remove(); resolve(dot); };
    });
  };

  /* ------------------------------------------------------------------------
     LineChart — rolling window of samples on a <canvas>.

       var chart = new SD.LineChart(canvas, {
         series: [{ name: 'Hit ratio', color: '--c-cache' },
                  { name: 'Target',    color: '--text-3', dashed: true }],
         min: 0, max: 1,               // omit max for auto-scaling
         window: 120,                  // samples kept
         format: SD.fmt.pct,           // y-axis + legend formatter
         markers: [{ y: 0.7, label: 'scale-out', color: '--warn' }]
       });
       chart.push([0.82, 0.9]);         // one value per series

     Colours are CSS custom-property names, resolved at draw time so the chart
     follows light/dark mode automatically.
     ------------------------------------------------------------------------ */
  SD.LineChart = function (canvas, opts) {
    var self = this;
    opts = opts || {};
    var series = opts.series || [{ name: 'value', color: '--accent' }];
    var windowSize = opts.window || 120;
    var data = series.map(function () { return []; });
    var fmt = opts.format || function (v) { return SD.fmt.num(v); };
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, dirty = true;
    this.markers = opts.markers || [];

    function cssVar(name) {
      if (!name) return '#888';
      if (name.indexOf('--') !== 0) return name;
      return getComputedStyle(canvas).getPropertyValue(name).trim() || '#888';
    }

    function resize() {
      var dpr = window.devicePixelRatio || 1;
      var rect = canvas.getBoundingClientRect();
      w = Math.max(10, rect.width);
      h = Math.max(10, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dirty = true;
      self.draw();
    }

    this.push = function (values) {
      values = [].concat(values);
      for (var i = 0; i < series.length; i++) {
        data[i].push(values[i] === undefined ? null : values[i]);
        if (data[i].length > windowSize) data[i].shift();
      }
      dirty = true;
      // Coalesce many pushes per frame into one draw.
      if (!self._raf) self._raf = requestAnimationFrame(function () { self._raf = 0; self.draw(); });
    };

    this.clear = function () { data = series.map(function () { return []; }); dirty = true; self.draw(); };

    this.draw = function () {
      if (!dirty || !w) return;
      dirty = false;
      var padL = 46, padR = 10, padT = 24, padB = 10;
      var plotW = w - padL - padR, plotH = h - padT - padB;
      var min = opts.min === undefined ? 0 : opts.min;
      var max = opts.max;
      if (max === undefined) {
        // Auto-scale to the largest visible value (and markers) with headroom.
        max = -Infinity;
        data.forEach(function (d) { d.forEach(function (v) { if (v !== null && v > max) max = v; }); });
        self.markers.forEach(function (m) { if (m.y > max) max = m.y; });
        if (!(max > min)) max = min + (opts.emptyMax || 1); // no data yet (or all zeros)
        // Round up so the 3 grid steps land on friendly numbers (0, 8, 16, 24 …).
        var rawStep = ((max - min) * 1.1) / 3;
        var mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
        var nice = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
        var stepSize = mag * 10;
        for (var ni = 0; ni < nice.length; ni++) if (nice[ni] * mag >= rawStep) { stepSize = nice[ni] * mag; break; }
        max = min + stepSize * 3;
      }
      var y = function (v) { return padT + plotH - ((v - min) / (max - min)) * plotH; };
      var x = function (i) { return padL + (i / (windowSize - 1)) * plotW; };

      ctx.clearRect(0, 0, w, h);
      ctx.font = '11px ' + cssVar('--font-sans');
      ctx.textBaseline = 'middle';

      // Grid: 4 horizontal lines with labels.
      ctx.strokeStyle = cssVar('--border');
      ctx.fillStyle = cssVar('--text-3');
      ctx.lineWidth = 1;
      for (var g = 0; g <= 3; g++) {
        var gv = min + ((max - min) * g) / 3;
        var gy = Math.round(y(gv)) + 0.5;
        ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(fmt(gv), padL - 6, gy);
      }

      // Horizontal markers (thresholds, targets, limits).
      self.markers.forEach(function (m) {
        var my = Math.round(y(m.y)) + 0.5;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = cssVar(m.color || '--warn');
        ctx.beginPath(); ctx.moveTo(padL, my); ctx.lineTo(w - padR, my); ctx.stroke();
        ctx.restore();
        if (m.label) {
          ctx.fillStyle = cssVar(m.color || '--warn');
          ctx.textAlign = 'right';
          ctx.fillText(m.label, w - padR - 2, my - 8);
        }
      });

      // Series lines.
      series.forEach(function (s, si) {
        var d = data[si];
        var offset = windowSize - d.length; // right-align: newest sample at the right edge
        ctx.save();
        ctx.strokeStyle = cssVar(s.color);
        ctx.lineWidth = s.width || 2;
        ctx.lineJoin = 'round';
        if (s.dashed) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        var pen = false;
        for (var i = 0; i < d.length; i++) {
          if (d[i] === null) { pen = false; continue; }
          var px = x(i + offset), py = y(SD.clamp(d[i], min, max));
          if (s.step && pen) ctx.lineTo(px, ctx._lastY);
          if (pen) ctx.lineTo(px, py); else { ctx.moveTo(px, py); pen = true; }
          ctx._lastY = py;
        }
        ctx.stroke();
        if (s.fill && d.length > 1) {
          ctx.lineTo(x(d.length - 1 + offset), y(min));
          ctx.lineTo(x(offset), y(min));
          ctx.closePath();
          ctx.globalAlpha = 0.12;
          ctx.fillStyle = cssVar(s.color);
          ctx.fill();
        }
        ctx.restore();
      });

      // Legend with latest values, top-left.
      var lx = padL;
      ctx.textAlign = 'left';
      series.forEach(function (s, si) {
        var d = data[si], v = d.length ? d[d.length - 1] : null;
        var label = s.name + (v === null ? '' : ': ' + fmt(v));
        ctx.fillStyle = cssVar(s.color);
        ctx.fillRect(lx, 8, 10, 3);
        ctx.fillStyle = cssVar('--text-2');
        ctx.fillText(label, lx + 14, 10);
        lx += ctx.measureText(label).width + 30;
      });
    };

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
    window.addEventListener('sd:theme', function () { dirty = true; self.draw(); });
    resize();
  };

  /* ------------------------------------------------------------------------
     Log — capped event list, newest on top.
       var log = new SD.Log(document.querySelector('#lb-log'), { max: 40 });
       log.add('Server B marked unhealthy', 'bad', 12.4);   // kind + sim time
     ------------------------------------------------------------------------ */
  SD.Log = function (listEl, opts) {
    opts = opts || {};
    var max = opts.max || 40;
    listEl.classList.add('log');
    listEl.setAttribute('aria-live', 'polite');
    this.add = function (msg, kind, t) {
      var li = document.createElement('li');
      li.className = (kind || '') + ' new';
      if (t !== undefined) li.appendChild(SD.h('span', { class: 't', text: 't=' + t.toFixed(1) + 's' }));
      li.appendChild(document.createTextNode(msg));
      listEl.insertBefore(li, listEl.firstChild);
      while (listEl.children.length > max) listEl.removeChild(listEl.lastChild);
      setTimeout(function () { li.classList.remove('new'); }, 400);
    };
    this.clear = function () { listEl.innerHTML = ''; };
  };

  /** Set a stat tile's value and optional state class (ok/warn/bad). */
  SD.setStat = function (el, text, state) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el) return;
    el.textContent = text;
    el.classList.remove('ok', 'warn', 'bad');
    if (state) el.classList.add(state);
  };
})();
