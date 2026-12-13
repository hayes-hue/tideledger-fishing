# tideledger-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hayes-hue/tideledger-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hayes-hue/tideledger-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tideledger** — a day of fishing, kept in a ledger. Cast into three
spots as the light turns from dawn to night, read the bobber through
its lying nibbles, hook on the plunge, then fight a fish that surges
against your line: hold to reel, ease off or it snaps. Fill the creel,
sell at the tackle shop, upgrade rod, line, lure and creel, and
complete the logbook — thirteen species, from the Silver Dace to the
Golden Koi that only rises at dawn. Built for make.fun's "Make the
best fishing game" bounty ($100, 50 places, AI judges compare games
pairwise by screenshots and a source outline).

## The game

- **Spots and times that matter:** Reed Shallows, Deep Channel and Old
  Millpond each hold different fish, and the clock turns through dawn,
  morning, midday, afternoon, dusk and night — ember perch at first
  light, channel catfish after dark, the lantern eel only at night.
  Cast distance picks the water too: shallows, drop-off or deep.
- **A catch you have to read:** the power meter sets the cast, nibbles
  fake you out before the real plunge, and the reel fight is a tension
  negotiation — fish telegraph their surge, stamina drains in the
  sweet zone, slack line lets them recover, a maxed line snaps.
- **Gear that changes the cast:** four upgrade tracks (rod reach and
  meter speed, line tension ceiling, lure bite speed and rarity,
  creel size) plus four baits, from the free endless worm to the
  Golden Fly that calls legends.
- **The ledger:** every catch is counted in the HUD, written into the
  day's ledger with its weight and worth, and entered in the logbook
  with species silhouettes, hints and personal records. Keep fish in
  the creel to sell, or release them for goodwill coins. When the
  light goes at 21:00 the day closes with a summary, and the next
  dawn turns the page.
- Everything is painted in code — sky, sun and moon, pine shores, the
  mill wheel, the angler, and all thirteen fish from their species
  recipes. Sounds are tiny WebAudio synths. No images, no libraries,
  no network requests.

## Controls

- **Cast:** hold `Space` or mouse to charge, release to throw
- **Hook:** press `Space` / click when the bobber plunges (❗)
- **Reel:** hold to gain line; let go during a surge
- **Spots:** `1`–`3` · **Logbook:** `L` · **Shop:** `B` · **Sound:** `M`
- **Catch card:** `K` keep · `R` release

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Plain static files (`game/index.html` + `game/styles.css` + ES modules
under `game/src/`), playable offline in any desktop browser. No build
step, no dependencies. Add `?seed=7` to replay the same day.

## Screenshots

Deterministic scenes via `?shot=` (with `&seed=1`), each a real game
state:

| File | Scene |
| --- | --- |
| `screenshots/1-reel.jpg` | Dusk in the Deep Channel: a Crown Salmon surges against the tension line |
| `screenshots/2-cast.jpg` | Dawn in the Reed Shallows: charging the cast, drop-off marker on the water |
| `screenshots/3-catch.jpg` | The Golden Koi, new species for the logbook, keep or release |
| `screenshots/4-shop.jpg` | Tackle shop: creel to sell, gear tracks, bait shelf |

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` via the
vendored make.fun library (`vendor/makefun-game.ts`, unchanged):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=an8nvd7p&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
