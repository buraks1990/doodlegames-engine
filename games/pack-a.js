/* DoodleGames pack A: snake, dino-dash, doodle-hop, brick-breaker, paddle-pong,
   paper-plane, block-drop, doodle-2048, minesweeper, memory-match */
(function (DG) {
  var C = DG.C;

  // ---------- Doodle Snake ----------
  DG.register('snake', {
    title: 'Doodle Snake', help: 'Tap or swipe to turn, or use the arrows', w: 400, h: 400,
    pad: ['left', 'up', 'down', 'right'], swipe: true,
    create: function (A) {
      var N = 20, S = 20, snake, dir, queue, food, t, step;
      function place() {
        do { food = { x: A.randi(0, N - 1), y: A.randi(0, N - 1) }; }
        while (snake.some(function (p) { return p.x === food.x && p.y === food.y; }));
      }
      return {
        reset: function () {
          snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
          dir = { x: 1, y: 0 }; queue = []; t = 0; step = 0.12; place();
        },
        key: function (k, down) {
          if (!down) return;
          var d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k];
          if (!d) return;
          var lastD = queue.length ? queue[queue.length - 1] : dir;
          if (d[0] === -lastD.x && d[1] === -lastD.y) return;
          if (d[0] === lastD.x && d[1] === lastD.y) return;
          if (queue.length < 3) queue.push({ x: d[0], y: d[1] });
        },
        // Tap: turn towards the tap. Moving sideways? Tap above/below the head to turn up/down, and the other way round.
        up: function (x, y, start) {
          if (start && Math.abs(x - start.x) + Math.abs(y - start.y) > 25) return; // that was a swipe
          var hx = snake[0].x * S + S / 2, hy = snake[0].y * S + S / 2, cur = queue.length ? queue[queue.length - 1] : dir;
          var k = cur.x !== 0 ? (y < hy ? 'up' : 'down') : (x < hx ? 'left' : 'right');
          this.key(k, true);
        },
        update: function (dt) {
          t += dt;
          while (t >= step) {
            t -= step;
            if (queue.length) dir = queue.shift();
            var h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
            if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N ||
                snake.some(function (p, i) { return i < snake.length - 1 && p.x === h.x && p.y === h.y; })) {
              A.over('Ouch! Game over'); return;
            }
            snake.unshift(h);
            if (h.x === food.x && h.y === food.y) { A.addScore(1); step = Math.max(0.055, step - 0.003); place(); }
            else snake.pop();
          }
        },
        draw: function (g) {
          g.clear();
          g.circle(food.x * S + S / 2, food.y * S + S / 2, S / 2 - 3, { fill: C.red });
          g.line(food.x * S + S / 2, food.y * S + 3, food.x * S + S / 2 + 4, food.y * S - 1, C.green, 2);
          for (var i = snake.length - 1; i >= 0; i--) {
            var p = snake[i];
            g.rrect(p.x * S + 1, p.y * S + 1, S - 2, S - 2, 6, { fill: i === 0 ? C.green : '#7cc6b5', lw: 2 });
          }
          var h = snake[0];
          g.circle(h.x * S + 7 + dir.x * 3, h.y * S + 7 + dir.y * 3, 2, { fill: C.ink, stroke: false });
          g.circle(h.x * S + 13 + dir.x * 3, h.y * S + 7 + dir.y * 3, 2, { fill: C.ink, stroke: false });
          g.rect(0, 0, 400, 400, { stroke: C.ink, lw: 4, sketch: false });
        },
        bar: function () { return 'Length ' + snake.length; }
      };
    }
  });

  // ---------- Dino Dash ----------
  DG.register('dino-dash', {
    title: 'Dino Dash', help: 'Tap to jump, hold the bottom strip to duck', w: 640, h: 240,
    pad: ['down', 'action'], actionLabel: 'Jump',
    create: function (A) {
      var GY = 200, p, obs, speed, spawn, dist, clouds;
      return {
        reset: function () {
          p = { x: 60, y: GY - 44, w: 36, h: 44, vy: 0, duck: false }; obs = []; speed = 300; spawn = 1; dist = 0;
          clouds = [{ x: 200, y: 50 }, { x: 480, y: 80 }];
        },
        key: function (k, down) {
          if ((k === 'action' || k === 'up') && down && p.y >= GY - p.h - 0.1) p.vy = -640;
          if (k === 'down') p.duck = down;
        },
        // Touch: tap to jump; hold the strip below the ground to duck.
        down: function (x, y) { if (y > GY - 30) { p.duck = true; return; } if (p.y >= GY - p.h - 0.1) p.vy = -640; },
        up: function () { if (!A.keys.down) p.duck = false; },
        update: function (dt) {
          speed += dt * 8; dist += speed * dt; A.setScore(Math.floor(dist / 20));
          p.h = p.duck && p.y >= GY - 44 ? 26 : 44;
          p.vy += (p.duck ? 2800 : 1800) * dt; p.y += p.vy * dt;
          if (p.y > GY - p.h) { p.y = GY - p.h; p.vy = 0; }
          spawn -= dt;
          if (spawn <= 0) {
            if (dist > 3000 && Math.random() < 0.3) obs.push({ x: 660, y: A.pick([GY - 70, GY - 40]), w: 40, h: 22, bird: true });
            else { var tall = A.randi(30, 56); obs.push({ x: 660, y: GY - tall, w: A.randi(16, 34), h: tall }); }
            spawn = A.rand(0.8, 1.6) * 300 / speed + 0.35;
          }
          for (var i = obs.length - 1; i >= 0; i--) {
            var o = obs[i]; o.x -= speed * dt;
            if (o.x < -60) obs.splice(i, 1);
            else if (A.hit({ x: p.x + 6, y: p.y + 4, w: p.w - 12, h: p.h - 6 }, o)) A.over('Bonk! Game over');
          }
          clouds.forEach(function (c) { c.x -= speed * dt * 0.2; if (c.x < -80) c.x = 700; });
        },
        draw: function (g) {
          g.clear();
          clouds.forEach(function (c) { g.circle(c.x, c.y, 14, { fill: '#fff', lw: 2 }); g.circle(c.x + 18, c.y - 4, 18, { fill: '#fff', lw: 2 }); g.circle(c.x + 38, c.y, 13, { fill: '#fff', lw: 2 }); });
          g.line(0, GY, 640, GY, C.ink, 3);
          g.text('▼ hold here to duck', 630, GY + 26, { size: 13, align: 'right', color: C.gray });
          for (var x = -(dist % 40); x < 640; x += 40) g.line(x, GY + 8, x + 10, GY + 8, C.gray, 2);
          obs.forEach(function (o) {
            if (o.bird) {
              g.poly([o.x, o.y + 11, o.x + 20, o.y, o.x + 40, o.y + 11, o.x + 20, o.y + 22], { fill: C.purple });
              g.circle(o.x + 10, o.y + 9, 2, { fill: C.ink, stroke: false });
            } else {
              g.rrect(o.x, o.y, o.w, o.h + 2, 6, { fill: C.grass });
              g.line(o.x + o.w / 2, o.y + 8, o.x + o.w / 2, o.y + o.h - 6, C.green, 2);
            }
          });
          g.rrect(p.x, p.y, p.w, p.h, 8, { fill: C.gold });
          g.circle(p.x + p.w - 10, p.y + 10, 3, { fill: C.ink, stroke: false });
          g.line(p.x + 8, p.y + p.h, p.x + 8, p.y + p.h + 2, C.ink, 4);
          g.line(p.x + p.w - 10, p.y + p.h, p.x + p.w - 10, p.y + p.h + 2, C.ink, 4);
        }
      };
    }
  });

  // ---------- Doodle Hop ----------
  DG.register('doodle-hop', {
    title: 'Doodle Hop', help: '◀ ▶ or move your finger/mouse', w: 360, h: 540,
    pad: ['left', 'right'],
    create: function (A) {
      var p, plats, cam, top, usePointer;
      function addPlat(y) {
        var moving = top > 1500 && Math.random() < 0.25;
        plats.push({ x: A.rand(0, 290), y: y, w: 70, vx: moving ? A.pick([-60, 60]) : 0, spring: Math.random() < 0.08, broken: false, fragile: top > 800 && Math.random() < 0.12 });
      }
      return {
        reset: function () {
          p = { x: 165, y: 440, vx: 0, vy: -600 }; plats = []; cam = 0; top = 0; usePointer = false;
          plats.push({ x: 145, y: 500, w: 70, vx: 0 });
          for (var y = 430; y > -200; y -= A.rand(55, 85)) addPlat(y);
        },
        move: function () { usePointer = true; },
        key: function () { usePointer = false; },
        update: function (dt) {
          if (usePointer) p.vx = A.clamp((A.pointer.x - p.x - 15) * 6, -360, 360);
          else p.vx = (A.keys.left ? -320 : 0) + (A.keys.right ? 320 : 0);
          p.x += p.vx * dt; if (p.x < -30) p.x = 360; if (p.x > 360) p.x = -30;
          p.vy += 1300 * dt; var oy = p.y; p.y += p.vy * dt;
          plats.forEach(function (pl) {
            if (pl.vx) { pl.x += pl.vx * dt; if (pl.x < 0 || pl.x > 290) pl.vx *= -1; }
            if (!pl.broken && p.vy > 0 && oy + 34 <= pl.y && p.y + 34 >= pl.y && p.x + 26 > pl.x && p.x + 4 < pl.x + pl.w) {
              if (pl.fragile) { pl.broken = true; return; }
              p.vy = pl.spring ? -1050 : -640;
            }
          });
          if (p.y < cam + 220) cam = p.y - 220;
          top = Math.max(top, -cam); A.setScore(Math.floor(top / 10));
          var minY = Math.min.apply(null, plats.map(function (q) { return q.y; }));
          while (minY > cam - 120) { minY -= A.rand(55, 70 + Math.min(40, top / 200)); addPlat(minY); }
          plats = plats.filter(function (q) { return q.y < cam + 600; });
          if (p.y > cam + 560) A.over('You fell!');
        },
        draw: function (g) {
          g.clear();
          var ctx = g.ctx; ctx.save(); ctx.translate(0, -cam);
          plats.forEach(function (pl) {
            if (pl.broken) return;
            g.rrect(pl.x, pl.y, pl.w, 12, 6, { fill: pl.fragile ? C.brown : pl.vx ? C.blue : C.grass });
            if (pl.spring) { g.rect(pl.x + 28, pl.y - 10, 14, 10, { fill: C.gray, lw: 2 }); }
          });
          g.rrect(p.x, p.y, 30, 34, 10, { fill: C.gold });
          g.circle(p.x + 10, p.y + 12, 3, { fill: C.ink, stroke: false });
          g.circle(p.x + 20, p.y + 12, 3, { fill: C.ink, stroke: false });
          g.line(p.x + 9, p.y + 22, p.x + 21, p.y + 22, C.ink, 2);
          ctx.restore();
        }
      };
    }
  });

  // ---------- Brick Breaker ----------
  DG.register('brick-breaker', {
    title: 'Brick Breaker', help: 'Mouse / finger or ◀ ▶, Space to launch', w: 480, h: 400,
    pad: ['left', 'action', 'right'], actionLabel: 'Go',
    create: function (A) {
      var pad, ball, bricks, lives, level;
      var cols = [C.red, C.yellow, C.gold, C.green, C.blue, C.purple];
      function build() {
        bricks = [];
        for (var r = 0; r < 5 + Math.min(level, 3); r++) for (var c = 0; c < 10; c++)
          bricks.push({ x: 12 + c * 46, y: 40 + r * 22, w: 42, h: 18, c: cols[r % cols.length], hp: r < level - 1 ? 2 : 1 });
      }
      function resetBall() { ball = { x: pad.x + pad.w / 2, y: 352, vx: 0, vy: 0, stuck: true }; }
      function launch() { if (ball.stuck) { var s = 280 + level * 30; ball.vx = A.rand(-0.5, 0.5) * s; ball.vy = -s; ball.stuck = false; } }
      return {
        reset: function () { pad = { x: 200, w: 80 }; lives = 3; level = 1; build(); resetBall(); },
        key: function (k, d) { if (k === 'action' && d) launch(); },
        down: function () { launch(); },
        update: function (dt) {
          if (A.keys.left) pad.x -= 420 * dt;
          if (A.keys.right) pad.x += 420 * dt;
          if (A.pointer.down || (!A.keys.left && !A.keys.right && A.pointer.x)) { /* follow pointer when used */ }
          pad.x = A.clamp(pad.x, 0, 480 - pad.w);
          if (ball.stuck) { ball.x = pad.x + pad.w / 2; return; }
          ball.x += ball.vx * dt; ball.y += ball.vy * dt;
          if (ball.x < 7) { ball.x = 7; ball.vx = Math.abs(ball.vx); }
          if (ball.x > 473) { ball.x = 473; ball.vx = -Math.abs(ball.vx); }
          if (ball.y < 7) { ball.y = 7; ball.vy = Math.abs(ball.vy); }
          if (ball.vy > 0 && ball.y > 352 && ball.y < 368 && ball.x > pad.x - 6 && ball.x < pad.x + pad.w + 6) {
            var sp = Math.hypot(ball.vx, ball.vy) * 1.01, off = (ball.x - pad.x - pad.w / 2) / (pad.w / 2);
            var ang = off * 1.05; ball.vx = Math.sin(ang) * sp; ball.vy = -Math.cos(ang) * sp; ball.y = 352;
          }
          if (ball.y > 410) { lives--; if (lives <= 0) A.over('Game over'); else resetBall(); }
          for (var i = 0; i < bricks.length; i++) {
            var b = bricks[i];
            if (ball.x + 7 > b.x && ball.x - 7 < b.x + b.w && ball.y + 7 > b.y && ball.y - 7 < b.y + b.h) {
              var ox = Math.min(ball.x + 7 - b.x, b.x + b.w - ball.x + 7), oy = Math.min(ball.y + 7 - b.y, b.y + b.h - ball.y + 7);
              if (ox < oy) ball.vx *= -1; else ball.vy *= -1;
              b.hp--; if (b.hp <= 0) { bricks.splice(i, 1); A.addScore(10); }
              break;
            }
          }
          if (!bricks.length) { level++; build(); resetBall(); }
        },
        move: function (x) { pad.x = A.clamp(x - pad.w / 2, 0, 480 - pad.w); },
        draw: function (g) {
          g.clear();
          bricks.forEach(function (b) { g.rect(b.x, b.y, b.w, b.h, { fill: b.hp > 1 ? C.gray : b.c, lw: 2 }); });
          g.rrect(pad.x, 360, pad.w, 12, 6, { fill: C.ink });
          g.circle(ball.x, ball.y, 7, { fill: C.pink, lw: 2 });
          g.text('Lives ' + lives + '   Level ' + level, 470, 18, { size: 16, align: 'right', color: C.gray });
          if (ball.stuck) g.text('Click or Space to launch', 240, 300, { size: 18, color: C.gray });
        }
      };
    }
  });

  // ---------- Paddle Pong ----------
  DG.register('paddle-pong', {
    title: 'Paddle Pong', help: '▲ ▼ or mouse / finger. First to 7 wins', w: 480, h: 320,
    pad: ['up', 'down'], best: false,
    create: function (A) {
      var me, ai, ball, sc, serveT;
      function serve(dir) { ball = { x: 240, y: 160, vx: 260 * dir, vy: A.rand(-150, 150) }; serveT = 0.8; }
      return {
        reset: function () { me = 130; ai = 130; sc = [0, 0]; serve(1); },
        move: function (x, y) { me = A.clamp(y - 30, 0, 260); },
        update: function (dt) {
          if (A.keys.up) me -= 360 * dt; if (A.keys.down) me += 360 * dt; me = A.clamp(me, 0, 260);
          var target = ball.y - 30 + Math.sin(performance.now() / 300) * 18;
          ai += A.clamp(target - ai, -230 * dt, 230 * dt); ai = A.clamp(ai, 0, 260);
          if (serveT > 0) { serveT -= dt; return; }
          ball.x += ball.vx * dt; ball.y += ball.vy * dt;
          if (ball.y < 7 || ball.y > 313) { ball.vy *= -1; ball.y = A.clamp(ball.y, 7, 313); }
          if (ball.vx < 0 && ball.x < 30 && ball.x > 14 && ball.y > me - 4 && ball.y < me + 64) {
            ball.vx = -ball.vx * 1.06; ball.vy = (ball.y - me - 30) * 8; ball.x = 30;
          }
          if (ball.vx > 0 && ball.x > 450 && ball.x < 466 && ball.y > ai - 4 && ball.y < ai + 64) {
            ball.vx = -ball.vx * 1.04; ball.vy = (ball.y - ai - 30) * 7; ball.x = 450;
          }
          if (ball.x < -10) { sc[1]++; serve(1); }
          if (ball.x > 490) { sc[0]++; A.setScore(sc[0]); serve(-1); }
          if (sc[0] >= 7) A.win('You win ' + sc[0] + '–' + sc[1] + '!');
          if (sc[1] >= 7) A.over('Computer wins ' + sc[1] + '–' + sc[0]);
        },
        draw: function (g) {
          g.clear();
          for (var y = 8; y < 320; y += 24) g.line(240, y, 240, y + 12, C.gray, 3);
          g.text(sc[0], 200, 36, { size: 40, bold: true }); g.text(sc[1], 280, 36, { size: 40, bold: true });
          g.rrect(16, me, 12, 60, 6, { fill: C.blue }); g.rrect(452, ai, 12, 60, 6, { fill: C.red });
          g.circle(ball.x, ball.y, 7, { fill: C.gold, lw: 2 });
        }
      };
    }
  });

  // ---------- Paper Plane ----------
  DG.register('paper-plane', {
    title: 'Paper Plane', help: 'Tap, click or Space to flap', w: 360, h: 520,
    pad: ['action'], actionLabel: 'Flap',
    // Bee variant (companion of the Honeybee Doodle page): a bee flies between flower stems.
    variants: { bee: { title: 'Busy Bee', help: 'Tap, click or Space to buzz up\nFly between the flowers!', bg: '#eaf6ff' } },
    create: function (A) {
      var p, pipes, t, started, BEE = A.variant === 'bee', OUCH = BEE ? 'Bzzt! Bumped a flower' : 'Crumpled!';
      function flower(x, y, c) {
        for (var k = 0; k < 6; k++) { var an = k * Math.PI / 3; g0.circle(x + Math.cos(an) * 11, y + Math.sin(an) * 11, 8, { fill: c, lw: 2 }); }
        g0.circle(x, y, 7, { fill: C.gold, lw: 2 });
      }
      var g0 = A.g;
      function flap() { p.vy = -330; started = true; }
      return {
        reset: function () { p = { x: 90, y: 240, vy: 0 }; pipes = []; t = 0; started = false; },
        key: function (k, d) { if ((k === 'action' || k === 'up') && d) flap(); },
        down: function () { flap(); },
        update: function (dt) {
          if (!started) { p.y = 240 + Math.sin(performance.now() / 200) * 8; return; }
          p.vy += 1000 * dt; p.y += p.vy * dt; t -= dt;
          if (t <= 0) { pipes.push({ x: 380, gap: A.rand(110, 370), done: false }); t = 1.45; }
          for (var i = pipes.length - 1; i >= 0; i--) {
            var q = pipes[i]; q.x -= 150 * dt;
            if (!q.done && q.x + 56 < p.x) { q.done = true; A.addScore(1); }
            if (q.x < -70) pipes.splice(i, 1);
            var x0 = BEE ? q.x + 12 : q.x, x1 = BEE ? q.x + 44 : q.x + 56;
            if (p.x + 18 > x0 && p.x - 18 < x1 && (p.y - 10 < q.gap - 72 || p.y + 10 > q.gap + 72)) A.over(OUCH);
          }
          if (p.y > 500 || p.y < -20) A.over(OUCH);
        },
        draw: function (g) {
          if (BEE) {
            g.clear('#eaf6ff');
            g.rect(0, 470, 360, 60, { fill: '#9ed36a', stroke: false, sketch: false });
            g.circle(60, 70, 18, { fill: '#fff', stroke: false }); g.circle(82, 64, 22, { fill: '#fff', stroke: false }); g.circle(104, 72, 16, { fill: '#fff', stroke: false });
            g.circle(250, 120, 14, { fill: '#fff', stroke: false }); g.circle(268, 114, 18, { fill: '#fff', stroke: false });
            var cols = [C.pink, C.red, '#9b5de5', '#ff9f1c'];
            pipes.forEach(function (q, i) {
              var c = cols[Math.abs(Math.round(q.gap)) % cols.length];
              // stems from the ground and hanging from above, a flower at each end of the gap
              g.rect(q.x + 20, q.gap + 72, 16, 520, { fill: C.green, lw: 2 });
              g.poly([q.x + 34, q.gap + 150, q.x + 56, q.gap + 132, q.x + 34, q.gap + 162], { fill: '#7cc36a', lw: 2 });
              g.rect(q.x + 20, -4, 16, q.gap - 72 + 4, { fill: C.green, lw: 2 });
              g.poly([q.x + 22, q.gap - 150, q.x, q.gap - 132, q.x + 22, q.gap - 162], { fill: '#7cc36a', lw: 2 });
              flower(q.x + 28, q.gap + 90, c); flower(q.x + 28, q.gap - 90, c);
            });
            var ab = A.clamp(p.vy / 700, -0.5, 0.6), cx = g.ctx, flap = Math.sin(performance.now() / 40);
            cx.save(); cx.translate(p.x, p.y); cx.rotate(ab);
            cx.globalAlpha = 0.75;
            g.circle(-4, -12 - flap * 2, 9, { fill: '#ffffff', lw: 1.8 }); g.circle(7, -11 + flap * 2, 8, { fill: '#ffffff', lw: 1.8 });
            cx.globalAlpha = 1;
            g.poly([-24, 0, -16, -3, -16, 3], { fill: C.ink, stroke: false });
            cx.beginPath(); cx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2); cx.fillStyle = C.gold; cx.fill(); cx.lineWidth = 2.5; cx.strokeStyle = C.ink; cx.stroke();
            cx.save(); cx.clip(); cx.fillStyle = C.ink; cx.fillRect(-8, -14, 5, 28); cx.fillRect(2, -14, 5, 28); cx.restore();
            g.circle(13, -3, 2.2, { fill: C.ink, stroke: false });
            g.line(15, -9, 20, -16, C.ink, 1.6); g.line(11, -10, 13, -18, C.ink, 1.6);
            cx.restore();
            if (!started) g.text('Tap to buzz', 180, 320, { size: 22, color: C.gray });
            return;
          }
          g.clear();
          pipes.forEach(function (q) {
            g.rect(q.x, -4, 56, q.gap - 72 + 4, { fill: C.yellow });
            g.rect(q.x, q.gap + 72, 56, 520, { fill: C.yellow });
            g.poly([q.x, q.gap + 72, q.x + 28, q.gap + 52, q.x + 56, q.gap + 72], { fill: '#f6d6b0' });
            g.poly([q.x, q.gap - 72, q.x + 28, q.gap - 52, q.x + 56, q.gap - 72], { fill: '#f6d6b0' });
          });
          var a = A.clamp(p.vy / 600, -0.6, 0.8), ctx = g.ctx;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
          g.poly([-20, -10, 22, 0, -20, 10, -12, 0], { fill: '#fff' });
          g.line(-12, 0, 22, 0, C.gray, 1.5);
          ctx.restore();
          g.line(0, 506, 360, 506, C.ink, 3);
          if (!started) g.text('Tap to fly', 180, 320, { size: 22, color: C.gray });
        }
      };
    }
  });

  // ---------- Block Drop ----------
  DG.register('block-drop', {
    title: 'Block Drop', help: 'Drag to move, tap to rotate, swipe down to drop', w: 340, h: 440, repeat: true,
    pad: ['left', 'up', 'down', 'right', 'action'], actionLabel: '⤓',
    create: function (A) {
      var CW = 10, CH = 20, S = 22, grid, cur, next, t, lines, level;
      var SH = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[1, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 0]]];
      var COL = [C.blue, C.gold, C.purple, C.green, C.yellow, C.red, C.pink];
      function newPiece() { var i = A.randi(0, 6); return { m: SH[i].map(function (r) { return r.slice(); }), c: COL[i], x: 3, y: 0 }; }
      function fits(m, x, y) {
        for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) if (m[r][c]) {
          var X = x + c, Y = y + r;
          if (X < 0 || X >= CW || Y >= CH || (Y >= 0 && grid[Y][X])) return false;
        }
        return true;
      }
      function rot(m) { return m[0].map(function (_, i) { return m.map(function (r) { return r[i]; }).reverse(); }); }
      function lock() {
        cur.m.forEach(function (r, ry) { r.forEach(function (v, rx) { if (v && cur.y + ry >= 0) grid[cur.y + ry][cur.x + rx] = cur.c; }); });
        var cleared = 0;
        for (var y = CH - 1; y >= 0; y--) if (grid[y].every(Boolean)) { grid.splice(y, 1); grid.unshift(new Array(CW).fill(0)); cleared++; y++; }
        if (cleared) { lines += cleared; A.addScore([0, 100, 300, 500, 800][cleared] * level); level = 1 + Math.floor(lines / 10); }
        cur = next; next = newPiece();
        if (!fits(cur.m, cur.x, cur.y)) A.over('Stacked out!');
      }
      function drop() { if (fits(cur.m, cur.x, cur.y + 1)) cur.y++; else lock(); }
      function rotate() { var r = rot(cur.m); for (var k2 = 0; k2 < 3; k2++) { var o = [0, -1, 1][k2]; if (fits(r, cur.x + o, cur.y)) { cur.m = r; cur.x += o; break; } } }
      function hard() { while (fits(cur.m, cur.x, cur.y + 1)) { cur.y++; A.addScore(2); } lock(); }
      // Touch on the board: drag sideways to move one column per cell width, drag down to soft-drop,
      // tap to rotate, quick swipe down to hard-drop.
      var tch = null;
      return {
        reset: function () { grid = []; for (var i = 0; i < CH; i++) grid.push(new Array(CW).fill(0)); cur = newPiece(); next = newPiece(); t = 0; lines = 0; level = 1; },
        key: function (k, d) {
          if (!d) return;
          if (k === 'left' && fits(cur.m, cur.x - 1, cur.y)) cur.x--;
          if (k === 'right' && fits(cur.m, cur.x + 1, cur.y)) cur.x++;
          if (k === 'down') { drop(); A.addScore(1); }
          if (k === 'up') rotate();
          if (k === 'action') hard();
        },
        down: function (x, y) { tch = { x: x, y: y, mx: 0, my: 0, moved: false, piece: cur, t: Date.now() }; },
        move: function (x, y, isDown) {
          if (!isDown || !tch || tch.piece !== cur) return;
          var cols = Math.trunc((x - tch.x) / S), rows = Math.trunc((y - tch.y) / S);
          while (tch.mx < cols && fits(cur.m, cur.x + 1, cur.y)) { cur.x++; tch.mx++; tch.moved = true; }
          while (tch.mx > cols && fits(cur.m, cur.x - 1, cur.y)) { cur.x--; tch.mx--; tch.moved = true; }
          if (cols !== tch.mx) tch.mx = cols;
          while (tch.my < rows) { tch.my++; tch.moved = true; if (fits(cur.m, cur.x, cur.y + 1)) { cur.y++; A.addScore(1); } else { lock(); tch = null; return; } }
        },
        up: function (x, y) {
          if (!tch) return;
          var dx = x - tch.x, dy = y - tch.y, dt = Date.now() - tch.t, same = tch.piece === cur;
          if (same && dy > 50 && dt < 250 && Math.abs(dy) > Math.abs(dx) * 1.5) hard();
          else if (same && !tch.moved && Math.abs(dx) < 12 && Math.abs(dy) < 12) rotate();
          tch = null;
        },
        update: function (dt) { t += dt; var sp = Math.max(0.08, 0.7 - (level - 1) * 0.06); if (t > sp) { t = 0; drop(); } },
        draw: function (g) {
          g.clear();
          g.rect(0, 0, CW * S, CH * S, { fill: '#fff', lw: 3, sketch: false });
          for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) if (grid[y][x]) g.rect(x * S + 1, y * S + 1, S - 2, S - 2, { fill: grid[y][x], lw: 1.5, sketch: false });
          var gy = cur.y; while (fits(cur.m, cur.x, gy + 1)) gy++;
          cur.m.forEach(function (r, ry) { r.forEach(function (v, rx) { if (v) {
            g.rect((cur.x + rx) * S + 2, (gy + ry) * S + 2, S - 4, S - 4, { stroke: C.gray, lw: 1.5, sketch: false });
            g.rect((cur.x + rx) * S + 1, (cur.y + ry) * S + 1, S - 2, S - 2, { fill: cur.c, lw: 1.5, sketch: false }); } }); });
          g.text('Next', 280, 30, { size: 20 });
          next.m.forEach(function (r, ry) { r.forEach(function (v, rx) { if (v) g.rect(240 + rx * 18, 50 + ry * 18, 16, 16, { fill: next.c, lw: 1.5, sketch: false }); }); });
          g.text('Lines', 280, 150, { size: 18, color: C.gray }); g.text(lines, 280, 175, { size: 26, bold: true });
          g.text('Level', 280, 220, { size: 18, color: C.gray }); g.text(level, 280, 245, { size: 26, bold: true });
        }
      };
    }
  });

  // ---------- 2048 Doodle ----------
  DG.register('doodle-2048', {
    title: '2048 Doodle', help: 'Arrow keys or swipe to merge tiles', w: 400, h: 400,
    pad: ['left', 'up', 'down', 'right'], swipe: true,
    create: function (A) {
      var b, won;
      var cols = { 2: '#fff3d6', 4: '#ffe0a8', 8: '#f9b97a', 16: '#f79a6a', 32: '#f2775a', 64: '#e4572e', 128: '#e9d36a', 256: '#d9c74e', 512: '#9ccc65', 1024: '#4db6ac', 2048: '#3a86ff' };
      function add() {
        var e = []; for (var i = 0; i < 16; i++) if (!b[i]) e.push(i);
        if (e.length) b[A.pick(e)] = Math.random() < 0.9 ? 2 : 4;
      }
      function line(idx) {
        var v = idx.map(function (i) { return b[i]; }).filter(Boolean), out = [], moved = false;
        for (var i = 0; i < v.length; i++) {
          if (v[i] === v[i + 1]) { out.push(v[i] * 2); A.addScore(v[i] * 2); if (v[i] * 2 === 2048) won = true; i++; }
          else out.push(v[i]);
        }
        while (out.length < 4) out.push(0);
        idx.forEach(function (ii, k) { if (b[ii] !== out[k]) moved = true; b[ii] = out[k]; });
        return moved;
      }
      function canMove() {
        for (var i = 0; i < 16; i++) { if (!b[i]) return true; if (i % 4 < 3 && b[i] === b[i + 1]) return true; if (i < 12 && b[i] === b[i + 4]) return true; }
        return false;
      }
      return {
        reset: function () { b = new Array(16).fill(0); won = false; add(); add(); },
        key: function (k, d) {
          if (!d) return;
          var moved = false;
          for (var r = 0; r < 4; r++) {
            var idx;
            if (k === 'left') idx = [r * 4, r * 4 + 1, r * 4 + 2, r * 4 + 3];
            else if (k === 'right') idx = [r * 4 + 3, r * 4 + 2, r * 4 + 1, r * 4];
            else if (k === 'up') idx = [r, r + 4, r + 8, r + 12];
            else if (k === 'down') idx = [r + 12, r + 8, r + 4, r];
            else return;
            if (line(idx)) moved = true;
          }
          if (moved) add();
          if (won) { won = false; A.win('2048! You win!'); }
          else if (!canMove()) A.over('No more moves');
        },
        draw: function (g) {
          g.clear();
          g.rrect(8, 8, 384, 384, 14, { fill: C.light });
          for (var i = 0; i < 16; i++) {
            var x = 18 + (i % 4) * 94, y = 18 + Math.floor(i / 4) * 94, v = b[i];
            g.rrect(x, y, 84, 84, 10, { fill: v ? (cols[v] || '#2b2b2b') : '#f7f2e4', stroke: v ? C.ink : '#d8d0bc', lw: 2 });
            if (v) g.text(v, x + 42, y + 44, { size: v >= 1024 ? 28 : v >= 128 ? 34 : 40, bold: true, color: v > 2048 ? '#fff' : C.ink });
          }
        }
      };
    }
  });

  // ---------- Minesweeper ----------
  DG.register('minesweeper', {
    title: 'Minesweeper', help: 'Click to dig · right-click or long-press to flag', w: 360, h: 400,
    best: 'low', format: function (n) { return n.toFixed(1) + 's'; },
    create: function (A) {
      var N = 9, M = 10, S = 40, cells, first, revealed, holdT, holdCell, done, flagMode;
      function at(x, y) { return x >= 0 && y >= 0 && x < N && y < N ? cells[y * N + x] : null; }
      function nb(c, f) { for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) if (dx || dy) { var n = at(c.x + dx, c.y + dy); if (n) f(n); } }
      function plant(safe) {
        var placed = 0;
        while (placed < M) { var c = A.pick(cells); if (!c.mine && Math.abs(c.x - safe.x) > 1 || !c.mine && Math.abs(c.y - safe.y) > 1) { c.mine = true; placed++; } }
        cells.forEach(function (c) { c.n = 0; nb(c, function (n) { if (n.mine) c.n++; }); });
      }
      function open(c) {
        if (c.open || c.flag) return;
        if (first) { first = false; plant(c); }
        c.open = true; revealed++;
        if (c.mine) { done = true; cells.forEach(function (q) { if (q.mine) q.open = true; }); A.over('Boom! Hit a mine', { record: false }); return; }
        if (c.n === 0) nb(c, open);
        if (revealed === N * N - M && !done) { done = true; A.setScore(A.time()); A.win('Cleared in ' + A.time().toFixed(1) + 's!'); }
      }
      function cellAt(x, y) { if (y < 40) return null; return at(Math.floor(x / S), Math.floor((y - 40) / S)); }
      function flag(c) { if (c && !c.open) c.flag = !c.flag; }
      return {
        reset: function () { cells = []; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) cells.push({ x: x, y: y, mine: false, open: false, flag: false, n: 0 }); first = true; revealed = 0; done = false; holdCell = null; flagMode = false; },
        down: function (x, y) {
          if (y < 40 && x > 240) { flagMode = !flagMode; return; }
          holdCell = cellAt(x, y); holdT = 0;
        },
        up: function (x, y) { if (holdCell && holdT < 0.4) { if (flagMode) flag(holdCell); else open(holdCell); } holdCell = null; },
        alt: function (x, y) { flag(cellAt(x, y)); holdCell = null; },
        update: function (dt) {
          if (!done && !first) A.setScore(A.time());
          if (holdCell) { holdT += dt; if (holdT >= 0.4) { flag(holdCell); holdCell = null; } }
        },
        draw: function (g) {
          g.clear();
          g.text('💣 ' + (M - cells.filter(function (c) { return c.flag; }).length), 12, 20, { size: 20, align: 'left' });
          g.rrect(244, 6, 108, 28, 8, { fill: flagMode ? C.red : '#fff', lw: 2 });
          g.text(flagMode ? '🚩 Flag mode' : '⛏ Dig mode', 298, 21, { size: 16, color: flagMode ? '#fff' : C.ink });
          var nc = ['', C.blue, C.green, C.red, C.purple, C.brown, C.pink, C.ink, C.gray];
          cells.forEach(function (c) {
            var x = c.x * S, y = 40 + c.y * S;
            g.rect(x + 1, y + 1, S - 2, S - 2, { fill: c.open ? (c.mine ? C.red : '#fff') : C.light, lw: 1.5, sketch: false });
            if (c.open && c.mine) g.text('💣', x + S / 2, y + S / 2 + 1, { size: 22 });
            else if (c.open && c.n) g.text(c.n, x + S / 2, y + S / 2 + 1, { size: 24, bold: true, color: nc[c.n] });
            else if (c.flag) g.text('🚩', x + S / 2, y + S / 2 + 1, { size: 22 });
          });
        }
      };
    }
  });

  // ---------- Memory Match ----------
  DG.register('memory-match', {
    title: 'Memory Match', help: 'Flip two cards, find all pairs', w: 400, h: 400,
    best: 'low', format: function (n) { return n + ' moves'; },
    create: function (A) {
      var cards, open, lock, found;
      var ICONS = ['🍎', '🐱', '⭐', '🎈', '🚗', '🌵', '🍩', '🐟'];
      return {
        reset: function () {
          var d = A.shuffle(ICONS.concat(ICONS));
          cards = d.map(function (ic, i) { return { ic: ic, x: 12 + (i % 4) * 96, y: 12 + Math.floor(i / 4) * 96, up: false, done: false }; });
          open = []; lock = 0; found = 0;
        },
        down: function (x, y) {
          if (lock > 0) return;
          var c = cards.find(function (q) { return x > q.x && x < q.x + 88 && y > q.y && y < q.y + 88; });
          if (!c || c.up || c.done) return;
          c.up = true; open.push(c);
          if (open.length === 2) {
            A.addScore(1);
            if (open[0].ic === open[1].ic) { open[0].done = open[1].done = true; open = []; found++; if (found === 8) A.win('All pairs in ' + A.getScore() + ' moves!'); }
            else lock = 0.8;
          }
        },
        update: function (dt) { if (lock > 0) { lock -= dt; if (lock <= 0) { open.forEach(function (c) { c.up = false; }); open = []; } } },
        draw: function (g) {
          g.clear();
          cards.forEach(function (c) {
            if (c.up || c.done) { g.rrect(c.x, c.y, 88, 88, 10, { fill: c.done ? '#dff3e4' : '#fff' }); g.text(c.ic, c.x + 44, c.y + 46, { size: 44 }); }
            else { g.rrect(c.x, c.y, 88, 88, 10, { fill: C.blue }); g.text('?', c.x + 44, c.y + 46, { size: 40, color: '#fff', bold: true }); }
          });
        }
      };
    }
  });
})(window.DG);
