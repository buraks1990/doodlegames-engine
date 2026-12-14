# DoodleGames Engine

A tiny HTML5 canvas game engine in one plain JavaScript file, with a set of classic games built on it: Snake, Dino Dash, Doodle Hop, Brick Breaker, Paddle Pong, Paper Plane, Block Drop, 2048, Minesweeper and Memory Match.

**▶ Play the demo:** https://buraks1990.github.io/doodlegames-engine/

This is the engine behind [DoodleGames](https://doodlegames.org/), a site of free fan games inspired by Google Doodles, where every page has a game you can play right in the browser.

## Why

- **No framework, no build step.** `engine.js` plus one file per group of games, loaded with a normal `<script>` tag.
- **A game is just an object.** The engine handles the canvas, the game loop, input, the score bar, pause, restart, fullscreen, start and game-over screens.
- **Sharp on every screen.** A fixed logical size (for example 480 × 360) is scaled for the device pixel ratio, so game code never thinks about screen sizes.
- **Mouse, keyboard and touch.** Pointer Events for taps and drags; arrow keys / WASD / Space; an on-screen pad on touch devices.
- **Best scores in `localStorage`.** Nothing is sent to a server.

## Quick start

```html
<div class="dg" data-game="my-game">
  <div class="dg-stage"><canvas></canvas></div>
  <div class="dg-pad"></div>
</div>

<script src="engine.js"></script>
<script>
  DG.register('my-game', {
    title: 'Tap the Dot',
    help: 'Tap the dot before it moves!',
    w: 480, h: 360,
    create(A) {
      let x, y, t;
      const move = () => { x = A.rand(40, A.W - 40); y = A.rand(40, A.H - 40); t = 1.2; };
      return {
        reset() { move(); },
        update(dt) { t -= dt; if (t <= 0) A.over('Too slow!'); },
        draw(g) {
          g.clear();
          g.circle(x, y, 24, { fill: A.C.red });
        },
        down(px, py) {
          if (Math.hypot(px - x, py - y) < 30) { A.addScore(1); move(); }
        },
      };
    },
  });
  DG.mountAll();
</script>
```

Open `index.html` to see the full setup with the classic games in `games/pack-a.js`.

## API in short

`DG.register(slug, def)`:

| Field | Meaning |
| --- | --- |
| `title`, `help` | Shown on the start screen |
| `w`, `h` | Logical size of the play area |
| `scoreLabel`, `best` | Score name; `best: 'low'` when a lower score is better |
| `dark`, `bg` | Dark theme and background colour |
| `variants` | Named versions of the same game, read with `A.variant` |
| `pad` | On-screen buttons for touch devices |
| `create(A)` | Returns the game instance |

The instance can have `reset`, `update(dt)`, `draw(g)`, `down(x, y)`, `move(x, y, isDown)`, `up(x, y)` and `key(name, isDown)`.

`A` gives you `W`, `H`, `C` (colours), `rand`, `randi`, `pick`, `clamp`, `addScore`, `setScore`, `getScore`, `over(message)`, `time()` and `keys`.

`g` draws with `clear`, `rect`, `rrect`, `circle`, `poly`, `line` and `text`, and exposes the raw `ctx`.

## About

Made by Burak for [DoodleGames](https://doodlegames.org/). The engine and games were built with help from an AI coding assistant (Claude), then tested and tuned by hand. Write-up: [One tiny canvas engine for a whole site of browser games](https://dev.to/doodlegames_fb87f8b660b95/one-tiny-canvas-engine-for-a-whole-site-of-browser-games-5gk5).

These are original fan games. DoodleGames is not affiliated with Google.

## License

MIT. See [LICENSE](LICENSE).
