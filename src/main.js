/* Soul Harvest — boot.
   Each part of the game is started on its own: if one of them fails, the rest
   still comes up and the failure is written on the screen instead of leaving a
   black page with no way to tell what went wrong. */
(function (G) {
  'use strict';

  var problems = [];

  function report(where, err) {
    var msg = (err && (err.message || err)) || 'it could not start';
    if (window.console && window.console.error) { window.console.error(where, err); }
    problems.push(where + ': ' + msg);
    if (window.shProblem) {
      window.shProblem(where + ': ' + msg);
      return;
    }
    var box = document.getElementById('bootError');
    if (!box) { return; }
    box.classList.remove('hidden');
    box.textContent = problems.join('\n');
  }

  function step(where, fn) {
    try {
      fn();
      return true;
    } catch (e) {
      report(where, e);
      return false;
    }
  }

  function boot() {
    var canvas = document.getElementById('game');
    if (!canvas) {
      report('the page', 'there is no canvas to draw on');
      return;
    }

    /* a script that never arrived leaves the page with nothing to draw: say
       which one, in the words that name it, instead of a chain of undefineds */
    var missing = [];
    if (!G.util) { missing.push('util'); }
    if (!G.rig) { missing.push('rig'); }
    if (!G.art) { missing.push('art'); }
    if (!G.backdrop) { missing.push('world'); }
    if (!G.levels && !G.LEVELS) { missing.push('levels'); }
    if (!G.input) { missing.push('input'); }
    if (!G.game) { missing.push('game'); }
    if (!G.ui) { missing.push('ui'); }
    if (missing.length) {
      report('the page', 'these scripts did not load: ' + missing.join(', '));
    }

    step('the screens', function () { G.ui.init(); });
    step('the controls', function () { G.input.init(canvas); });

    var world = step('the world', function () { G.game.init(canvas); });
    step('the title', function () { G.ui.showTitle(); });

    /* only the land being played has its surface loaded, then the ground is
       rebuilt with it: four big photos decoded at once is a lot of memory */
    step('the ground', function () {
      G.backdrop.preload(G.gameState.level, function () {
        step('the ground', function () { G.game.rebuildGround(); });
      });
    });

    if (!world) { return; }

    var frameErrors = 0;
    function tick(ts) {
      try {
        G.game.frame(ts);
      } catch (e) {
        /* one bad frame must not take the whole page down: say what happened
           and keep the loop running */
        if (frameErrors < 3) { report('the frame', e); }
        frameErrors++;
      }
      window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  /* a script that fails to parse never reaches any of the code above, so the
     page listens for that too */
  window.addEventListener('error', function (e) {
    report('a script', e.error || e.message);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.G);
