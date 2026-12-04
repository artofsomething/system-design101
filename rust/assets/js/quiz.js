/* ==========================================================================
   System Design 101 — quiz engine
   --------------------------------------------------------------------------
   Usage (inside a lesson, after the script tags):

     SD.ready(function () {
       SD.quiz('#quiz', {
         questions: [
           {
             q: 'Which metric tells you about the slowest 1% of requests?',
             options: ['Average latency', 'p50', 'p99', 'Throughput'],
             answer: 2,                       // index into options
             explain: 'p99 is the latency 99% of requests beat …'
           }
         ]
       });
     });

   Behaviour
     • Each question locks on first answer and shows the explanation.
     • When all are answered, the score is saved via SD.progress.recordQuiz
       (best + last + attempts). Passing (course passMark) completes the lesson.
     • "Try again" resets the questions; option order is reshuffled so you
       cannot pass by memorising letter positions.
   q / options / explain may contain inline HTML (e.g. <code>), written by us.
   ========================================================================== */
(function () {
  'use strict';
  var SD = (window.SD = window.SD || {});
  var LETTERS = 'ABCDEFGH';

  /** Fisher–Yates shuffle of indices 0..n-1. */
  function shuffledIndices(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(i);
    for (var j = n - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var t = a[j]; a[j] = a[k]; a[k] = t;
    }
    return a;
  }

  SD.quiz = function (target, config) {
    var host = typeof target === 'string' ? SD.$(target) : target;
    if (!host) { console.error('[SD.quiz] target not found:', target); return; }
    var lessonId = config.id || document.body.getAttribute('data-lesson') || 'scratch';
    var questions = config.questions || [];
    var total = questions.length;
    var passMark = (SD.course && SD.course.data.passMark) || 0.6;

    // Per-attempt state
    var answered, correct, orders;

    function bestLine() {
      var rec = SD.progress ? SD.progress.get(lessonId).quiz : null;
      if (!rec) return '<span class="badge">Not attempted</span>';
      var cls = rec.best / rec.total >= passMark ? 'ok' : 'warn';
      return '<span class="badge ' + cls + '">Best ' + rec.best + '/' + rec.total + ' · ' + rec.attempts + ' attempt' + (rec.attempts === 1 ? '' : 's') + '</span>';
    }

    function render(shuffle) {
      answered = 0;
      correct = 0;
      // First attempt keeps authored order (explanations may say "option B");
      // retries shuffle options.
      orders = questions.map(function (q) {
        return shuffle ? shuffledIndices(q.options.length) : q.options.map(function (_, i) { return i; });
      });

      var html =
        '<div class="quiz-head"><span>' + total + ' questions · instant feedback</span><span class="quiz-best">' + bestLine() + '</span></div>' +
        '<ol class="quiz-list">';
      questions.forEach(function (q, qi) {
        html += '<li class="quiz-q" data-q="' + qi + '">' +
          '<p class="quiz-prompt" id="quiz-' + lessonId + '-q' + qi + '">' + q.q + '</p>' +
          '<div class="quiz-options" role="group" aria-labelledby="quiz-' + lessonId + '-q' + qi + '">';
        orders[qi].forEach(function (optIndex, pos) {
          html += '<button type="button" class="quiz-opt" data-opt="' + optIndex + '">' +
            '<span class="letter">' + LETTERS[pos] + '</span><span>' + q.options[optIndex] + '</span><span class="mark" aria-hidden="true"></span></button>';
        });
        html += '</div><div class="quiz-explain" hidden aria-live="polite"></div></li>';
      });
      html += '</ol><div class="quiz-result" hidden></div>';
      host.innerHTML = html;
      host.classList.add('quiz');
    }

    function answer(qEl, btn) {
      var qi = +qEl.getAttribute('data-q');
      var q = questions[qi];
      var chosen = +btn.getAttribute('data-opt');
      var isRight = chosen === q.answer;
      answered++;
      if (isRight) correct++;

      SD.$$('.quiz-opt', qEl).forEach(function (b) {
        var idx = +b.getAttribute('data-opt');
        b.disabled = true;
        if (idx === q.answer) { b.classList.add('correct'); b.querySelector('.mark').textContent = '✓'; }
        else if (b === btn) { b.classList.add('wrong'); b.querySelector('.mark').textContent = '✗'; }
        else b.classList.add('dim');
      });

      var ex = SD.$('.quiz-explain', qEl);
      ex.hidden = false;
      ex.className = 'quiz-explain ' + (isRight ? 'is-correct' : 'is-wrong');
      ex.innerHTML = '<strong>' + (isRight ? 'Correct.' : 'Not quite.') + '</strong> ' + (q.explain || '');

      if (answered === total) finish();
    }

    function finish() {
      var pct = correct / total;
      var wasDone = SD.progress && SD.progress.isDone(lessonId);
      if (SD.progress) SD.progress.recordQuiz(lessonId, correct, total);
      var passed = pct >= passMark;

      var msg;
      if (pct === 1) msg = 'Perfect score. You have this topic down.';
      else if (passed) msg = 'Passed. Review the explanations for the ones you missed.';
      else msg = 'Below the ' + Math.round(passMark * 100) + '% pass mark. Re-read the concept and simulation sections, then try again.';

      var res = SD.$('.quiz-result', host);
      res.hidden = false;
      res.innerHTML =
        '<span class="score">' + correct + '/' + total + '</span>' +
        '<span class="msg">' + msg + '</span>' +
        '<button type="button" class="btn" data-retry>Try again</button>';
      SD.$('.quiz-best', host).innerHTML = bestLine();

      if (passed && !wasDone && SD.toast) SD.toast('Quiz passed — lesson marked complete.', 'ok');
    }

    host.addEventListener('click', function (e) {
      var btn = e.target.closest('.quiz-opt');
      if (btn && !btn.disabled) { answer(btn.closest('.quiz-q'), btn); return; }
      if (e.target.closest('[data-retry]')) {
        render(true);
        host.scrollIntoView({ block: 'start', behavior: SD.reducedMotion && SD.reducedMotion() ? 'auto' : 'smooth' });
      }
    });

    render(false);
  };
})();
