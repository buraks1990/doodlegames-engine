/* DoodleGames engine — tiny canvas game runtime shared by all games. */
(function () {
  'use strict';
  var C = {
    ink: '#2b2b2b', paper: '#fffdf5', line: '#dfe7f2', margin: '#f4b6b6',
    red: '#e4572e', blue: '#3a86ff', green: '#2a9d8f', yellow: '#f4a261',
    gold: '#e9c46a', purple: '#8e6cdf', pink: '#ef476f', gray: '#9a958a',
    light: '#ece6d6', sky: '#cfe8ff', grass: '#9ccc65', brown: '#8d6e63'
  };
  var FONT = '"Patrick Hand", "Comic Sans MS", "Comic Neue", cursive';
  var KEYMAP = {
    ArrowLeft: 'left', a: 'left', A: 'left',
    ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down',
    ' ': 'action', Enter: 'action'
  };

  var DG = { games: {}, C: C, FONT: FONT };
  DG.register = function (slug, def) { DG.games[slug] = def; };

  function makeDraw(ctx, W, H, TOP) {
    TOP = TOP || 0;
    function style(o) {
      o = o || {};
      return o;
    }
    var g = {
      ctx: ctx,
      clear: function (bg) {
        ctx.fillStyle = bg || C.paper;
        ctx.fillRect(0, -TOP, W, H + TOP);
        if (!bg) {
          ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath();
          for (var y = 24 - Math.ceil(TOP / 24) * 24; y < H; y += 24) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
          ctx.stroke();
        }
      },
      line: function (x1, y1, x2, y2, color, lw) {
        ctx.strokeStyle = color || C.ink; ctx.lineWidth = lw || 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      },
      rect: function (x, y, w, h, o) {
        o = style(o);
        if (o.fill) { ctx.fillStyle = o.fill; ctx.fillRect(x, y, w, h); }
        if (o.stroke !== false) {
          ctx.strokeStyle = o.stroke || C.ink; ctx.lineWidth = o.lw || 2.5; ctx.lineJoin = 'round';
          ctx.strokeRect(x, y, w, h);
          if (o.sketch !== false && w > 6 && h > 6) {
            ctx.globalAlpha = 0.35; ctx.lineWidth = 1.2;
            ctx.strokeRect(x + 1.5, y - 1, w - 1, h + 1.5);
            ctx.globalAlpha = 1;
          }
        }
      },
      rrect: function (x, y, w, h, r, o) {
        o = style(o);
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
        if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
        if (o.stroke !== false) { ctx.strokeStyle = o.stroke || C.ink; ctx.lineWidth = o.lw || 2.5; ctx.stroke(); }
      },
      circle: function (x, y, r, o) {
        o = style(o);
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
        if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
        if (o.stroke !== false) {
          ctx.strokeStyle = o.stroke || C.ink; ctx.lineWidth = o.lw || 2.5; ctx.stroke();
          if (o.sketch !== false && r > 5) {
            ctx.globalAlpha = 0.35; ctx.lineWidth = 1.2; ctx.beginPath();
            ctx.arc(x + 1.2, y - 0.8, r, 0.3, Math.PI * 1.9); ctx.stroke(); ctx.globalAlpha = 1;
          }
        }
      },
      poly: function (pts, o) {
        o = style(o);
        ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
        for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        ctx.closePath();
        if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
        if (o.stroke !== false) { ctx.strokeStyle = o.stroke || C.ink; ctx.lineWidth = o.lw || 2.5; ctx.lineJoin = 'round'; ctx.stroke(); }
      },
      text: function (str, x, y, o) {
        o = style(o);
        ctx.font = (o.bold ? 'bold ' : '') + (o.size || 20) + 'px ' + FONT;
        ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
        if (o.outline) { ctx.strokeStyle = o.outline; ctx.lineWidth = 4; ctx.strokeText(str, x, y); }
        ctx.fillStyle = o.color || C.ink; ctx.fillText(str, x, y);
      }
    };
    return g;
  }

  function Game(root) {
    var slug = root.getAttribute('data-game');
    var def = DG.games[slug];
    if (!def) { root.textContent = 'Game not found: ' + slug; return; }
    // Every game gets a bar on top of its picture: the pause button on the left, then Score and Best
    // (and anything the game adds with inst.bar()). The game itself keeps its own w x h area below
    // the bar, so nothing in the game sits behind the pause button. GamePlayer.astro uses the same TOP.
    var W = def.w || 480, GH = def.h || 360;
    var TOP = def.top !== undefined ? def.top : Math.round(Math.max(32, W / 10)), H = GH + TOP;
    var canvas = root.querySelector('canvas') || document.createElement('canvas');
    if (!canvas.parentNode) root.querySelector('.dg-stage').appendChild(canvas);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.aspectRatio = W + ' / ' + H;
    canvas.setAttribute('tabindex', '0');
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = makeDraw(ctx, W, GH, TOP);
    var scoreEl = root.querySelector('.dg-score');
    var bestEl = root.querySelector('.dg-best');
    var bestKey = 'dg-best-' + slug;
    var lowBest = def.best === 'low';
    var best = null;
    try { var b = localStorage.getItem(bestKey); if (b !== null) best = parseFloat(b); } catch (e) {}

    var state = 'ready', score = 0, msg = '', inst = null, last = 0, paused = false, startedAt = 0;
    var keys = {}, pointer = { x: 0, y: 0, down: false };

    var api = {
      W: W, H: GH, g: g, C: C, keys: keys, pointer: pointer, variant: root.getAttribute('data-variant') || '',
      rand: function (a, b) { return a + Math.random() * (b - a); },
      randi: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
      shuffle: function (arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; },
      clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
      dist: function (x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); },
      hit: function (a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; },
      setScore: function (n) { score = n; renderScore(); },
      addScore: function (n) { score += (n === undefined ? 1 : n); renderScore(); },
      getScore: function () { return score; },
      time: function () { return (performance.now() - startedAt) / 1000; },
      over: function (text, opts) { finish(text || 'Game over', opts); },
      win: function (text, opts) { finish(text || 'You win!', opts); },
      state: function () { return state; }
    };

    function fmt(n) { return def.format ? def.format(n) : String(Math.round(n)); }
    function renderScore() {
      if (scoreEl) scoreEl.textContent = fmt(score);
      if (bestEl) bestEl.textContent = best === null ? '–' : fmt(best);
    }
    function finish(text, opts) {
      if (state !== 'play') return;
      opts = opts || {};
      state = 'over'; msg = text;
      var record = opts.record === undefined ? true : opts.record;
      if (record && def.best !== false) {
        if (best === null || (lowBest ? score < best : score > best)) {
          best = score;
          try { localStorage.setItem(bestKey, String(best)); } catch (e) {}
        }
      }
      overAt = performance.now();
      renderScore();
      try { root.dispatchEvent(new CustomEvent('dg:over', { bubbles: true, detail: { score: score, best: best } })); } catch (e) {}
    }
    var overAt = 0;

    function start() {
      score = 0; state = 'play'; msg = ''; startedAt = performance.now();
      inst = def.create(api);
      if (inst.reset) inst.reset();
      renderScore();
      try { root.dispatchEvent(new CustomEvent('dg:start', { bubbles: true })); } catch (e) {}
      canvas.focus({ preventScroll: true });
    }

    function drawBar(vb) {
      var dark = vb.dark !== undefined ? vb.dark : def.dark;
      ctx.fillStyle = dark ? 'rgba(8,6,20,0.92)' : '#ede6d3'; ctx.fillRect(0, 0, W, TOP);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.10)' : 'rgba(43,43,43,0.18)'; ctx.fillRect(0, TOP - 1, W, 1);
      var fg = dark ? '#ece9ff' : C.ink, sub = dark ? '#b9b3e0' : C.gray;
      var size = Math.round(TOP * 0.5), cy = TOP / 2 + 1, x = TOP + 6;
      ctx.font = 'bold ' + size + 'px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      var lab = (vb.scoreLabel || def.scoreLabel || 'Score') + ' ';
      ctx.fillStyle = sub; ctx.fillText(lab, x, cy); x += ctx.measureText(lab).width;
      var sv = fmt(score); ctx.fillStyle = fg; ctx.fillText(sv, x, cy); x += ctx.measureText(sv).width + size;
      if (def.best !== false) {
        var bl = 'Best ', bv = best === null ? '–' : fmt(best);
        ctx.fillStyle = sub; ctx.fillText(bl, x, cy); x += ctx.measureText(bl).width;
        ctx.fillStyle = fg; ctx.fillText(bv, x, cy); x += ctx.measureText(bv).width + size;
      }
      var right = W - 10;
      // inst.barDraw(ctx, right, cy, TOP) can draw icons (such as lives) at the right end; it returns their width.
      if (inst && inst.barDraw) { ctx.save(); var used = inst.barDraw(ctx, right, cy, TOP) || 0; ctx.restore(); right -= used + (used ? size * 0.6 : 0); }
      var extra = inst && inst.bar ? inst.bar() : '';
      if (extra) {
        ctx.font = 'bold ' + size + 'px ' + FONT; ctx.textBaseline = 'middle';
        ctx.textAlign = 'right'; ctx.fillStyle = fg;
        if (ctx.measureText(extra).width < right - x) ctx.fillText(extra, right, cy);
      }
    }

    function overlay() {
      var vt = (def.variants || {})[api.variant] || {}, dark = vt.dark !== undefined ? vt.dark : def.dark;
      var fg = dark ? '#ece9ff' : C.ink, sub = dark ? '#b9b3e0' : C.gray;
      ctx.fillStyle = dark ? (vt.overlay || 'rgba(15,10,28,0.88)') : 'rgba(255,253,245,0.86)'; ctx.fillRect(0, 0, W, H);
      var cy = H / 2, help = vt.help || def.help;
      if (state === 'ready') {
        var hl = help ? String(help).split('\n') : [];
        g.text(vt.title || def.title || slug, W / 2, hl.length > 1 ? cy - 56 : cy - 40, { size: Math.min(44, W / 9), bold: true, color: fg });
        if (hl.length === 1) g.text(hl[0], W / 2, cy + 4, { size: 18, color: sub });
        // A second help line is a tip: bigger, bold and yellow so it stands out.
        else if (hl.length > 1) {
          g.text(hl[0], W / 2, cy - 22, { size: 18, color: sub });
          g.text(hl[1], W / 2, cy + 6, { size: Math.min(24, W / 12), bold: true, color: dark ? '#ffe680' : C.ink });
        }
        g.rrect(W / 2 - 90, cy + 30, 180, 44, 12, { fill: C.gold });
        g.text('▶  Play', W / 2, cy + 52, { size: 24, bold: true });
      } else if (state === 'over') {
        g.text(msg, W / 2, cy - 44, { size: Math.min(38, W / 11), bold: true, color: fg });
        if (def.best !== false) g.text('Score: ' + fmt(score) + '   Best: ' + (best === null ? '–' : fmt(best)), W / 2, cy - 4, { size: 22, color: fg });
        g.rrect(W / 2 - 90, cy + 26, 180, 44, 12, { fill: C.gold });
        g.text('↻  Play again', W / 2, cy + 48, { size: 22, bold: true });
      } else if (paused) {
        g.text('Paused', W / 2, cy, { size: 40, bold: true, color: fg });
        g.text('Tap ▶ or press P to resume', W / 2, cy + 36, { size: 18, color: sub });
      }
    }

    function frame(t) {
      var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      if (state === 'play' && !paused && inst && inst.update) inst.update(dt);
      var vb = (def.variants || {})[api.variant] || {};
      if (TOP) { ctx.fillStyle = vb.bg || def.bg || (def.dark ? '#14112a' : C.paper); ctx.fillRect(0, 0, W, TOP); ctx.save(); ctx.translate(0, TOP); }
      if (inst && inst.draw) inst.draw(g); else g.clear(vb.bg || (def.dark ? (def.bg || '#14112a') : undefined));
      if (TOP) { ctx.restore(); drawBar(vb); }
      if (state !== 'play' || paused) overlay();
      var pm = state !== 'play' ? '' : paused ? 'paused' : 'playing';
      if (pbtn && pm !== pbtn.dataset.mode) {
        pbtn.dataset.mode = pm; pbtn.hidden = !pm;
        pbtn.innerHTML = pm === 'paused'
          ? '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z" fill="currentColor"/></svg>'
          : '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="2.5" width="3.4" height="11" rx="1" fill="currentColor"/><rect x="9.6" y="2.5" width="3.4" height="11" rx="1" fill="currentColor"/></svg>';
        pbtn.setAttribute('aria-label', pm === 'paused' ? 'Resume game' : 'Pause game');
      }
      if (pm && (placeN++ % 20 === 0)) placePause();
      requestAnimationFrame(frame);
    }

    // Pause button in the top-left corner of every game (shown only while playing).
    // Games keep that corner (about 56 x 52 game pixels) free of scores and other things.
    var pbtn = document.createElement('button');
    pbtn.type = 'button'; pbtn.className = 'dg-pause'; pbtn.hidden = true;
    var stage = root.querySelector('.dg-stage');
    if (stage) stage.appendChild(pbtn);
    // Keep the button on the game picture's own top-left corner (the picture can be letterboxed, e.g. in fullscreen).
    function placePause() {
      if (!stage || pbtn.hidden) return;
      var r = canvas.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      var sc = Math.min(r.width / W, r.height / H);
      var bh = Math.max(TOP, 24) * sc, size = Math.max(22, Math.min(36, bh - 6)), m = (bh - size) / 2;
      pbtn.style.width = pbtn.style.height = size + 'px';
      pbtn.style.left = (r.left - sr.left + (r.width - W * sc) / 2 + Math.max(4, m)) + 'px';
      pbtn.style.top = (r.top - sr.top + (r.height - H * sc) / 2 + m) + 'px';
    }
    var placeN = 0;
    pbtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); });
    pbtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (state === 'play') { paused = !paused; canvas.focus({ preventScroll: true }); } });

    function canStart() { return state === 'ready' || (state === 'over' && performance.now() - overAt > 400); }
    // The yellow Play / Play again button drawn by overlay(); only a press on it starts the game.
    function onPlayButton(p) {
      var top = (state === 'ready' ? H / 2 + 30 : H / 2 + 26) - 6;
      return p.x >= W / 2 - 96 && p.x <= W / 2 + 96 && p.fy >= top && p.fy <= top + 56;
    }

    function sendKey(name, down, raw) {
      if (down && canStart() && (name === 'action' || name === 'up')) { start(); return true; }
      if (state !== 'play') return false;
      if (down && name === 'pause') { paused = !paused; return true; }
      if (paused) return false;
      if (name) keys[name] = down;
      if (inst && inst.key) inst.key(name, down, raw);
      return true;
    }

    function onKey(e, down) {
      if (!root.isConnected) return;
      var active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA') ) return;
      var focused = root.contains(active) || state === 'play';
      if (!focused) return;
      var name = KEYMAP[e.key] || (e.key === 'p' || e.key === 'P' ? (def.typing ? null : 'pause') : null);
      if (def.typing && state === 'play' && e.key.length === 1) name = null;
      if (def.typing && state === 'play' && e.key === ' ') name = null;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var wasPlaying = state === 'play';
      var handled = sendKey(name, down, e.key);
      var typed = def.typing && wasPlaying && (e.key.length === 1 || e.key === 'Backspace');
      if ((handled && name) || typed) e.preventDefault();
    }
    document.addEventListener('keydown', function (e) { if (!e.repeat || def.repeat) onKey(e, true); });
    document.addEventListener('keyup', function (e) { onKey(e, false); });

    function pos(e) {
      var r = canvas.getBoundingClientRect();
      var p = e.touches && e.touches.length ? e.touches[0] : (e.changedTouches && e.changedTouches.length ? e.changedTouches[0] : e);
      // The picture is letterboxed inside the canvas box (object-fit: contain), e.g. in fullscreen.
      var sc = Math.min(r.width / W, r.height / H), ox = r.left + (r.width - W * sc) / 2, oy = r.top + (r.height - H * sc) / 2;
      var fy = (p.clientY - oy) / sc;
      return { x: (p.clientX - ox) / sc, y: fy - TOP, fy: fy };
    }
    var swipeStart = null;
    canvas.addEventListener('pointerdown', function (e) {
      var p = pos(e); pointer.x = p.x; pointer.y = p.y;
      canvas.focus({ preventScroll: true });
      if (state !== 'play') { if (canStart() && onPlayButton(p)) start(); return; }
      if (paused) { paused = false; return; }
      pointer.down = true; swipeStart = { x: p.x, y: p.y, t: performance.now(), ox: p.x, oy: p.y, swiped: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      if (inst && inst.down) inst.down(p.x, p.y);
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = pos(e); pointer.x = p.x; pointer.y = p.y;
      if (state === 'play' && !paused && inst && inst.move) inst.move(p.x, p.y, pointer.down);
      // Live swipes (def.swipeLive): turn as soon as the finger has moved far enough, without waiting
      // for it to lift, and keep reading new swipes during the same drag.
      if (def.swipeLive && pointer.down && swipeStart && state === 'play' && !paused) {
        var ldx = p.x - swipeStart.x, ldy = p.y - swipeStart.y;
        var lr = canvas.getBoundingClientRect(); var lmin = (def.swipeMin || 18) * W / lr.width;
        if (Math.max(Math.abs(ldx), Math.abs(ldy)) > lmin) {
          var ldir = Math.abs(ldx) > Math.abs(ldy) ? (ldx > 0 ? 'right' : 'left') : (ldy > 0 ? 'down' : 'up');
          if (inst && inst.key) { inst.key(ldir, true); inst.key(ldir, false); }
          swipeStart.x = p.x; swipeStart.y = p.y; swipeStart.swiped = true;
        }
      }
    });
    var onPointerUp = function (e) {
      var p = pos(e); pointer.x = p.x; pointer.y = p.y;
      if (!pointer.down) return;
      pointer.down = false;
      if (state !== 'play' || paused) return;
      if (inst && inst.up) inst.up(p.x, p.y, swipeStart);
      if (def.swipe && swipeStart && !swipeStart.swiped) {
        var dx = p.x - swipeStart.x, dy = p.y - swipeStart.y;
        var r = canvas.getBoundingClientRect(); var min = 30 * W / r.width;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > min) {
          var dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          if (inst && inst.key) { inst.key(dir, true); inst.key(dir, false); }
        }
      }
      swipeStart = null;
    };
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('touchmove', function (e) { if (state === 'play') e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); if (state === 'play' && inst && inst.alt) { var p = pos(e); inst.alt(p.x, p.y); } });

    // On-screen buttons for touch devices
    var pad = root.querySelector('.dg-pad');
    if (pad && def.pad) {
      var labels = { left: '◀', right: '▶', up: '▲', down: '▼', action: def.actionLabel || '●' };
      def.pad.forEach(function (name) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'dg-btn dg-btn-' + name; b.textContent = labels[name];
        b.setAttribute('aria-label', name);
        var press = function (e) { e.preventDefault(); b.classList.add('on'); if (state !== 'play') return; sendKey(name, true); };
        var release = function (e) { e.preventDefault(); b.classList.remove('on'); sendKey(name, false); };
        b.addEventListener('pointerdown', press);
        b.addEventListener('pointerup', release);
        b.addEventListener('pointerleave', function (e) { if (b.classList.contains('on')) release(e); });
        pad.appendChild(b);
      });
      pad.classList.add('dg-pad-' + def.pad.length);
    }
    // On-screen letter keyboard for typing games (phones and tablets have no physical keyboard).
    if (pad && def.letters) {
      pad.classList.add('dg-letters');
      ['qwertyuiop', 'asdfghjkl', 'zxcvbnm⌫'].forEach(function (row) {
        var r = document.createElement('div'); r.className = 'dg-krow';
        row.split('').forEach(function (ch) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'dg-key'; b.textContent = ch.toUpperCase();
          b.setAttribute('aria-label', ch === '⌫' ? 'Backspace' : ch);
          b.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            if (state !== 'play' || !inst || !inst.key) return;
            inst.key(null, true, ch === '⌫' ? 'Backspace' : ch);
          });
          r.appendChild(b);
        });
        pad.appendChild(r);
      });
    }
    var fs = root.querySelector('.dg-fullscreen');
    if (fs) fs.addEventListener('click', function () {
      // Fullscreen the whole player, so the score bar and touch buttons stay visible.
      var el = root;
      if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      var lockWide = function () {
        // Wide games fill a phone screen much better in landscape.
        if (W > H * 1.2 && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
      };
      if (el.requestFullscreen) el.requestFullscreen().then(lockWide).catch(function () {});
      else if (el.webkitRequestFullscreen) { el.webkitRequestFullscreen(); lockWide(); }
    });
    var fsLabel = fs ? fs.innerHTML : '';
    var onFs = function () {
      var on = (document.fullscreenElement || document.webkitFullscreenElement) === root;
      root.classList.toggle('dg-is-fs', on);
      if (fs) fs.innerHTML = on ? '✕ Exit' : fsLabel;
      if (!on && screen.orientation && screen.orientation.unlock) { try { screen.orientation.unlock(); } catch (e) {} }
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    var rs = root.querySelector('.dg-restart');
    if (rs) rs.addEventListener('click', function () { start(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'play') paused = true; });

    renderScore();
    requestAnimationFrame(frame);
    root._dg = { start: start, api: api, sendKey: sendKey, state: function () { return state; }, pause: function () { if (state === 'play') paused = true; } };
  }

  // Load the handwriting font only after the page has fully loaded, so it never delays the page.
  // The canvas redraws every frame, so text switches to the font as soon as it arrives.
  var fontStarted = false;
  function loadFont(url) {
    if (fontStarted || !url || !window.FontFace || !document.fonts) return;
    fontStarted = true;
    var go = function () {
      // Fetched as a low-priority file (not as a font request), so it never counts as critical.
      var opts = { priority: 'low' };
      var p = window.fetch ? fetch(url, opts).then(function (r) { return r.arrayBuffer(); }) : null;
      (p ? p.then(function (buf) { return new FontFace('Patrick Hand', buf).load(); })
         : new FontFace('Patrick Hand', 'url(' + url + ')').load())
        .then(function (f) { document.fonts.add(f); }).catch(function () {});
    };
    if (document.readyState === 'complete') setTimeout(go, 0);
    else window.addEventListener('load', function () { setTimeout(go, 0); });
  }

  DG.mountAll = function () {
    var roots = document.querySelectorAll('[data-game]');
    for (var i = 0; i < roots.length; i++) {
      loadFont(roots[i].getAttribute('data-font'));
      if (!roots[i]._dg) Game(roots[i]);
    }
  };
  window.DG = DG;
})();
