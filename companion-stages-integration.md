# Companion Stages — Fox, Bear & Dragon

Rive integration documentation for **Stage 1**, **Stage 2** and **Stage 3**. Written for developers and for Claude Code when wiring the companions into a web or React Native app.

**Current version: Milestone 2** (bigger items, flash, launch gesture, tap events). Milestone 1 (scroll item, Idle/Talk improvements, size steps) and the talking update (more mouth movement on `isTalking`) are included.

---

## 1. Overview

Each companion ships as its **own `.riv` file per stage**. The State Machine schema is identical in every stage:

- Same inputs: `isTalking`, `Celebrate`, `Blink`, `flashCompass`, `flashMirror`, `launchCompass`, `launchMirror`
- Same events: `CompassTapped`, `MirrorTapped`, `CompassLaunched`, `MirrorLaunch`
- Same animations: Idle, Talking, Celebrating, Blink, plus the item flash and launch animations
- Same item interaction targets: Compass, Mirror
- Same character size and position in the artboard, so swapping stages never shifts the layout

Switching stage in your app means changing only the **file** and the **artboard name**. All input and event code stays the same.

**Milestone 2 update:** all nine `.riv` files were replaced. File names, artboard names and state machine names are unchanged. Existing inputs (`isTalking`, `Celebrate`, `Blink`) are unchanged. New in this version: larger item art, `flashCompass` / `flashMirror`, `launchCompass` / `launchMirror`, the `CompassLaunched` / `MirrorLaunch` events, and tap events that now fire **on release**.

---

## 2. Files

| Stage | File | Artboard | State machine |
|---|---|---|---|
| 1 | `ART_Fox.riv` | `ART_Fox` | `Fox Controller` |
| 1 | `ART_Bear.riv` | `ART_Bear` | `Bear Controller` |
| 1 | `ART_Dragon.riv` | `ART_Dragon` | `Dragon Controller` |
| 2 | `ART_Fox_Stage2.riv` | `STAGE2_ART_Fox` | `Fox Controller` |
| 2 | `ART_Bear_Stage2.riv` | `STAGE2_ART_Bear` | `Bear Controller` |
| 2 | `ART_Dragon_Stage2.riv` | `STAGE2_ART_Dragon` | `Dragon Controller` |
| 3 | `ART_Fox_Stage3.riv` | `STAGE3_ART_Fox` | `Fox Controller` |
| 3 | `ART_Bear_Stage3.riv` | `STAGE3_ART_Bear` | `Bear Controller` |
| 3 | `ART_Dragon_Stage3.riv` | `STAGE3_ART_Dragon` | `Dragon Controller` |

In the demo project the files live in `src/assets/stage1/`, `src/assets/stage2/` and `src/assets/stage3/`.

---

## 3. Inputs

| Input | Type | Behaviour |
|---|---|---|
| `isTalking` | Boolean | `true` plays the Talking loop, `false` returns to Idle |
| `Celebrate` | Trigger | Plays the one-shot Celebrating clip, then returns to Idle |
| `Blink` | Trigger | Plays the one-shot Blink on its own layer. Works in both Idle and Talking |
| `flashCompass` | Boolean | `true` makes the Compass pulse in a loop to draw attention. `false` stops it (the current pulse finishes, then the item returns to rest) |
| `flashMirror` | Boolean | Same as `flashCompass`, for the Mirror |
| `launchCompass` | Trigger | Plays the one-shot launch gesture for the Compass |
| `launchMirror` | Trigger | Plays the one-shot launch gesture for the Mirror |

Notes:

- `flashCompass` and `flashMirror` are independent of each other and of Idle / Talking. Both can be `true` at the same time.
- The flash is a loop. It keeps pulsing until your app sets the Boolean to `false`. Nothing else resets it.
- You normally do **not** need to fire `launchCompass` / `launchMirror` yourself. The tap listener fires them (see section 5). They are exposed so you can also trigger the gesture from code, for example from a button.

## 4. Events

| Event | Fired when |
|---|---|
| `CompassTapped` | The pointer is **released** on the Compass tap area |
| `MirrorTapped` | The pointer is **released** on the Mirror tap area |
| `CompassLaunched` | At the peak of the Compass launch gesture. Open your modal here |
| `MirrorLaunch` | At the peak of the Mirror launch gesture. Open your modal here |

