/* ==========================================================================
   System Design 101 — tiny syntax highlighter + code block UI
   --------------------------------------------------------------------------
   How it works
     1. Each language defines regexes for comments and strings, plus word
        lists for keywords / types / literals / builtins.
     2. We build ONE combined regex with named groups. Order matters:
        comments and strings come first so a "//" inside a string, or a
        keyword inside a comment, is never mis-coloured.
     3. We walk the source with regex.exec(), escaping the plain text between
        matches and wrapping each match in <span class="tok-...">.

   Authoring code blocks (either form works)

     <script type="text/plain" class="code" data-lang="go" data-title="main.go">
     func main() { ch := make(chan int) }      ← no HTML escaping needed
     </script>

     <pre class="code" data-lang="js"><code>const a = 1 &lt; 2;</code></pre>

   Options (data attributes)
     data-lang   rust | toml | kotlin | swift | dart | ts | tsx | go | java | js | sql | bash | json | yaml | http | text
     Wrap several blocks in <div class="code-group"> to show them as tabs.
     data-title  file name shown in the header
     data-run    (js only) adds a Run button; console output appears below
     data-playground  (rust only) adds "Open in Playground": opens play.rust-lang.org
                 in a new tab with the snippet (only when the reader clicks it)
     data-note   small footnote under the block, e.g. "Run with: go run main.go"
   ========================================================================== */
