# Math Rats 🐀🐀 — Velma & Louise: House of X

**▶ Play online: https://stuart-gray.github.io/Math-Rats/**

A cozy 3D browser game that helps a grade 7 student practise solving algebra equations and build mental math. The stars are two real pet rats, **Velma** and **Louise**, who sneak through a house solving equations on their way to the Legendary Snack Stash.

Built by Stuart (a dad who works in education and edtech) with Claude.

## Play it

- **Easiest:** open `velma-and-louise-house-of-x.html` in any modern browser. It is one self-contained file; the only things it loads from the internet are Three.js and the fonts.
- **Online:** https://stuart-gray.github.io/Math-Rats/ (GitHub Pages, rebuilt on every push to `main`).

Controls:

- **Tap or click a glowing ring** and Velma scurries straight there, around the furniture, and opens the puzzle.
- **Tap the floor** to walk anywhere (or drag to steer), or use the **arrow keys / WASD**.
- **🐾 Show me the way** (or **G**) walks to the nearest puzzle, or to the mouse hole once it's open.
- **E** (or the Investigate button) opens a puzzle you're standing next to.
- **Tap the cheese counter** to open the joke book and the sticker book.

## Reasons to come back

- **Cheese Dash:** a 45-second mental-math speed round each time the rats go through a mouse hole (skippable, and can be switched off in Settings), plus a practice button on the title screen. Adding, subtracting, times tables, dividing, negatives (Hard/Expert, when allowed) and missing-number facts like □ + 7 = 15. Right answers are accepted the moment they're typed; +1 cheese each, +2 for every 5 in a row. Misses come back on the results card with a mental-math trick. The Dash has its own adaptive level.
- **Daily streak:** the title screen shows the last week as paw prints and how many days in a row she has played (a day counts once she solves a puzzle or finishes a Dash).
- **Sticker book:** one sticker for every puzzle spot in the house (new rooms get stickers automatically), plus stickers for streaks, Dash scores, solving in your head, below-zero answers, clean sweeps, zoomies and the Snack Stash. Stickers are kept even if the grown-ups' report is reset.
- **Title portrait:** a painted version of a photo of the real Velma and Louise (the original photo is not in the repo).

## The world

A new run opens with a short 3D intro: Velma and Louise find their cage door unlatched, nudge it open and scurry down the ramp into the kitchen. Reaching the Snack Stash plays a matching ending. Both are skippable (tap, click or any key).

One room per level:

1. **Kitchen** (their cage is here): cookie jar on a scale, fridge magnets, toaster
2. **Living Room**: Sir Whiskerton the sleeping cat (and his collar tag), the sock basket, the piano
3. **Bathroom**: the drippy pipe under the vanity, the rubber duck fleet in the tub (climb in and out up the towel), and the toilet paper tower. Run a full lap around the toilet for a zoomies bonus.
4. **Basement**: down the laundry chute. The Rat-o-matic machine (x goes in, each box does one operation, the answer comes out; its sign shows the chain forwards, and once solved it runs backwards to show the undo steps), the sock-eating washing machine, and the peanut butter shelves
5. **Garden**: out through the cat flap. The balance seesaw (it loads up with the puzzle: x's are seed sacks, added numbers are weights, taken-away numbers are balloons lifting their side, so "do the same to both sides" is visible), the carrot patch, and a fallen sunflower full of seeds
6. **Attic**: up the ivy. Grandma's trunk, the music box and the thermometer, which always goes below zero
5. **The Legendary Snack Stash**: a mountain of sunflower seeds, three whole crackers and one perfect blueberry

Equations are woven into objects in each room. Cheese crumbs reveal rat jokes and puns, without repeats in a run.

**Velma and Louise** are sisters who travel side by side. Both are warm chocolate brown with large cupped pink ears, a lighter fawn muzzle, pink nose, big glossy black eyes, long whiskers and thick scaly tails. Louise is a touch lighter with a broad white belly curving up her sides; Velma has only a thin white chest stripe.

## How the math is taught

- Every step is **"undo with the opposite operation, on both sides"**, in reverse order (shoes before socks).
- Working is laid out vertically, like on paper: the equation on top, each opposite operation under the term it undoes on both sides, a slash through cancelling pairs, a rule line, then the new equation with an answer box.
- Each step: choose the operation from 3 options (wrong choices get a friendly explanation), then do the arithmetic mentally.
- Hints escalate from strategy to mental-math tricks: count back, take 10 then adjust, skip-count, number line for negatives.
- **Negative answers:** the **+/−** button next to every answer box flips the sign. The first negative answer in a run shows a tip on how to enter it, and typing the right number with the wrong sign gets a "so close, flip the sign" message instead of a plain "not quite".
- **Calculator:** in step-by-step mode a **🧮 Calculator** button opens Louise's pocket calculator for checking mental math before pressing Check. It can be switched off in Settings. Use is shown in the grown-ups' report but doesn't count as a slip.
- Every solve ends with a **"check it"** line that plugs x back in.
- **"Solve it in my head"** earns bonus cheese, then shows the full worked solution.
- A **recipe card** explains all the methods, including how to enter negative numbers.

## Puzzle types

| Type | Forms | Default |
|---|---|---|
| One-step | x + b, x − b, ax, x/a (each room opens with one) | On |
| Two-step | ax ± b, x/a ± b, a(x + b) | On |
| Three-step | a(x + b) ± d, worked outside in | Off |
| Variables on both sides | ax + b = ex + d, gather the x's first | Off |

## Settings and difficulty

- Music and sound effects on, volume adjustable. Each run (and each room) picks a different tune in the same cozy style; "Play a different tune" skips to another.
- Speech bubbles stay long enough to read (longer for longer jokes), queue up instead of replacing each other, pause while a puzzle is open, and have an × to close them. Settings can make them stay extra long or until closed.
- **Adaptive difficulty** (default): each puzzle type has its own level. Two quick, clean solves in a row move it up; a puzzle with 2+ slips or hints moves it down.
- With adaptive off, pick a fixed level: Easy, Medium, Hard or Expert.
- Easy and Medium never use negative numbers. Hard and Expert use them only when **Include negative integers** is on (the default). The attic thermometer is always below zero.

## Grown-ups' progress report

**Press and hold for 2 seconds** on the title screen ("For grown-ups"). For each puzzle type it shows level, number solved, first-try rate, average time, hints per puzzle, calculator use and the trickiest part (choosing the step vs. the arithmetic), plus recent puzzles and a reset option. A Cheese Dash section shows rounds, best and average score, accuracy, level and the trickiest kind of fact, plus days played and the best streak.

Progress is saved in the browser's localStorage under `vl-house-of-x-v1`, `vl-house-of-x-settings`, `vl-house-of-x-stats` and `vl-house-of-x-book` (streak and stickers), so it is per browser and per device.

## Developing

Needs Node 20 or newer.

```bash
npm install        # once
npm run dev        # live-reloading dev server at http://localhost:5173
npm test           # checks every puzzle type at every level (whole numbers, no negatives on Easy/Medium)
npm run build      # builds dist/index.html and copies it to velma-and-louise-house-of-x.html
```

The build produces **one self-contained HTML file** (all JS and CSS inlined; Three.js r128 from cdnjs). The same file is used for GitHub Pages, the Claude artifact and double-click play.

### Code layout

```
index.html              page markup (HUD, puzzle sheet, menus)
src/main.js             boots the game
src/styles.css          all styles
src/maths/              puzzle generator, Cheese Dash facts, hints, maths formatting (no DOM, tested by npm test)
src/rooms/              room story data, 3D stage and furniture for each room, the cage and the stash
src/rats/               Velma, Louise and Sir Whiskerton
src/audio/              synthesized music (with tune variety) and sound effects
src/ui/                 puzzle sheet, working, calculator, speech bubbles, Cheese Dash, sticker book, menus and reports
src/assets/             the painted title portrait
src/progress/           saving, settings, stats, adaptive difficulty, streak and stickers (book.js)
src/game/               shared state, game loop, tap-to-walk pathfinding, room flow, cutscenes
scripts/                puzzle checker and build helper
.github/workflows/      GitHub Pages deploy and pull-request checks
```

## Publishing (free)

**Recommended: GitHub Pages.** It's free, fast, and works on laptops, Chromebooks, iPads and iPhones. The workflow in `.github/workflows/pages.yml` builds and deploys on every push to `main`.

The repo is public so Pages is free. Pages must be set to Settings → Pages → Source: **GitHub Actions**. Nothing in the repo is secret, and progress is saved on each player's own device, not in the repo.

Alternatives if the repo should stay private: Netlify or Cloudflare Pages (both free, connect to a private repo), or embed the single HTML file in a Google Site with an "Embed code" block (works, but the game runs in a small frame).

## Roadmap

- Playtest with our player and let her results guide changes.
- More jokes and story moments.
- Real 3D rat models.
- Cross-device progress.