Notes:

- **Tap events fire on release, not on press.** If the finger slides off the item before release, nothing fires.
- Each item has an invisible tap area (`Compass-Target`, `Mirror-Target`) built into the Rive file. It is larger than the artwork so the item is easy to hit at small sizes. You do not need to add your own hit area in the app.
- Events are **scoped to each character's controller**. Fox's `CompassTapped` is a different event from Bear's or Dragon's, even though the name is the same. Always listen on the Rive instance of the companion currently on screen.
- Handling an event that never fires is harmless, so the same listener code can be used everywhere.

---

## 5. Item interaction flow

This is what happens inside the Rive file, with no app code needed:

1. Your app sets `flashCompass = true` (or `flashMirror`). The item pulses to catch the user's eye.
2. The user taps the item. On release the tap listener does three things at once:
   - reports `CompassTapped` (or `MirrorTapped`)
   - sets `flashCompass = false` (or `flashMirror`), so the pulse stops
   - fires `launchCompass` (or `launchMirror`)
3. The character plays the launch gesture. The item flashes brightly once.
4. At the peak of the gesture the file reports `CompassLaunched` (or `MirrorLaunch`). **Open your modal on this event.**
5. The character returns to Idle. No glow is left behind.

To show the flash again later (for example after the modal is closed), set `flashCompass = true` again from your app.

If you prefer to keep the flash logic in your app, you can still listen for `CompassTapped` / `MirrorTapped` and set the Booleans yourself. The file already sets them to `false` on tap, so there is nothing extra to do.

---

## 5b. Size (display scale)

The artwork is exported at **100%** and sits in the same position in every stage. To show the companion smaller (for example as a scroll item, or "further away"), scale the canvas / view around its centre. Do not change the artboard.

Supported steps in the demo: **100%, 80%, 75%, 50%, 25%, 15%**. The demo resets to 100% when the stage changes.

Web:

```js
const SIZES = [100, 80, 75, 50, 25, 15]
wrapper.style.transformOrigin = 'center'
wrapper.style.transform = `scale(${size / 100})`
```

React Native:

```jsx
<View style={{ transform: [{ scale: size / 100 }] }}>
  <Companion stage={3} name="fox" />
</View>
```

Pointer events (`CompassTapped` / `MirrorTapped`) keep working while the canvas is scaled.

---

## 6. Web (React)

```bash
npm install @rive-app/react-webgl2
```

```jsx
import { useEffect } from 'react'
import {
  useRive,
  useStateMachineInput,
  Layout,
  Fit,
  Alignment,
  EventType,
} from '@rive-app/react-webgl2'
import foxStage2 from './assets/stage2/ART_Fox_Stage2.riv'
// Stage 3: import foxStage3 from './assets/stage3/ART_Fox_Stage3.riv'  (artboard 'STAGE3_ART_Fox')

const SM = 'Fox Controller'

export function Fox({ flashCompass = false, flashMirror = false, onOpenItem }) {
  const { rive, RiveComponent } = useRive({
    src: foxStage2,
    artboard: 'STAGE2_ART_Fox',
    stateMachines: SM,
    autoplay: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
  })

  const isTalking = useStateMachineInput(rive, SM, 'isTalking')
  const celebrate = useStateMachineInput(rive, SM, 'Celebrate')
  const blink = useStateMachineInput(rive, SM, 'Blink')
  const flashCompassInput = useStateMachineInput(rive, SM, 'flashCompass')
  const flashMirrorInput = useStateMachineInput(rive, SM, 'flashMirror')

  // Turn the item flash on / off from app state
  useEffect(() => {
    if (flashCompassInput) flashCompassInput.value = flashCompass
  }, [flashCompassInput, flashCompass])

  useEffect(() => {
    if (flashMirrorInput) flashMirrorInput.value = flashMirror
  }, [flashMirrorInput, flashMirror])

  useEffect(() => {
    if (!rive) return
    const onEvent = (e) => {
      const name = e.data.name
      if (name === 'CompassTapped') { /* optional: analytics */ }
      if (name === 'MirrorTapped') { /* optional: analytics */ }
      if (name === 'CompassLaunched') onOpenItem?.('compass') // open the compass modal
      if (name === 'MirrorLaunch') onOpenItem?.('mirror')   // open the mirror modal
    }
    rive.on(EventType.RiveEvent, onEvent)
    return () => rive.off(EventType.RiveEvent, onEvent)
  }, [rive, onOpenItem])

  // isTalking.value = true;  celebrate.fire();  blink.fire()
  return <RiveComponent style={{ width: '100%', height: 400 }} />
}
```

