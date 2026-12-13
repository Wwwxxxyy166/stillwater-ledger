# Stillwater Ledger

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Wwwxxxyy166/stillwater-ledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Wwwxxxyy166/stillwater-ledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One lake. One day. Every fish written down.

Stillwater Ledger is a complete one-day fishing game for keyboard and mouse.
You start at dawn on an old wooden dock with a bamboo pole and 25 coins, and
you fish until last light. Every catch goes in the ledger — species, weight,
what it was worth — and when the light goes, the day is graded on what it
earned.

## How to play

- **Hold SPACE (or mouse)** to charge a cast; **release** to throw. The power
  meter is marked in zones: shallows for small quick fish, the reed edge for
  mixed water, the deep channel for big wary ones. Where the bobber lands
  decides who can find it.
- **Read the bite.** Nibbles dip the bobber a little with a small ripple and a
  "…" — striking then spooks the fish. The real bite is a sharp plunge, a
  splash and a "!": strike at once, or it is gone.
- **Fight the fish.** Hold to reel and keep the tension needle in the green.
  Let it run red and the line strains and snaps; let it go slack and the fish
  shakes the hook. Fish surge and run — ease off, then wind them in tired.
- **Change spots with 1 / 2 / 3**: the Old Dock, the Reed Edge and the Deep
  Channel each hold different fish, and the hour matters too — dawn and dusk
  feed best, and the rare ones wake at last light.
- **Press L for the ledger & shop**: the counted catch log, sell the creel,
  and spend coins on a better rod (cast further, finer tension control),
  stronger line, better bait and lures (more bites, rarer fish), and a bigger
  creel. End the day from the ledger, or fish until dark.
- **P** pause · **M** mute · **H** help · **R** restart the day.
  Add `?seed=7` to replay the same day; `?shot=cover|fight|ledger|dusk`
  stages the screenshot states.

## What's in the lake

Ten original species, each drawn with its own shape, colours and pattern —
Sunbleak, Glass Minnow, Reed Perch, Mud Carp, Amber Jack, Willow Pike, Ember
Trout, Old Bell Catfish, Mirror Carp, and the Moon Koi that only rises at
night. Weight, length and coin value are rolled per fish, trophy fish pay a
bonus, and new species are marked in the log with a ✦.

The scene is painted live on canvas: a sky that travels dawn → noon → dusk →
night, sun glitter on animated water, hills, pines, reed beds, lily pads, a
lantern that wakes at dusk, and a rod that bends under load with a line that
sags when slack and trembles when it is about to snap. All sound is
synthesised with WebAudio — cast whoosh, plip, bite splash, reel clicks, line
creak, catch chime, gentle water — no audio files, no network requests, no
external assets. The game runs fully offline from static files.

## Running it

Serve the folder with any static HTTP server and open `game/index.html`, or:

```sh
node serve.ts   # then open http://localhost:8080
```

`main.ts` is the make.fun hand-in program: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored library in `vendor/`.

## Source layout

- `game/src/config.js` — canvas, day clock, spots, zones, gear tracks
- `game/src/rng.js` — seeded randomness (`?seed=`) and small math helpers
- `game/src/species.js` — the ten fish: habitats, value, fight, and drawing
- `game/src/state.js` — the day in one object: clock, coins, creel, ledger
- `game/src/fishing.js` — cast, nibble-vs-bite reading, and the tension fight
- `game/src/scene.js` — sky, hills, water, dock, angler, rod and line
- `game/src/ledger.js` — HUD, meters, ledger & shop, title, help, summary
- `game/src/audio.js` — synthesised WebAudio sound effects and ambience
- `game/src/main.js` — boot, input, game loop, screenshot staging
