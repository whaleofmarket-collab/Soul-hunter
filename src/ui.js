/* Soul Harvest — HUD, screens, shop wiring */
(function (G) {
  'use strict';

  var U = G.util;
  var $ = function (id) { return document.getElementById(id); };

  var el = {};
  var scr = {};
  var cache = {};
  var keysBack = 'title';
  var artBack = 'title';
  var showScr = null;
  var focusIdx = -1;

  function store(id) { return $(id); }

  function write(key, node, text) {
    if (!node) { return; }
    if (cache[key] === text) { return; }
    cache[key] = text;
    node.textContent = text;
  }

  function num(v) { return Math.floor(v); }

  function romanFor(n) {
    var r = ['I', 'II', 'III', 'IV'];
    if (n <= 0) { return ''; }
    return r[(n - 1) % 4];
  }

  function showOnly(name) {
    var keys = Object.keys(scr);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      scr[key].classList.add('hidden');
    }
    clearFocus();
    /* an announcement belongs to the fought land, not to a screen over it — but
       a land start hides every screen first, and that must not cancel it */
    if (name) { closeLandBanner(); }
    if (name && scr[name]) { scr[name].classList.remove('hidden'); }
    showScr = (name && scr[name]) ? name : null;
  }

  function hideAll() { showOnly(null); }

  function showHud(on) {
    if (!on) { closeLandBanner(); }
    if (el.hud) { el.hud.classList.toggle('hidden', !on); }
    if (el.dashBtn) { el.dashBtn.classList.toggle('hidden', !on); }
    if (el.jumpBtn) { el.jumpBtn.classList.toggle('hidden', !on); }
  }

  function statBlock(pairs) {
    var html = '';
    for (var i = 0; i < pairs.length; i++) {
      html += '<div class="stat"><b>' + pairs[i][0] + '</b><span>' + pairs[i][1] + '</span></div>';
    }
    return html;
  }

  function upgradesOwned(S) {
    var n = 0;
    for (var k in S.owned) {
      if (Object.prototype.hasOwnProperty.call(S.owned, k)) { n += S.owned[k]; }
    }
    return n;
  }

  function buildShop(S) {
    if (!el.shopGrid) { return; }
    var html = '';
    for (var i = 0; i < G.UPGRADES.length; i++) {
      var u = G.UPGRADES[i];
      var lvl = S.owned[u.id] || 0;
      var maxed = lvl >= u.max;
      var cost = maxed ? 0 : G.costFor(u, lvl);
      var afford = !maxed && S.souls >= cost;
      var cls = 'upg' + (maxed ? ' maxed' : (afford ? ' afford' : ' locked'));
      html += '<button class="' + cls + '" data-upg="' + u.id + '">' +
        '<div class="upg-glyph">' + u.glyph + '</div>' +
        '<div class="upg-main">' +
          '<div class="upg-name">' + u.name + '<span class="upg-lvl">' + lvl + '/' + u.max + '</span></div>' +
          '<div class="upg-desc">' + u.desc + '</div>' +
        '</div>' +
        '<div class="upg-cost">' + (maxed ? 'MAX' : '<span class="soul-dot"></span>' + cost) + '</div>' +
      '</button>';
    }
    el.shopGrid.innerHTML = html;
    var btns = el.shopGrid.querySelectorAll('[data-upg]');
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener('click', onBuy);
    }
    write('shopSouls', el.shopSouls, String(num(S.souls)));
  }

  function onBuy(ev) {
    var btn = ev.currentTarget;
    var idx = focusables().indexOf(btn);
    var id = btn.getAttribute('data-upg');
    var S = G.gameState;
    if (G.game.buy(id)) {
      buildShop(S);
      syncShopOnly(S);
    }
    /* the list is rebuilt by a purchase: the highlight goes back where it was */
    if (idx >= 0) { focusAt(idx); }
  }

  /* the director's readouts: the combo multiplier while kills keep coming, and
     the land's first open challenge with how far along it is */
  function syncDirector(S) {
    if (!G.meta) { return; }
    var c = G.meta.combo();
    var cw = el.comboWrap;
    if (cw) {
      var show = c.count >= 2;
      cw.classList.toggle('hidden', !show);
      if (show) {
        var m = G.meta.comboMult();
        write('comboMult', el.comboMult, 'x' + (m % 1 === 0 ? m : m.toFixed(1)));
        var t = G.meta.comboTier();
        var name = G.meta.comboName ? G.meta.comboName(t) : '';
        write('comboName', el.comboName, name);
      }
    }

    var open = null;
    var list = G.meta.challenges();
    for (var i = 0; i < list.length; i++) {
      if (!list[i].done) { open = list[i]; break; }
    }
    var chw = el.challengeWrap;
    if (chw) {
      chw.classList.toggle('hidden', !open || !S.level);
      if (open) {
        write('challengeText', el.challengeText,
          open.text + '  ' + Math.round(G.meta.progressOf(open) * 100) + '%');
      }
    }
  }

  /* the land's name, the rule it is played by and its challenges, shown once at
     the start of the land and then faded away. The banner has its own layer over
     the viewport and is shown with `open`, not with `.hidden`: display: none
     would cut the fade dead. One timer is kept for the announcement in front of
     us, so a land following a land cannot leave an old one waiting to fire. */
  var bannerTimer = null;

  function closeLandBanner() {
    if (bannerTimer) {
      clearTimeout(bannerTimer);
      bannerTimer = null;
    }
    if (el.landBanner) {
      el.landBanner.classList.remove('open');
      el.landBanner.setAttribute('aria-hidden', 'true');
    }
  }

  function showLandBanner(name, mod, challenges) {
    if (!el.landBanner) { return; }
    write('landBannerName', el.landBannerName, name);
    var modTxt = (mod && mod.name) ? mod.name + ' — ' + mod.text : 'A plain land';
    write('landBannerMod', el.landBannerMod, modTxt);
    var lines = [];
    for (var i = 0; i < (challenges || []).length; i++) {
      lines.push(challenges[i].text);
    }
    write('landBannerCh', el.landBannerCh, lines.join('  ·  '));

    /* a second announcement replaces the first: its timer goes, and a banner that
       is already open keeps its place instead of blinking out and back */
    var wasOpen = el.landBanner.classList.contains('open');
    closeLandBanner();
    if (!wasOpen) {
      /* let the closed style settle, so the entrance runs from nothing */
      void el.landBanner.offsetWidth;
    }
    el.landBanner.classList.add('open');
    el.landBanner.setAttribute('aria-hidden', 'false');
    bannerTimer = setTimeout(closeLandBanner, 4200);
  }

  function syncShopOnly(S) {
    write('shopSouls2', el.shopSouls, String(num(S.souls)));
  }

  /* ------------------------------------------------------------------ sync */

  function sync(S) {
    if (!el.hud || el.hud.classList.contains('hidden')) { return; }
    var lv = S.level;
    var st = S.stats;
    var p = S.player;

    write('chip', el.levelChip, lv ? lv.short : '');

    var soulsTxt = String(num(S.souls));
    write('souls', el.soulsVal, soulsTxt);

    if (p && st) {
      var hpFrac = U.clamp(p.hp / st.maxHp, 0, 1);
      var hpW = Math.round(hpFrac * 1000) / 10 + '%';
      if (cache.hpW !== hpW) {
        cache.hpW = hpW;
        el.hpFill.style.width = hpW;
      }
      var shW = st.shieldMax > 0 ? Math.round(U.clamp(p.shield / st.shieldMax, 0, 1) * 1000) / 10 + '%' : '0%';
      if (cache.shW !== shW) {
        cache.shW = shW;
        el.shieldFill.style.width = shW;
      }
      write('hpText', el.hpText, String(Math.max(0, Math.ceil(p.hp))));
      if (el.hpBar) { el.hpBar.classList.toggle('low', hpFrac < 0.34); }

      var cd = p.dashCd;
      var ready = cd <= 0.02;
      if (cache.dashReady !== ready) {
        cache.dashReady = ready;
        el.dashBtn.classList.toggle('ready', ready);
        el.dashBtn.classList.toggle('cooling', !ready);
      }
      write('dashLabel', el.dashCd, ready ? 'DASH' : cd.toFixed(1));
    }

    if (lv) {
      var prog;
      if (S.boss) {
        prog = U.clamp(S.boss.hp / S.boss.maxHp, 0, 1);
      } else if (S.bossPending) {
        prog = 1;
      } else {
        prog = U.clamp(S.killsLevel / lv.killsForBoss, 0, 1);
      }
      syncDirector(S);
      var pw = Math.round(prog * 1000) / 10 + '%';
      if (cache.progW !== pw) {
        cache.progW = pw;
        el.progFill.style.width = pw;
      }
      var ptxt = S.boss ? 'THE BEAST' : (S.bossPending ? 'SOMETHING STIRS' : S.killsLevel + ' / ' + lv.killsForBoss);
      write('progText', el.progText, ptxt);
      if (el.progWrap) { el.progWrap.classList.toggle('boss-phase', !!S.boss); }
      if (S.boss) {
        var bw = Math.round(U.clamp(S.boss.hp / S.boss.maxHp, 0, 1) * 1000) / 10 + '%';
        if (cache.bossW !== bw) {
          cache.bossW = bw;
          el.bossFill.style.width = bw;
        }
      }
    }
  }

  /* ------------------------------------------------------------------ screens */

  function showTitle() {
    var S = G.gameState || { best: 0 };
    showOnly('title');
    showHud(false);
    writeKeyHint();
    if (S.best > 0) {
      write('best', el.bestLine, 'Deepest descent \u00b7 Land ' + romanFor(S.best) +
        (S.best > 4 ? ' \u00b7 cycle ' + (Math.floor((S.best - 1) / 4) + 1) : ''));
    } else {
      write('best', el.bestLine, 'Dash on gold for a perfect dodge');
    }
    autoFocus();
  }

  /* the current layout, read out under the title */
  function writeKeyHint() {
    if (!G.input || !el.keyHint) { return; }
    var mains = ['left', 'right', 'jump', 'dash'];
    var list = G.input.actionList();
    var bits = [];
    for (var i = 0; i < list.length; i++) {
      if (mains.indexOf(list[i].id) < 0) { continue; }
      var ks = [];
      for (var s = 0; s < 2; s++) {
        if (list[i].keys[s]) { ks.push(G.input.keyLabel(list[i].keys[s])); }
      }
      if (ks.length) { bits.push(ks.join(' / ') + ' ' + list[i].name.toLowerCase()); }
    }
    write('keyHint', el.keyHint, bits.join('  \u00b7  '));
  }

  /* ------------------------------------------------------------ key layout */

  /* ------------------------------------------------------ achievements */

  var achBack = 'title';

  function showAch(back) {
    achBack = back || 'title';
    showOnly('ach');
    buildAch();
    autoFocus();
  }

  function closeAch() {
    if (achBack === 'pause') { showPause(); }
    else { showTitle(); }
  }

  /* every achievement the game knows about, and whether it has been earned */
  function buildAch() {
    if (!el.achGrid) { return; }
    if (!G.meta) {
      el.achGrid.innerHTML = '<p class="sub">Achievements are not loaded.</p>';
      return;
    }
    var list = G.meta.achievements();
    var earned = G.meta.lifetime().unlocked || {};
    var html = '';
    var n = 0;
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var has = !!earned[a.id];
      if (has) { n++; }
      html += '<div class="arow' + (has ? '' : ' locked') + '">' +
        '<div class="amain">' +
          '<div class="aname">' + a.name + '</div>' +
          '<div class="afile">' + a.desc + '</div>' +
        '</div>' +
        '<div class="atag' + (has ? ' good' : '') + '">' +
          (has ? 'earned' : 'locked') +
        '</div>' +
      '</div>';
    }
    el.achGrid.innerHTML = html;
    write('achCount', el.achCount, n + ' / ' + list.length);
  }

  /* ------------------------------------------------------------ records */

  var recBack = 'title';

  function showRecords(back) {
    recBack = back || 'title';
    showOnly('records');
    buildRecords();
    autoFocus();
  }

  function closeRecords() {
    if (recBack === 'pause') { showPause(); }
    else { showTitle(); }
  }

  /* what the whole device has seen across every run */
  function buildRecords() {
    if (!el.recStats) { return; }
    var L = G.meta ? G.meta.lifetime() : null;
    var deep = U.store.get('best', 0);
    var bosses = 0;
    if (L && L.boss) {
      bosses = (L.boss.warden || 0) + (L.boss.tuskfather || 0) +
        (L.boss.dunereaper || 0) + (L.boss.titan || 0);
    }
    el.recStats.innerHTML = statBlock([
      [deep + ' / 16', 'deepest descent'],
      [L ? num(L.cycles) : 0, 'cycles deep'],
      [bosses, 'bosses felled'],
      [L ? num(L.cleanLands) : 0, 'lands cleared clean'],
      [L ? num(L.bestCombo) : 0, 'best combo'],
      [L ? num(L.kills) : 0, 'kills'],
      [L ? num(L.heads) : 0, 'heads blown'],
      [L ? num(L.challenges) : 0, 'challenges met'],
      [G.meta ? G.meta.unlockedCount() : 0, 'achievements earned']
    ]);
  }

  function showKeys(back) {
    keysBack = back || 'title';
    showOnly('keys');
    buildKeys();
    autoFocus();
  }

  function closeKeys() {
    if (keysBack === 'pause') { showPause(); }
    else { showTitle(); }
  }

  function buildKeys() {
    if (!el.keysGrid) { return; }
    var list = G.input.actionList();
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      html += '<div class="krow"><div class="kname">' + a.name + '</div><div class="kslots">' +
        '<button class="kslot" data-act="' + a.id + '" data-slot="0">' +
          G.input.keyLabel(a.keys[0]) + '</button>' +
        '<button class="kslot" data-act="' + a.id + '" data-slot="1">' +
          G.input.keyLabel(a.keys[1]) + '</button>' +
        '</div></div>';
    }
    el.keysGrid.innerHTML = html;
    var slots = el.keysGrid.querySelectorAll('.kslot');
    for (var s = 0; s < slots.length; s++) {
      slots[s].addEventListener('click', onSlot);
    }
  }

  function onSlot(ev) {
    ev.preventDefault();
    var btn = ev.currentTarget;
    var idx = focusables().indexOf(btn);
    btn.classList.add('listening');
    btn.textContent = 'PRESS\u2026';
    G.input.captureKey(
      btn.getAttribute('data-act'),
      parseInt(btn.getAttribute('data-slot'), 10),
      function () {
        buildKeys();
        writeKeyHint();
        focusAt(idx >= 0 ? idx : 0);
      }
    );
  }

  /* --------------------------------------------------------- character art */

  function showArt(back) {
    artBack = back || 'title';
    showOnly('art');
    buildArt();
    autoFocus();
  }

  function closeArt() {
    if (artBack === 'pause') { showPause(); }
    else { showTitle(); }
  }

  /* the list of creatures, the file each one wants, and whether it is there */
  function artRows(list, kind) {
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      html += '<div class="arow">' +
        '<div class="amain">' +
          '<div class="aname">' + c.name + '</div>' +
          '<div class="afile">' + c.file + '</div>' +
        '</div>' +
        '<div class="atag" data-tag="' + kind + ':' + c.id + '">checking</div>' +
        '<button class="abtn" data-copy="' + kind + ':' + c.id + '">Copy</button>' +
      '</div>';
    }
    return html;
  }

  function buildArt() {
    if (!el.artGrid) { return; }
    if (!G.artPrompts || !G.sprites) {
      el.artGrid.innerHTML = '<p class="sub">The art prompts are not loaded.</p>';
      return;
    }
    el.artGrid.innerHTML = artRows(G.artPrompts.list(), 'creature');
    var btns = el.artGrid.querySelectorAll('[data-copy]');
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener('click', onCopyPrompt);
    }

    if (el.worldGrid && G.artPrompts.worlds) {
      el.worldGrid.innerHTML = artRows(G.artPrompts.worlds(), 'world');
      var wbtns = el.worldGrid.querySelectorAll('[data-copy]');
      for (var w = 0; w < wbtns.length; w++) {
        wbtns[w].addEventListener('click', onCopyPrompt);
      }
    }
    checkArt();
  }

  function markArt(kind, id, text, good) {
    var tag = el.artGrid && el.artGrid.querySelector('[data-tag="' + kind + ':' + id + '"]');
    if (!tag && el.worldGrid) {
      tag = el.worldGrid.querySelector('[data-tag="' + kind + ':' + id + '"]');
    }
    if (!tag) { return; }
    tag.textContent = text;
    tag.classList.toggle('good', !!good);
  }

  /* which sheets and which painted lands are actually in assets/art */
  function checkArt() {
    var list = G.artPrompts.list();
    for (var i = 0; i < list.length; i++) {
      (function (c) {
        G.sprites.check(c.id, function (poses) {
          if (poses < 0) { markArt('creature', c.id, 'not painted yet', false); }
          else { markArt('creature', c.id, poses === 1 ? 'found · 1 pose' : 'found · ' + poses + ' poses', true); }
        });
      })(list[i]);
    }
    if (el.worldGrid && G.artPrompts.worlds && G.backdrop && G.backdrop.check) {
      var worlds = G.artPrompts.worlds();
      for (var w = 0; w < worlds.length; w++) {
        (function (c) {
          G.backdrop.check(c.id, function (found) {
            if (found) { markArt('world', c.id, 'painted', true); }
            else { markArt('world', c.id, 'not painted yet', false); }
          });
        })(worlds[w]);
      }
    }
  }

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () {
        done(copyFallback(text));
      });
      return;
    }
    done(copyFallback(text));
  }

  function copyFallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try {
      ta.select();
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function flashCopy(btn, ok) {
    if (!btn) { return; }
    if (!btn.getAttribute('data-label')) {
      btn.setAttribute('data-label', btn.textContent);
    }
    var label = btn.getAttribute('data-label');
    btn.textContent = ok ? 'Copied' : 'No clipboard';
    btn.classList.toggle('good', ok);
    setTimeout(function () {
      btn.textContent = label;
      btn.classList.remove('good');
    }, 1500);
  }

  function onCopyPrompt(ev) {
    ev.preventDefault();
    var btn = ev.currentTarget;
    var key = btn.getAttribute('data-copy') || '';
    var at = key.indexOf(':');
    var kind = at > 0 ? key.slice(0, at) : 'creature';
    var id = at > 0 ? key.slice(at + 1) : key;
    if (G.audio) { G.audio.init(); G.audio.resume(); G.audio.play('click'); }
    if (kind === 'world') {
      var w = G.artPrompts.world(id);
      if (!w) { return; }
      copyText(G.artPrompts.worldPrompt(w), function (ok) { flashCopy(btn, ok); });
      return;
    }
    var c = G.artPrompts.get(id);
    if (!c) { return; }
    copyText(G.artPrompts.forCreature(c), function (ok) { flashCopy(btn, ok); });
  }

  function onCopyAll() {
    copyText(G.artPrompts.all(), function (ok) {
      flashCopy($('btnArtAll'), ok);
    });
  }

  function onCopyWorldAll() {
    copyText(G.artPrompts.worldAll(), function (ok) {
      flashCopy($('btnWorldAll'), ok);
    });
  }

  function showPause() {
    var S = G.gameState;
    showOnly('pause');
    write('pauseSub', el.pauseSub, (S.level ? S.level.short : '') + ' \u00b7 ' + num(S.souls) + ' souls');
    autoFocus();
  }

  function showShop() {
    var S = G.gameState;
    showOnly('shop');
    buildShop(S);
    autoFocus();
  }

  function showClear() {
    var S = G.gameState;
    showOnly('clear');
    showHud(false);
    var next = (S.depth + 1 < G.LEVELS.length) ? G.LEVELS[S.depth + 1].name : 'Deeper still';
    write('clearKicker', el.clearKicker, 'Land ' + S.level.roman + ' cleared');
    write('clearName', el.clearName, S.level.name);
    write('clearNext', el.clearNext, 'Next: ' + next);
    el.clearStats.innerHTML = statBlock([
      [S.killsRun, 'kills'],
      [num(S.souls), 'souls'],
      [upgradesOwned(S), 'upgrades']
    ]);
    autoFocus();
  }

  function showOver() {
    var S = G.gameState;
    showOnly('over');
    showHud(false);
    write('overWhere', el.overWhere, S.level ? S.level.name : 'The Dark Woods');
    el.overStats.innerHTML = statBlock([
      ['Land ' + (S.level ? S.level.roman : 'I'), 'reached'],
      [S.killsRun, 'kills'],
      [num(S.soulsCollected), 'souls taken']
    ]);
    autoFocus();
  }

  function showVictory() {
    var S = G.gameState;
    showOnly('victory');
    showHud(false);
    el.winStats.innerHTML = statBlock([
      [S.killsRun, 'kills'],
      [num(S.soulsCollected), 'souls taken'],
      [upgradesOwned(S), 'upgrades']
    ]);
    autoFocus();
  }

  function showBoss(name) {
    if (!el.bossWrap) { return; }
    el.bossWrap.classList.remove('hidden');
    write('bossName', el.bossName, name);
    cache.bossW = null;
  }

  function hideBoss() {
    if (!el.bossWrap) { return; }
    el.bossWrap.classList.add('hidden');
    cache.bossW = null;
  }

  var flashTimer = null;
  function flash() {
    if (!el.flash) { return; }
    el.flash.classList.add('on');
    if (flashTimer) { clearTimeout(flashTimer); }
    flashTimer = setTimeout(function () {
      el.flash.classList.remove('on');
      flashTimer = null;
    }, 70);
  }

  /* --------------------------------------------------------- keyboard menus */

  /* every button on the screen in front, in the order it is drawn */
  function focusables() {
    var node = showScr ? scr[showScr] : null;
    if (!node) { return []; }
    var all = node.querySelectorAll('button');
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      if (b.disabled || b.classList.contains('hidden')) { continue; }
      out.push(b);
    }
    return out;
  }

  function paintFocus() {
    var list = focusables();
    for (var i = 0; i < list.length; i++) {
      if (i === focusIdx) { list[i].classList.add('kb-focus'); }
      else { list[i].classList.remove('kb-focus'); }
    }
  }

  function clearFocus() {
    var lit = document.querySelectorAll('.kb-focus');
    for (var i = 0; i < lit.length; i++) { lit[i].classList.remove('kb-focus'); }
    focusIdx = -1;
  }

  function focusAt(i) {
    var list = focusables();
    if (!list.length) { focusIdx = -1; return; }
    focusIdx = Math.max(0, Math.min(list.length - 1, i));
    paintFocus();
    var node = list[focusIdx];
    if (node && node.scrollIntoView) {
      try { node.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* older engines */ }
    }
  }

  function autoFocus() { focusAt(0); }

  function moveFocus(step) {
    var list = focusables();
    if (!list.length) { return; }
    if (focusIdx < 0) { focusAt(step > 0 ? 0 : list.length - 1); return; }
    focusAt((focusIdx + step + list.length) % list.length);
  }

  /* the key was used by a menu: true means the game must not see it */
  function keyNav(key, e) {
    if (!showScr) { return false; }

    if (key === 'Escape') {
      if (showScr === 'pause') { G.game.resume(); }
      else if (showScr === 'shop') { G.game.closeShop(); }
      else if (showScr === 'keys') { closeKeys(); }
      else if (showScr === 'art') { closeArt(); }
      else if (showScr === 'ach') { closeAch(); }
      else if (showScr === 'records') { closeRecords(); }
      return true;
    }

    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'ArrowLeft' ||
        key === 'ArrowRight' || key === 'W' || key === 'S' || key === 'Tab') {
      var up = (key === 'ArrowUp' || key === 'ArrowLeft' || key === 'S' ||
        (key === 'Tab' && e && e.shiftKey));
      moveFocus(up ? -1 : 1);
      return true;
    }

    if (key === 'Enter' || key === 'Space') {
      /* held down, it must not buy the same upgrade over and over */
      if (e && e.repeat) { return true; }
      var list = focusables();
      if (!list.length) { return true; }
      if (focusIdx < 0) { focusAt(0); }
      var node = focusables()[focusIdx];
      if (node) {
        if (G.audio) { G.audio.init(); G.audio.resume(); G.audio.play('click'); }
        node.click();
      }
      return true;
    }

    return false;
  }

  function screenVisible() { return showScr; }

  /* ------------------------------------------------------------------ wiring */

  function on(id, fn) {
    var node = $(id);
    if (!node) { return; }
    node.addEventListener('click', function (e) {
      e.preventDefault();
      G.audio.init();
      G.audio.resume();
      G.audio.play('click');
      fn();
    });
  }

  function syncMute() {
    if (!el.muteBtn) { return; }
    var off = G.audio.isMuted();
    el.muteBtn.classList.toggle('muted', off);
    el.muteBtn.textContent = off ? '\u2715' : '\u266A';
    el.muteBtn.setAttribute('aria-label', off ? 'Sound off' : 'Sound on');
  }

  function init() {
    el.hud = store('hud');
    el.levelChip = store('levelChip');
    el.soulsVal = store('soulsVal');
    el.pauseBtn = store('pauseBtn');
    el.muteBtn = store('muteBtn');
    el.hpFill = store('hpFill');
    el.hpText = store('hpText');
    el.hpBar = document.querySelector('.hp-bar');
    el.shieldFill = store('shieldFill');
    el.progWrap = store('progWrap');
    el.progFill = store('progFill');
    el.progText = store('progText');
    el.bossWrap = store('bossWrap');
    el.bossName = store('bossName');
    el.bossFill = store('bossFill');
    el.dashBtn = store('dashBtn');
    el.jumpBtn = store('jumpBtn');
    el.dashCd = store('dashCd');
    el.flash = store('flash');
    el.bestLine = store('bestLine');
    el.pauseSub = store('pauseSub');
    el.shopGrid = store('shopGrid');
    el.shopSouls = store('shopSouls');
    el.clearKicker = store('clearKicker');
    el.clearName = store('clearName');
    el.clearNext = store('clearNext');
    el.clearStats = store('clearStats');
    el.overWhere = store('overWhere');
    el.overStats = store('overStats');
    el.winStats = store('winStats');
    el.keyHint = store('keyHint');
    el.comboWrap = store('comboWrap');
    el.comboMult = store('comboMult');
    el.comboName = store('comboName');
    el.challengeWrap = store('challengeWrap');
    el.challengeText = store('challengeText');
    el.landBanner = store('landBanner');
    el.landBannerName = store('landBannerName');
    el.landBannerMod = store('landBannerMod');
    el.landBannerCh = store('landBannerCh');
    el.keysGrid = store('keysGrid');
    el.artGrid = store('artGrid');
    el.achGrid = store('achGrid');
    el.achCount = store('achCount');
    el.recStats = store('recStats');
    el.worldGrid = store('worldGrid');

    scr.title = store('scr-title');
    scr.pause = store('scr-pause');
    scr.shop = store('scr-shop');
    scr.clear = store('scr-clear');
    scr.over = store('scr-over');
    scr.victory = store('scr-victory');
    scr.keys = store('scr-keys');
    scr.art = store('scr-art');
    scr.ach = store('scr-ach');
    scr.records = store('scr-records');

    if (el.dashBtn) {
      el.dashBtn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        G.input.queueDash();
      });
    }

    if (el.jumpBtn) {
      el.jumpBtn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        G.input.queueJump();
      });
    }

    on('btnPlay', function () { G.game.startRun(); });
    on('btnResume', function () { G.game.resume(); });
    on('btnPauseShop', function () { G.game.openShop('pause'); });
    on('btnAbandon', function () { G.game.abandon(); });
    on('btnShopClose', function () { G.game.closeShop(); });
    on('btnClearShop', function () { G.game.openShop('clear'); });
    on('btnDescend', function () { G.game.nextLevel(); });
    on('btnRetry', function () { G.game.startRun(); });
    on('btnToTitle', function () { G.game.abandon(); });
    on('btnContinue', function () { G.game.continueDeeper(); });
    on('btnWinTitle', function () { G.game.abandon(); });
    on('btnKeys', function () { showKeys('title'); });
    on('btnArt', function () { showArt('title'); });
    on('btnAch', function () { showAch('title'); });
    on('btnPauseAch', function () { showAch('pause'); });
    on('btnAchBack', function () { closeAch(); });
    on('btnRecords', function () { showRecords('title'); });
    on('btnRecBack', function () { closeRecords(); });
    on('btnArtBack', function () { closeArt(); });
    on('btnArtAll', function () { onCopyAll(); });
    on('btnWorldAll', function () { onCopyWorldAll(); });
    on('btnPauseKeys', function () { showKeys('pause'); });
    on('btnKeysBack', function () { closeKeys(); });
    on('btnKeysReset', function () {
      var resetBtn = $('btnKeysReset');
      var idx = focusables().indexOf(resetBtn);
      G.input.resetBinds();
      buildKeys();
      writeKeyHint();
      if (idx >= 0) { focusAt(idx); }
    });

    if (el.pauseBtn) {
      el.pauseBtn.addEventListener('click', function (e) {
        e.preventDefault();
        G.game.pause();
      });
    }
    if (el.muteBtn) {
      el.muteBtn.addEventListener('click', function (e) {
        e.preventDefault();
        G.audio.init();
        G.audio.toggleMute();
        syncMute();
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { G.game.pause(); }
    });

    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    window.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    syncMute();
    showHud(false);
  }

  G.ui = {
    init: init,
    sync: sync,
    hideAll: hideAll,
    showHud: showHud,
    showLandBanner: showLandBanner,
    showTitle: showTitle,
    showPause: showPause,
    showShop: showShop,
    showArt: showArt,
    showAch: showAch,
    showRecords: showRecords,
    showClear: showClear,
    showOver: showOver,
    showVictory: showVictory,
    showBoss: showBoss,
    hideBoss: hideBoss,
    flash: flash,
    syncMute: syncMute,
    keyNav: keyNav,
    screenVisible: screenVisible
  };
})(window.G);