Vite needs `assetsInclude: ['**/*.riv']` in `vite.config.js`.

### Plain JavaScript

```js
import { Rive, Fit, Alignment, Layout, EventType } from '@rive-app/canvas'

// Stage 2 Fox. For Stage 3 use '/ART_Fox_Stage3.riv' + artboard 'STAGE3_ART_Fox'.
const r = new Rive({
  src: '/ART_Fox_Stage2.riv',
  canvas: document.getElementById('fox-canvas'),
  artboard: 'STAGE2_ART_Fox',
  stateMachines: 'Fox Controller',
  autoplay: true,
  layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
  onLoad: () => {
    const inputs = r.stateMachineInputs('Fox Controller')
    const get = (n) => inputs.find((i) => i.name === n)
    const isTalking = get('isTalking')
    const celebrate = get('Celebrate')
    const blink = get('Blink')
    const flashCompass = get('flashCompass')
    const flashMirror = get('flashMirror')

    isTalking.value = true
    celebrate.fire()
    blink.fire()

    flashCompass.value = true   // start pulsing the compass
    flashMirror.value = true    // start pulsing the mirror

    r.on(EventType.RiveEvent, (e) => {
      if (e.data.name === 'CompassLaunched') { /* open compass modal */ }
      if (e.data.name === 'MirrorLaunch') { /* open mirror modal */ }
    })
  },
})
```

---

## 7. React Native

```bash
npm install rive-react-native
```

Add the `.riv` files to the native projects (iOS: Xcode project resources; Android: `android/app/src/main/res/raw/`, lowercase names). With Expo, use a development build, since Expo Go does not include native Rive.

```jsx
import { useRef, useEffect } from 'react'
import Rive from 'rive-react-native'

const COMPANIONS = {
  1: {
    fox:    { resourceName: 'art_fox',    artboard: 'ART_Fox',    stateMachine: 'Fox Controller' },
    bear:   { resourceName: 'art_bear',   artboard: 'ART_Bear',   stateMachine: 'Bear Controller' },
    dragon: { resourceName: 'art_dragon', artboard: 'ART_Dragon', stateMachine: 'Dragon Controller' },
  },
  2: {
    fox:    { resourceName: 'art_fox_stage2',    artboard: 'STAGE2_ART_Fox',    stateMachine: 'Fox Controller' },
    bear:   { resourceName: 'art_bear_stage2',   artboard: 'STAGE2_ART_Bear',   stateMachine: 'Bear Controller' },
    dragon: { resourceName: 'art_dragon_stage2', artboard: 'STAGE2_ART_Dragon', stateMachine: 'Dragon Controller' },
  },
  3: {
    fox:    { resourceName: 'art_fox_stage3',    artboard: 'STAGE3_ART_Fox',    stateMachine: 'Fox Controller' },
    bear:   { resourceName: 'art_bear_stage3',   artboard: 'STAGE3_ART_Bear',   stateMachine: 'Bear Controller' },
    dragon: { resourceName: 'art_dragon_stage3', artboard: 'STAGE3_ART_Dragon', stateMachine: 'Dragon Controller' },
  },
}

export function Companion({ stage, name, flashCompass, flashMirror, onOpenItem }) {
  const c = COMPANIONS[stage][name]
  const ref = useRef(null)

  const setTalking = (on) => ref.current?.setInputState(c.stateMachine, 'isTalking', on)
  const celebrate = () => ref.current?.fireState(c.stateMachine, 'Celebrate')
  const blink = () => ref.current?.fireState(c.stateMachine, 'Blink')

  // Turn the item flash on / off from app state
  useEffect(() => {
    ref.current?.setInputState(c.stateMachine, 'flashCompass', !!flashCompass)
  }, [flashCompass])
  useEffect(() => {
    ref.current?.setInputState(c.stateMachine, 'flashMirror', !!flashMirror)
  }, [flashMirror])

  const onRiveEvent = (event) => {
    if (event.name === 'CompassLaunched') onOpenItem?.('compass') // open the compass modal
    if (event.name === 'MirrorLaunch') onOpenItem?.('mirror')   // open the mirror modal
  }

  return (
    <Rive
      ref={ref}
      resourceName={c.resourceName}
      artboardName={c.artboard}
      stateMachineName={c.stateMachine}
      autoplay
      onRiveEventReceived={onRiveEvent}
      style={{ width: '100%', height: 320 }}
    />
  )
}
```

