# Companion Stages — Fox, Bear & Dragon (Stage 1 + Stage 2 + Stage 3 + M3 walk)

Live Rive demo + integration reference. Design follows the Elephant Mood
Tracker demo (violet stage, black docs panel, Space Grotesk / JetBrains Mono).

## What's new in this version (Milestone 3)

- **M3 tab**: side-view walk for Fox, Dragon and Bear. Pick **M3** next to Stage 3, then Fox / Dragon / Bear under it
- Two walk modes: **Walk left and right** (turns around at each edge and continues) and **Walk in place**
- **Blink** trigger in every walking file, fired from code at random intervals (2–5 s, with an occasional double blink)
- All Stage 1, 2 and 3 files replaced with the latest exports. They now include the **Scroll** item (`flashScroll`, `launchScroll`, `ScrollTapped`, `ScrollLaunch`)
- Stage 3 Fox and Bear use `LaunchCompass` / `LaunchMirror` / `LaunchScroll` (capital L). The demo looks inputs up case-insensitively
- Walking files are the designer's own exports (no changes made in code or binary)

- Rive web note: render the M3 files with `useOffscreenRenderer: false` (the React default is `true`, and it drops the hair and ears of the walking companions)

## Earlier: Milestone 2

- **Items**: bigger Compass and Mirror art on all companions and stages
- **Flash**: `flashCompass` / `flashMirror` Boolean inputs. `true` pulses the item in a loop, `false` stops it
- **Launch gesture**: `launchCompass` / `launchMirror` triggers. The tap listener fires them automatically
- **Tap events**: `CompassTapped` / `MirrorTapped` now fire on release, not on press
- **Launch events**: `CompassLaunched` / `MirrorLaunch` fire at the peak of the gesture. Open your modal here
- **Demo**: flash toggles, launch buttons, event log and a demo modal that opens on the launch event
- Updated `companion-stages-integration.md`
- Earlier: Milestone 1 art, talking update, size control (100 / 80 / 75 / 50 / 25 / 15 %), Stage selector

## Files

| Stage | File | Artboard | State machine |
|---|---|---|---|
| 1 | `src/assets/stage1/ART_Fox.riv` | `ART_Fox` | `Fox Controller` |
| 1 | `src/assets/stage1/ART_Bear.riv` | `ART_Bear` | `Bear Controller` |
| 1 | `src/assets/stage1/ART_Dragon.riv` | `ART_Dragon` | `Dragon Controller` |
| 2 | `src/assets/stage2/ART_Fox_Stage2.riv` | `STAGE2_ART_Fox` | `Fox Controller` |
| 2 | `src/assets/stage2/ART_Bear_Stage2.riv` | `STAGE2_ART_Bear` | `Bear Controller` |
| 2 | `src/assets/stage2/ART_Dragon_Stage2.riv` | `STAGE2_ART_Dragon` | `Dragon Controller` |
| 3 | `src/assets/stage3/ART_Fox_Stage3.riv` | `STAGE3_ART_Fox` | `Fox Controller` |
| 3 | `src/assets/stage3/ART_Bear_Stage3.riv` | `STAGE3_ART_Bear` | `Bear Controller` |
| 3 | `src/assets/stage3/ART_Dragon_Stage3.riv` | `STAGE3_ART_Dragon` | `Dragon Controller` |
| M3 | `src/assets/m3/lila-side-walking.riv` (Fox) | `Lila-Side-Walking` | `Lila-Walking` |
| M3 | `src/assets/m3/dragon-side-walking.riv` | `Dragon-Side-Walking` | `Dragon-Walking` |
| M3 | `src/assets/m3/bear-side-walking.riv` | `Bear-Side-Walking` | `Bear-Walking` |

## Inputs (identical in every stage)

| Input | Type | Notes |
|---|---|---|
| `isTalking` | boolean | true → Talking loop, false → Idle |
| `Celebrate` | trigger | one-shot Celebrating |
| `Blink` | trigger | one-shot Blink on its own layer |
| `flashCompass` / `flashMirror` | boolean | true → item pulses in a loop, false → stops |
| `flashScroll` | boolean | same as the others, for the Scroll |
| `launchCompass` / `launchMirror` / `launchScroll` | trigger | one-shot launch gesture (the tap listener fires it) |

M3 walking files have one input only: `Blink` (trigger). Fire it from a random timer.

## Events

| Event | Fired when |
|---|---|
| `CompassTapped` / `MirrorTapped` | pointer released on the item's tap area |
| `CompassLaunched` / `MirrorLaunch` / `ScrollLaunch` | peak of the launch gesture, open your modal here |
| `ScrollTapped` | pointer released on the Scroll tap area |

Events are scoped per character controller. Listen on the instance that is on screen.

## Size

The artwork is exported at 100%. For smaller display, scale the canvas/view around its centre
(`transform: scale(size / 100)` on web, `transform: [{ scale }]` in React Native). Steps: 100, 80, 75, 50, 25, 15.

## Run it

```bash
npm install
npm run dev
```

## Build / deploy

```bash
npm run build
```

Works on Vercel as a Vite project (build command `npm run build`, output `dist`).