(function () {
  'use strict';
  var SD = (window.SD = window.SD || {});

  function words(str) {
    var set = Object.create(null);
    str.split(/\s+/).forEach(function (w) { if (w) set[w] = true; });
    return set;
  }

  // Reusable string/comment patterns (as source strings for composition).
  var DQ = '"(?:\\\\.|[^"\\\\\\n])*"';           // "double quoted"
  var SQ = "'(?:\\\\.|[^'\\\\\\n])*'";           // 'single quoted'
  var BT = '`(?:\\\\.|[^`\\\\])*`';              // `backtick` (multi-line)
  var LINE_C = '\\/\\/[^\\n]*';                  // // line comment
  var BLOCK_C = '\\/\\*[\\s\\S]*?\\*\\/';        // /* block comment */
  var HASH_C = '#[^\\n]*';                       // # comment

  var LANGS = {
    go: {
      comment: LINE_C + '|' + BLOCK_C,
      string: DQ + '|' + BT + '|' + SQ,
      keywords: words('break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var'),
      types: words('bool byte complex64 complex128 error float32 float64 int int8 int16 int32 int64 rune string uint uint8 uint16 uint32 uint64 uintptr any comparable'),
      literals: words('true false nil iota'),
      builtins: words('append cap close complex copy delete imag len make new panic print println real recover min max clear')
    },
    js: {
      comment: LINE_C + '|' + BLOCK_C,
      string: DQ + '|' + SQ + '|' + BT,
      keywords: words('async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield get set'),
      types: words('Array Object Map Set WeakMap Promise Number String Boolean Symbol Date Math JSON Error RegExp BigInt Uint8Array Float64Array'),
      literals: words('true false null undefined NaN Infinity'),
      builtins: words('console setTimeout setInterval clearTimeout clearInterval requestAnimationFrame fetch window document')
    },
    java: {
      comment: LINE_C + '|' + BLOCK_C,
      string: '"""[\\s\\S]*?"""|' + DQ + '|' + SQ,   // """text blocks""", "strings", 'c'
      annotation: '@[A-Za-z_][\\w.]*',               // @Override, @FunctionalInterface
      keywords: words('abstract assert break case catch class continue default do else enum extends final finally for if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while var record yield sealed permits'),
      types: words('boolean byte char short int long float double void String Object Integer Long Double Boolean Character List Map Set Queue Deque ArrayList HashMap LinkedHashMap TreeMap HashSet Optional CompletableFuture Duration Instant Thread Runnable Executors ExecutorService AtomicLong AtomicInteger ConcurrentHashMap Math StringBuilder Arrays Collections Random'),
      literals: words('true false null'),
      builtins: words('System')
    },
    rust: {
      comment: LINE_C + '|' + BLOCK_C,
      // r#"raw strings"#, "strings", b"bytes", and char literals like 'a' or '\n'.
      // Char literals must be exactly one (escaped) character, so lifetimes ('a) don't match.
      string: 'b?r#*"[\\s\\S]*?"#*|b?' + DQ + "|b?'(?:\\\\.|[^\\\\'\\n])'",
      // Lifetimes ('a, 'static) and attributes (#[derive(Debug)], #![allow(..)]).
      annotation: "'[A-Za-z_]\\w*(?!')|#!?\\[[^\\]\\n]*\\]",
      macroBang: true,
      keywords: words('as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while'),
      types: words('i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Result Box Rc Arc RefCell Cell Mutex RwLock HashMap HashSet BTreeMap VecDeque Duration Instant Path PathBuf Cow'),
      literals: words('true false None Some Ok Err'),
      builtins: words('')
    },
    toml: {
      comment: HASH_C,
      string: '"""[\\s\\S]*?"""|' + DQ + '|' + SQ,
      keywords: words(''), types: words(''),
      literals: words('true false'),
      builtins: words('')
    },
    kotlin: {
      comment: LINE_C + '|' + BLOCK_C,
      string: '"""[\\s\\S]*?"""|' + DQ + '|' + SQ,   // """raw strings""", "strings" (with $templates), 'c'
      annotation: '@[A-Za-z_][\\w.:]*',              // @Composable, @Serializable, @get:JvmName
      keywords: words('as break class continue do else for fun if in interface is object package return super this throw try typealias val var when while by catch constructor finally get set import init where abstract annotation companion const crossinline data enum expect actual external final infix inline inner internal lateinit noinline open operator out override private protected public reified sealed suspend tailrec vararg value'),
      types: words('Int Long Short Byte Double Float Boolean Char String Unit Any Nothing List MutableList Map MutableMap Set MutableSet Array ByteArray Flow StateFlow MutableStateFlow SharedFlow MutableSharedFlow Result Pair Triple Duration Instant Job Deferred CoroutineScope Dispatchers Mutex Channel'),
      literals: words('true false null'),
      builtins: words('println print listOf mutableListOf mapOf mutableMapOf setOf emptyList emptyMap launch async runBlocking withContext delay coroutineScope supervisorScope flowOf flow require check error lazy repeat buildList')
    },
    swift: {
      comment: LINE_C + '|' + BLOCK_C,
      string: '"""[\\s\\S]*?"""|' + DQ,              // """multi-line""", "strings" (with \\(interpolation))
      annotation: '@[A-Za-z_]\\w*|#[A-Za-z_]\\w*',   // @MainActor, @Published, #Preview, #available
      keywords: words('associatedtype class deinit enum extension fileprivate func import init inout internal let open operator private protocol public rethrows static struct subscript typealias var break case catch continue default defer do else fallthrough for guard if in repeat return throw switch where while as is try await async throws actor some any self Self super final lazy mutating override required weak unowned convenience nonisolated isolated'),
      types: words('Int Int64 UInt Double Float Bool String Character Array Dictionary Set Optional Result Error Void Date Data URL URLSession URLRequest UUID Task TimeInterval Duration AsyncStream Never Sendable Codable Decodable Encodable JSONDecoder JSONEncoder ObservableObject'),
      literals: words('true false nil'),
      builtins: words('print fatalError precondition assert min max debugPrint')
    },
    dart: {
      comment: LINE_C + '|' + BLOCK_C,
      string: "'''[\\s\\S]*?'''|" + '"""[\\s\\S]*?"""|' + DQ + '|' + SQ,   // '''multi''', """multi""", "s", 's'
      annotation: '@[A-Za-z_]\\w*',               // @override, @immutable
      keywords: words('abstract as assert async await base break case catch class const continue covariant default deferred do dynamic else enum export extends extension external factory final finally for get hide if implements import in interface is late library mixin new on operator part required rethrow return sealed set show static super switch sync this throw try typedef var void when while with yield'),
      types: words('int double num bool String List Map Set Future Stream Iterable Object Duration DateTime Uri Widget StatelessWidget StatefulWidget State BuildContext Completer StreamController Random Exception'),
      literals: words('true false null'),
      builtins: words('print debugPrint setState')
    },
    ts: {
      comment: LINE_C + '|' + BLOCK_C,
      string: DQ + '|' + SQ + '|' + BT,
      keywords: words('async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while yield type interface enum implements private public protected readonly as declare namespace abstract keyof infer satisfies'),
      types: words('string number boolean unknown never any Promise Array Record Partial Readonly Map Set Date Error JSON Math React View Text Pressable FlatList'),
      literals: words('true false null undefined'),
      builtins: words('console useState useEffect useCallback useMemo useRef useReducer fetch setTimeout clearTimeout')
    },
    sql: {
      comment: '--[^\\n]*|' + BLOCK_C,
      string: SQ,
      caseInsensitive: true,
      keywords: words('select from where and or not insert into values update set delete create table index unique primary key foreign references on join left right inner outer full group by order having limit offset as distinct begin commit rollback transaction isolation level read committed repeatable serializable for share lock with returning case when then else end exists in is like between union all alter add drop default constraint check cascade if'),
      types: words('int integer bigint smallint serial bigserial varchar text char boolean timestamp timestamptz date numeric decimal real double uuid jsonb json bytea'),
      literals: words('null true false'),
      builtins: words('count sum avg min max now coalesce lower upper')
    },
    bash: {
      comment: HASH_C,
      string: DQ + '|' + SQ,
      keywords: words('if then else elif fi for while do done case esac in function return export local'),
      types: words(''),
      literals: words('true false'),
      builtins: words('echo cd ls cat grep curl go npm node redis-cli docker kubectl dig ping wrk ab hey psql sudo time')
    },
    json: {
      comment: '(?!)', // JSON has no comments; (?!) never matches
      string: DQ,
      keywords: words(''), types: words(''),
      literals: words('true false null'),
      builtins: words('')
    },
    yaml: {
      comment: HASH_C,
      string: DQ + '|' + SQ,
      keywords: words(''), types: words(''),
      literals: words('true false null yes no on off'),
      builtins: words('')
    },
    http: {
      comment: '(?!)',
      string: DQ,
      keywords: words('GET POST PUT PATCH DELETE HEAD OPTIONS HTTP'),
      types: words(''), literals: words(''), builtins: words('')
    }
  };
  LANGS.javascript = LANGS.js;
  LANGS.sh = LANGS.bash;
  LANGS.golang = LANGS.go;
  LANGS.kt = LANGS.kotlin;
  LANGS.rs = LANGS.rust;
  LANGS.typescript = LANGS.ts;
  LANGS.tsx = LANGS.ts;
  LANGS.flutter = LANGS.dart;

  // Compile one master regex per language (cached).
  var compiled = {};
  function getRegex(lang) {
    if (compiled[lang]) return compiled[lang];
    var L = LANGS[lang];
    var src =
      '(?<comment>' + L.comment + ')' +
      '|(?<string>' + L.string + ')' +
      (L.annotation ? '|(?<annot>' + L.annotation + ')' : '') +
      '|(?<number>\\b(?:0x[0-9a-fA-F_]+|\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)\\b)' +
      // An identifier directly followed by "(" is a function call/definition.
      '|(?<func>[A-Za-z_$][\\w$]*(?=\\s*\\())' +
      '|(?<word>[A-Za-z_$][\\w$]*)' +
      // Operators and punctuation, grouped into runs.
      '|(?<punct>[{}()\\[\\];,.:=<>!+\\-*/%&|^~?]+)';
    compiled[lang] = new RegExp(src, 'g');
    return compiled[lang];
  }

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function wrap(cls, text) { return '<span class="tok-' + cls + '">' + esc(text) + '</span>'; }

  /** Highlight `code` as `lang`; returns an HTML string. Unknown langs are escaped only. */
  SD.highlight = function (code, lang) {
    lang = (lang || 'text').toLowerCase();
    var L = LANGS[lang];
    if (!L) return esc(code);
    var re = getRegex(lang);
    re.lastIndex = 0;
    var out = '';
    var last = 0;
    var m;
    while ((m = re.exec(code)) !== null) {
      if (m[0] === '') { re.lastIndex++; continue; } // guard against zero-width loops
      out += esc(code.slice(last, m.index));
      var g = m.groups;
      if (g.comment) out += wrap('comment', g.comment);
      else if (g.string) {
        // A JSON/YAML string followed by ":" is a key → colour it as a property.
        var isKey = (lang === 'json' || lang === 'yaml') && /^\s*:/.test(code.slice(re.lastIndex));
        out += wrap(isKey ? 'prop' : 'string', g.string);
      }
      else if (g.annot) out += wrap('keyword', g.annot);
      else if (g.number) out += wrap('number', g.number);
      else if (g.func || g.word) {
        var w = g.func || g.word;
        var key = L.caseInsensitive ? w.toLowerCase() : w;
        if (L.keywords[key]) out += wrap('keyword', w);
        else if (L.literals[key]) out += wrap('literal', w);
        else if (L.types[key]) out += wrap('type', w);
        else if (L.macroBang && code[re.lastIndex] === '!' && code[re.lastIndex + 1] !== '=') out += wrap('func', w + '!') + (re.lastIndex++, ''); // Rust macro: println!, vec!
        else if (L.builtins[key] || g.func) out += wrap('func', w);
        else if (lang === 'yaml' && /^\s*:/.test(code.slice(re.lastIndex))) out += wrap('prop', w);
        else if (lang === 'toml' && /^\s*=/.test(code.slice(re.lastIndex))) out += wrap('prop', w);
        else if (/^[A-Z][A-Za-z0-9]*$/.test(w) && (lang === 'go' || lang === 'js' || lang === 'java' || lang === 'kotlin' || lang === 'swift' || lang === 'dart' || lang === 'ts' || lang === 'rust')) out += wrap('type', w); // Exported Go names / JS classes / Rust types
        else out += esc(w);
      }
      else if (g.punct) out += wrap('punct', g.punct);
      last = re.lastIndex;
    }
    out += esc(code.slice(last));
    return out;
  };

  /** Remove common leading indentation and blank edge lines (so code can be indented in HTML). */
  function dedent(text) {
    var lines = text.replace(/\t/g, '    ').split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    var min = Infinity;
    lines.forEach(function (l) {
      if (!l.trim()) return;
      var n = l.match(/^ */)[0].length;
      if (n < min) min = n;
    });
    if (!isFinite(min)) min = 0;
    return lines.map(function (l) { return l.slice(min); }).join('\n');
  }

  /* ------------------------------------------------------------------------
     Copy to clipboard. navigator.clipboard needs a secure context; file:// is
     treated as one by Chrome but not everywhere, so fall back to execCommand.
     ------------------------------------------------------------------------ */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (e) { reject(e); }
      finally { ta.remove(); }
    });
  }

  /* ------------------------------------------------------------------------
     Run JS snippets in the page with a captured console.
     The snippet is wrapped in an async function so top-level await works.
     ------------------------------------------------------------------------ */
  function formatArg(a) {
    if (typeof a === 'string') return a;
    if (a instanceof Error) return a.name + ': ' + a.message;
    if (a instanceof Map) return 'Map(' + a.size + ') ' + JSON.stringify(Array.from(a.entries()));
    if (a instanceof Set) return 'Set(' + a.size + ') ' + JSON.stringify(Array.from(a));
    try { return JSON.stringify(a); } catch (e) { return String(a); }
  }

  function runSnippet(code, outEl) {
    outEl.innerHTML = '';
    var write = function (cls) {
      return function () {
        var line = document.createElement('div');
        if (cls) line.className = cls;
        line.textContent = Array.prototype.map.call(arguments, formatArg).join(' ');
        outEl.appendChild(line);
        outEl.scrollTop = outEl.scrollHeight;
      };
    };
    var fakeConsole = { log: write(''), info: write(''), debug: write(''), warn: write('warn'), error: write('err'), table: write('') };
    var started = performance.now();
    try {
      // new Function keeps the snippet out of our closure; it only sees globals + `console`.
      var fn = new Function('console', '"use strict";\nreturn (async () => {\n' + code + '\n})();');
      Promise.resolve(fn(fakeConsole)).then(function () {
        var done = document.createElement('div');
        done.className = 'muted';
        done.textContent = '— finished in ' + (performance.now() - started).toFixed(1) + ' ms';
        outEl.appendChild(done);
      }, function (err) { write('err')(err); });
    } catch (err) {
      write('err')(err);
    }
  }

  /** The official Rust Playground reads the program from the `code` query parameter. */
  function playgroundUrl(code) {
    return 'https://play.rust-lang.org/?version=stable&mode=debug&edition=2021&code=' + encodeURIComponent(code);
  }

  /* ------------------------------------------------------------------------
     Turn every .code source element into a full code block.
     ------------------------------------------------------------------------ */
  SD.highlightAll = function (scope) {
    SD.$$('script.code[type="text/plain"], pre.code', scope).forEach(function (src) {
      if (src._sdDone) return;
      src._sdDone = true;
      var lang = (src.getAttribute('data-lang') || 'text').toLowerCase();
      var title = src.getAttribute('data-title');
      var note = src.getAttribute('data-note');
      var runnable = src.hasAttribute('data-run') && (lang === 'js' || lang === 'javascript');
      var playground = src.hasAttribute('data-playground') && (lang === 'rust' || lang === 'rs');
      var raw = src.tagName === 'SCRIPT' ? src.textContent : (src.querySelector('code') || src).textContent;
      var code = dedent(raw);

      var block = document.createElement('div');
      block.className = 'code-block';
      block.setAttribute('data-lang', lang);
      block.innerHTML =
        '<div class="code-head">' +
        '<span class="lang">' + SD.esc(lang) + '</span>' +
        (title ? '<span class="file">' + SD.esc(title) + '</span>' : '') +
        '<span class="spacer"></span>' +
        (runnable ? '<button type="button" class="btn btn-sm btn-primary" data-act="run">▶ Run</button>' : '') +
        (playground ? '<a class="btn btn-sm btn-primary" target="_blank" rel="noopener noreferrer" href="' + playgroundUrl(code) + '" title="Opens play.rust-lang.org in a new tab">▶ Run in Playground ↗</a>' : '') +
        '<button type="button" class="btn btn-sm btn-ghost" data-act="copy" aria-label="Copy code">Copy</button>' +
        '</div>' +
        '<pre tabindex="0"><code class="lang-' + SD.esc(lang) + '"></code></pre>' +
        (runnable ? '<div class="code-output" aria-live="polite"></div>' : '') +
        (note ? '<div class="code-note">' + SD.esc(note) + '</div>' : '');
      block.querySelector('code').innerHTML = SD.highlight(code, lang);

      block.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-act]');
        if (!btn) return;
        if (btn.getAttribute('data-act') === 'copy') {
          copyText(code).then(function () {
            btn.textContent = 'Copied ✓';
            setTimeout(function () { btn.textContent = 'Copy'; }, 1400);
          }, function () {
            btn.textContent = 'Press ⌘/Ctrl+C';
            var range = document.createRange();
            range.selectNodeContents(block.querySelector('code'));
            var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
          });
        } else {
          runSnippet(code, block.querySelector('.code-output'));
        }
      });

      src.parentNode.replaceChild(block, src);
    });
    buildGroups(scope);
  };

  /* ------------------------------------------------------------------------
     Code groups: the same idea in several languages, shown as tabs.

       <div class="code-group">
         <script type="text/plain" class="code" data-lang="go">…</script>
         <script type="text/plain" class="code" data-lang="java">…</script>
         <script type="text/plain" class="code" data-lang="js" data-run>…</script>
       </div>

     The chosen language is remembered (localStorage, via SD.store) and
     applied to every group on every page, so a Java learner sees Java first.
     ------------------------------------------------------------------------ */
  var LANG_LABEL = { rust: 'Rust', rs: 'Rust', toml: 'Cargo.toml', kotlin: 'Kotlin', kt: 'Kotlin', swift: 'Swift', dart: 'Dart', ts: 'TypeScript', tsx: 'TypeScript', go: 'Go', java: 'Java', js: 'JavaScript', javascript: 'JavaScript', sql: 'SQL', bash: 'Shell', json: 'JSON', yaml: 'YAML', http: 'HTTP' };

  function preferredLang() {
    var fallback = (SD.course && SD.course.data.defaultLang) || 'go';
    try { return (SD.store && SD.store.read().prefLang) || fallback; } catch (e) { return fallback; }
  }
  function savePreferredLang(lang) {
    if (!SD.store) return;
    var s = SD.store.read();
    s.prefLang = lang;
    SD.store.write(s); // write without emitting: this is a preference, not progress
  }

  function selectInGroup(group, lang) {
    var blocks = SD.$$(':scope > .code-block', group);
    var has = blocks.some(function (b) { return b.getAttribute('data-lang') === lang; });
    if (!has) lang = blocks[0].getAttribute('data-lang'); // group lacks this language
    blocks.forEach(function (b) { b.hidden = b.getAttribute('data-lang') !== lang; });
    SD.$$('.code-tabs button', group).forEach(function (t) {
      var on = t.getAttribute('data-lang') === lang;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
  }

  function buildGroups(scope) {
    SD.$$('.code-group', scope).forEach(function (group) {
      if (group._sdGroup) return;
      group._sdGroup = true;
      var blocks = SD.$$(':scope > .code-block', group);
      if (!blocks.length) return;
      var tabs = document.createElement('div');
      tabs.className = 'code-tabs';
      tabs.setAttribute('role', 'tablist');
      tabs.setAttribute('aria-label', 'Language');
      blocks.forEach(function (b) {
        var lang = b.getAttribute('data-lang');
        b.setAttribute('role', 'tabpanel');
        var t = document.createElement('button');
        t.type = 'button';
        t.setAttribute('role', 'tab');
        t.setAttribute('data-lang', lang);
        t.textContent = LANG_LABEL[lang] || lang;
        tabs.appendChild(t);
      });
      group.insertBefore(tabs, group.firstChild);
      selectInGroup(group, preferredLang());

      tabs.addEventListener('click', function (e) {
        var t = e.target.closest('button[data-lang]');
        if (!t) return;
        var lang = t.getAttribute('data-lang');
        savePreferredLang(lang);
        // Switch every group on the page so the lesson stays in one language.
        SD.$$('.code-group').forEach(function (g) { selectInGroup(g, lang); });
      });
      // Arrow keys move between tabs (standard tablist behaviour).
      tabs.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var list = SD.$$('button', tabs);
        var i = list.indexOf(document.activeElement);
        var next = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
        next.focus(); next.click();
      });
    });
  }

  SD.ready(function () { SD.highlightAll(document); });
})();
