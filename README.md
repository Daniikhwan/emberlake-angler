# Emberlake Angler 🎣

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Daniikhwan/emberlake-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Daniikhwan/emberlake-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**One lake. One day. Dawn to dusk — how heavy is your stringer?**

Emberlake Angler is a complete fishing game about reading a mountain lake.
You fish a full day (06:00–19:00, about six real minutes) from a wooden dock
while the sky, sun and water re-light around you: pink dawn, bright midday,
golden hour, purple dusk. The fish follow the clock — trout feed at dawn,
bass at midday, catfish and mist eels at dusk, and the rare **Golden Koi**
only shows itself in the golden light.

## How to play

1. **Cast** — hold `Space` (or press & hold) to charge the cast, release to
   throw. Cast depth is a real choice: shallow water means perch and carp,
   deep water means catfish and the big ones.
2. **Read the bobber** — a fish cruises in under the surface, nibbles, then
   dives the bobber with a `!`. Tap `Space` the instant it dives. Too early
   spooks it; too late and it spits the hook.
3. **Win the duel** — hold to reel, but the fish telegraphs and then *runs*.
   Reeling through a run spikes line tension toward the SNAP marker; release
   to let it cool while the fish takes line back. At Rocky Point, steer with
   `A`/`D` to keep a running fish off the snagging rocks.
4. **Land it** — species card with weight, length and coin value; it goes in
   the logbook and the day's stringer total.
5. **Spend & adapt** — sell value becomes gear in the dockside shop (rod =
   farther casts & softer tension, line = hotter tension limit, reel = faster
   winch) and bait (worm / corn / lure, each loved by different species).

Move between three spots — **Reed Shallows** (fast bites, koi at golden
hour), **Deep Channel** (slow bites, biggest fish), **Rocky Point** (pike
country, snag risk) — with `A`/`D` or by clicking the wooden signs.
Eight hand-drawn species, each with its own shape, pattern, fight strength,
favourite spot/hour/bait and price per kilo. At 19:00 the day is summarised
and rated; coins, gear and the logbook carry into tomorrow.

Keys: `Space`/click cast·hook·reel · `A`/`D` spot & steer · `1–3` bait ·
`B` shop · `L` logbook · `P` pause · `M` mute · `R` restart day.

## Run it

```bash
node serve.ts        # then open http://localhost:8080
```

No build step, no dependencies, no network requests: plain canvas + ES
modules under `game/`, all sound synthesized with WebAudio (cast whoosh,
plop, bite sting, reel clicks, splashes, dawn birdsong, water bed).
`?seed=N` makes a run reproducible; `?shot=start|fight|catch|shop&seed=1`
opens the showcase scenes used for the screenshots.

## Source layout

One job per file under `game/src/`: `config` · `random` (seeded RNG) ·
`species` (the 8 fish + spot/hour/bait/depth table) · `spots` · `daycycle`
(sky/water palettes) · `fight` (pure tension-duel model) · `shop` ·
`logbook` · `audio` (synth) · `input` · `particles` · `render-sky` ·
`render-water` · `render-fish` · `render-angler` · `hud` · `shots` ·
`game` (state machine) · `main` (bootstrap).

---

Built for [make.fun](https://make.fun) — *Make the best fishing game*.
