# Emberfin — Golden Hour Fishing

![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/joylouise/emberfin-fishing/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/joylouise/emberfin-fishing/reward.svg)

A complete fishing game for the [make.fun "Make the best fishing game" bounty](https://make.fun/c/best-fishing-game-20261213-1200).
You have one three-minute golden hour on a mountain lake. Cast, wait for the
bite, hook it, and fight the fish in on a tension meter — then sell the catch,
fill the Fishdex, and finish quests before the sun sets.

Everything is drawn in code on a canvas: gradient sunset sky, low sun with a
shimmering reflection column, layered mountains, pine silhouettes, animated
water, a wooden dock with a lantern, reeds, lily pads, birds and fireflies.
All sound is synthesized with WebAudio (lake ambience, splashes, reel clicks,
catch jingles). No assets, no network, no build step.

## How to play

1. **Aim** with the mouse — the dotted arc previews the cast.
2. **Hold Space (or mouse)** to charge cast power, **release** to cast.
   Land the bobber in the green band to reach your chosen spot.
3. Fish shadows circle the bait; nibbles dip the bobber. When the **!**
   flashes, **press Space / click** to hook.
4. **Reel fight:** hold to reel (tension up), release to ease off (tension
   down). Keep the needle in the **green zone** to drain the fish's stamina
   and close the distance. Pin it in the red and the line **snaps**; let it
   fall slack and the fish **shakes free**. Bigger, rarer fish surge harder.
5. The catch card shows species, weight, length, rarity stars and coin value.
   Coins, catch count, total weight and your best fish are always on screen.

## Depth

- **12 species** from Ember Minnow to the legendary Old Emberback, across five
  rarity tiers (Common → Legendary), each with its own drawn shape and colors.
- **Fishdex log** (F): every species in color once caught, silhouette until
  then, with best weight and count — plus the day's total worth.
- **3 fishing spots:** Dock Shallows, Reed Beds, Deep Water — different species
  pools and rarity odds (keys 1/2/3 or click the tabs).
- **3 baits** (Q): Worm (endless), Silver Lure and Glow Bait (limited stock,
  much better rare odds, faster bites; quests restock them).
- **6 sequential quests** paying coins and bait.
- **3-minute day timer** with a dusk that deepens as it runs out, and a
  star-rated day-end summary.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Aim the cast |
| Hold / release Space or mouse | Charge and cast; hold/release to reel |
| Space / click on the ! | Hook the fish |
| 1 / 2 / 3 | Dock Shallows / Reed Beds / Deep Water |
| Q | Change bait |
| F | Fishdex |
| P | Pause |
| H | Help |
| M | Mute |
| R | Restart the day |
| Enter | Start / new day |

## Run it

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

Node 22+, standard library only. Deterministic screenshot states:
`?shot=cover|title|catch|dex&seed=7`.

## Structure

- `game/index.html` — canvas shell
- `game/src/mechanics.js` — species/spots/baits/quests data, weighted picking,
  catch rolls, tension-reel fight simulation (pure, unit-tested headlessly)
- `game/src/scene.js` — golden-hour lake painting (sky, water, dock, angler, rod)
- `game/src/fish.js` — per-species fish painters, bobber, ripples, splashes
- `game/src/hud.js` — ledger, quest banner, selectors, meters, overlays
- `game/src/audio.js` — WebAudio synth effects and lake ambience
- `game/src/main.js` — game loop, input, state machine, screenshot states
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny static server for local play
- `screenshots/` — 1280×800 renders of the game (first is the cover)

MIT licensed. Built for make.fun.