---

## 8. Notes for Claude Code

When asked to integrate a companion, Claude Code should:

1. Pick the file, artboard and state machine for the requested **stage + companion** from the table in section 2. Never guess artboard names.
2. Use the same input names for every stage and companion: `isTalking`, `Celebrate`, `Blink`, `flashCompass`, `flashMirror` (and `launchCompass` / `launchMirror` if triggering a launch from code).
3. Keep the layout the same across stages (`Fit.Contain`, `Alignment.Center`), because the artwork is already positioned to match.
4. Remount the Rive instance when the stage or companion changes (for example `key={`${stage}-${name}`}`).
5. Listen for events on the active companion's instance only.
6. Open item modals on `CompassLaunched` / `MirrorLaunch`, **not** on `CompassTapped` / `MirrorTapped`. The launch event fires at the peak of the gesture, so the modal appears in sync with the animation.
7. Do not add a separate hit area in the app. The tap areas are already in the Rive file.

---

## 9. Integration checklist

- [ ] Load the correct `.riv` for the stage and companion
- [ ] Set the artboard and state machine names from the table
- [ ] Bind `isTalking` to the speaking state
- [ ] Fire `Celebrate` on success moments
- [ ] Fire `Blink` on a timer (every 3 to 6 seconds works well)
- [ ] Set `flashCompass` / `flashMirror` to `true` when the item should draw attention
- [ ] Open the item modal on `CompassLaunched` / `MirrorLaunch`
- [ ] Optionally handle `CompassTapped` / `MirrorTapped` (they fire on release)
- [ ] Set the flash Booleans to `true` again if the item should flash again after the modal closes
- [ ] Keep the canvas size identical across stages
- [ ] Apply size steps (100 / 80 / 75 / 50 / 25 / 15 %) by scaling the canvas, not the artboard; reset to 100% on stage change
- [ ] Test the files in your app on Rive iOS runtime 6.29.0

---

## 10. Out of scope

The side-view walk cycle (one direction only, the app mirrors it) is not part of these files yet; it is Milestone 3 and starts once the layered side-view files are used. Further new animations are out of scope here.


---

## Milestone 3: side-view walk

Files (`src/assets/m3/`): `lila-side-walking.riv` (Fox), `dragon-side-walking.riv`, `bear-side-walking.riv`.

| Companion | Artboard | State machine | Input |
|---|---|---|---|
| Fox | `Lila-Side-Walking` | `Lila-Walking` | `Blink` (trigger) |
| Dragon | `Dragon-Side-Walking` | `Dragon-Walking` | `Blink` (trigger) |
| Bear | `Bear-Side-Walking` | `Bear-Walking` | `Blink` (trigger) |

- The walk loops by itself and plays on the spot. Move the canvas across the screen in your app and flip it with `scaleX(-1)` when it walks left (the artwork faces right).
- `Blink` is not on a timer inside the file. Fire it from code every 2–5 s at random:

```js
const schedule = () => setTimeout(() => {
  blink.fire()
  if (Math.random() < 0.16) setTimeout(() => blink.fire(), 220) // quick double blink
  schedule()
}, 2000 + Math.random() * 3000)
schedule()
```

## Scroll item (all stages)

The new exports add a third item next to Compass and Mirror: `flashScroll` (boolean), `launchScroll` (trigger), events `ScrollTapped` and `ScrollLaunch`. The flow is identical to Compass / Mirror. Stage 3 Fox and Bear name the launch inputs with a capital L (`LaunchCompass`, `LaunchMirror`, `LaunchScroll`), so look inputs up case-insensitively.
