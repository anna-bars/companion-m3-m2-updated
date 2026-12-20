import { useState, useEffect, useRef, useCallback } from 'react'
import {
  useRive,
  Layout,
  Fit,
  Alignment,
  EventType,
} from '@rive-app/react-webgl2'
import { useInput } from './riveInputs.js'
import { useRivBuffer } from './protectedRiv.js'
import { WalkStage, WalkPanel, StageTabs, M3_COMPANIONS } from './M3.jsx'

import foxS1 from './assets/stage1/ART_Fox.riv'
import bearS1 from './assets/stage1/ART_Bear.riv'
import dragonS1 from './assets/stage1/ART_Dragon.riv'
import foxS2 from './assets/stage2/ART_Fox_Stage2.riv'
import bearS2 from './assets/stage2/ART_Bear_Stage2.riv'
import dragonS2 from './assets/stage2/ART_Dragon_Stage2.riv'
import foxS3 from './assets/stage3/ART_Fox_Stage3.riv'
import bearS3 from './assets/stage3/ART_Bear_Stage3.riv'
import dragonS3 from './assets/stage3/ART_Dragon_Stage3.riv'

// One .riv per companion per stage. The state machine schema is identical
// across stages (isTalking · Celebrate · Blink · flashCompass / flashMirror / flashScroll ·
// launchCompass / launchMirror / launchScroll · CompassTapped / MirrorTapped / ScrollTapped ·
// CompassLaunched / MirrorLaunch / ScrollLaunch);
// only the file and the artboard name change.
const STAGES = [
  {
    id: 1,
    label: 'Stage 1',
    ready: true,
    characters: [
      { id: 'fox', label: 'Fox', file: 'ART_Fox.riv', src: foxS1, artboard: 'ART_Fox', stateMachine: 'Fox Controller' },
      { id: 'bear', label: 'Bear', file: 'ART_Bear.riv', src: bearS1, artboard: 'ART_Bear', stateMachine: 'Bear Controller' },
      { id: 'dragon', label: 'Dragon', file: 'ART_Dragon.riv', src: dragonS1, artboard: 'ART_Dragon', stateMachine: 'Dragon Controller' },
    ],
  },
  {
    id: 2,
    label: 'Stage 2',
    ready: true,
    characters: [
      { id: 'fox', label: 'Fox', file: 'ART_Fox_Stage2.riv', src: foxS2, artboard: 'STAGE2_ART_Fox', stateMachine: 'Fox Controller' },
      { id: 'bear', label: 'Bear', file: 'ART_Bear_Stage2.riv', src: bearS2, artboard: 'STAGE2_ART_Bear', stateMachine: 'Bear Controller' },
      { id: 'dragon', label: 'Dragon', file: 'ART_Dragon_Stage2.riv', src: dragonS2, artboard: 'STAGE2_ART_Dragon', stateMachine: 'Dragon Controller' },
    ],
  },
  {
    id: 3,
    label: 'Stage 3',
    ready: true,
    characters: [
      { id: 'fox', label: 'Fox', file: 'ART_Fox_Stage3.riv', src: foxS3, artboard: 'STAGE3_ART_Fox', stateMachine: 'Fox Controller' },
      { id: 'bear', label: 'Bear', file: 'ART_Bear_Stage3.riv', src: bearS3, artboard: 'STAGE3_ART_Bear', stateMachine: 'Bear Controller' },
      { id: 'dragon', label: 'Dragon', file: 'ART_Dragon_Stage3.riv', src: dragonS3, artboard: 'STAGE3_ART_Dragon', stateMachine: 'Dragon Controller' },
    ],
  },
]

const MODAL_ITEMS = {
  compass: { title: 'Compass', event: 'CompassLaunched' },
  mirror: { title: 'Mirror', event: 'MirrorLaunch' },
  scroll: { title: 'Scroll', event: 'ScrollLaunch' },
}

// Display scale of the companion on the stage. 100% = full size, 15% = far away.
const SIZES = [100, 80, 75, 50, 25, 15]

export default function App() {
  const [view, setView] = useState(3) // 1 | 2 | 3 | 'm3'
  const [characterId, setCharacterId] = useState('fox')
  const [size, setSize] = useState(100) // resets to 100 on stage change, kept when switching companion
  const [m3Id, setM3Id] = useState('fox')

  // M3 demo controls
  const [randomBlink, setRandomBlink] = useState(true)
  const [walkMode, setWalkMode] = useState('patrol') // 'patrol' | 'spot'
  const [blinkCount, setBlinkCount] = useState(0)
  const blinkRef = useRef(null)
  const onBlink = useCallback(() => setBlinkCount((n) => n + 1), [])
  const m3Controls = { randomBlink, setRandomBlink, walkMode, setWalkMode, blinkRef, blinkCount, onBlink }

  const tabs = [...STAGES.map((s) => ({ id: s.id, label: s.label })), { id: 'm3', label: 'M3' }]
  const selectView = (id) => {
    if (id === view) return
    if (id !== 'm3') setSize(100) // new stage → back to default 100%
    setView(id)
  }

  const isM3 = view === 'm3'
  const stage = STAGES.find((s) => s.id === view) ?? STAGES[STAGES.length - 1]
  const character = stage.characters.find((c) => c.id === characterId)
  const m3Companion = M3_COMPANIONS.find((c) => c.id === m3Id)

  return (
    <>
      <div className="layout">
        {isM3 ? (
          <>
            <WalkStage
              tabs={tabs}
              view={view}
              onSelectView={selectView}
              companion={m3Companion}
              onSelectCompanion={setM3Id}
              controls={m3Controls}
            />
            <WalkPanel companion={m3Companion} controls={m3Controls} />
          </>
        ) : (
          /* key= forces a clean remount (new Rive instance) per stage + character */
          <CharacterStage
            key={`${stage.id}-${character.id}`}
            stage={stage}
            character={character}
            tabs={tabs}
            view={view}
            size={size}
            onSelectSize={setSize}
            onSelectView={selectView}
            onSelectCharacter={setCharacterId}
          />
        )}
      </div>

      <div className="docs">
        <div className="docs-shell">
          <DocsNav />
          <div className="docs-body">
            <DocsBody />
          </div>
        </div>
      </div>
    </>
  )
}

function CharacterStage({ stage, character, tabs, view, size, onSelectSize, onSelectView, onSelectCharacter }) {
  const [artboardMissing, setArtboardMissing] = useState(false)
  const [isTalkingOn, setIsTalkingOn] = useState(false)
  const [flashCompassOn, setFlashCompassOn] = useState(false)
  const [flashMirrorOn, setFlashMirrorOn] = useState(false)
  const [flashScrollOn, setFlashScrollOn] = useState(false)
  const [modal, setModal] = useState(null) // 'compass' | 'mirror' | 'scroll' | null
  const [eventLog, setEventLog] = useState([])

  const { buffer, error: loadError } = useRivBuffer(character.src)
  useEffect(() => { if (loadError) setArtboardMissing(true) }, [loadError])
  const { rive, RiveComponent } = useRive(
    buffer && {
      buffer,
      artboard: character.artboard,
      stateMachines: character.stateMachine,
      autoplay: true,
      layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
      onLoadError: () => setArtboardMissing(true),
    },
  )

  // Case-insensitive lookup: the Stage 3 Fox / Bear files use `LaunchCompass` etc. (capital L).
  const sm = character.stateMachine
  const isTalkingInput = useInput(rive, sm, 'isTalking')
  const celebrateInput = useInput(rive, sm, 'Celebrate')
  const blinkInput = useInput(rive, sm, 'Blink')
  const flashCompassInput = useInput(rive, sm, 'flashCompass')
  const flashMirrorInput = useInput(rive, sm, 'flashMirror')
  const flashScrollInput = useInput(rive, sm, 'flashScroll')
  const launchCompassInput = useInput(rive, sm, 'launchCompass')
  const launchMirrorInput = useInput(rive, sm, 'launchMirror')
  const launchScrollInput = useInput(rive, sm, 'launchScroll')

  // Confirm the requested artboard / state machine really exist in this file.
  useEffect(() => {
    if (!rive) return
    const hasArtboard = rive.artboardNames?.includes(character.artboard) ?? true
    const hasStateMachine = rive.stateMachineNames?.includes(character.stateMachine) ?? true
    if (!hasArtboard || !hasStateMachine) setArtboardMissing(true)
  }, [rive, character])

  useEffect(() => {
    if (!rive) return
    const resize = () => rive.resizeDrawingSurfaceToCanvas()
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [rive])

  // CompassTapped / MirrorTapped (on release) and CompassLaunched / MirrorLaunch (gesture peak)
  // — scoped to this character's controller.
  useEffect(() => {
    if (!rive) return
    const onRiveEvent = (riveEvent) => {
      const name = riveEvent?.data?.name ?? 'event'
      setEventLog((log) => [{ name, at: Date.now() }, ...log].slice(0, 6))
      // The tap listener inside the file turns the flash off itself; mirror that in the UI.
      if (name === 'CompassTapped') setFlashCompassOn(false)
      if (name === 'MirrorTapped') setFlashMirrorOn(false)
      if (name === 'ScrollTapped') setFlashScrollOn(false)
      // Open the modal on the launch event (not on tap). Accepts CompassLaunch or CompassLaunched.
      if (name.startsWith('CompassLaunch')) setModal('compass')
      if (name.startsWith('MirrorLaunch')) setModal('mirror')
      if (name.startsWith('ScrollLaunch')) setModal('scroll')
    }
    rive.on(EventType.RiveEvent, onRiveEvent)
    return () => rive.off(EventType.RiveEvent, onRiveEvent)
  }, [rive])

  const toggleFlash = (input, on, setOn) => {
    if (!input) return
    input.value = !on
    setOn(!on)
  }

  const toggleTalking = () => {
    if (!isTalkingInput) return
    const next = !isTalkingOn
    isTalkingInput.value = next
    setIsTalkingOn(next)
  }

  return (
    <>
      <div className="stage">
        <div className="stage-grid" />

        <StageTabs tabs={tabs} view={view} onSelectView={onSelectView} />

        <div className="canvas-wrap" style={{ '--companion-scale': size / 100 }}>
          {artboardMissing ? (
            <div className="missing-artboard">
              <div className="missing-artboard-title">Artboard mismatch</div>
              <p>
                <code>{character.artboard}</code> / <code>{character.stateMachine}</code> wasn't
                found in <code>{character.file}</code>. Re-export that file and drop it into{' '}
                <code>src/assets/stage{stage.id}/</code> — no code changes needed.
              </p>
            </div>
          ) : (
            <RiveComponent />
          )}
        </div>

        <div className="size-bar" role="group" aria-label="Companion size">
          <span className="size-bar-label">Size</span>
          {SIZES.map((v) => (
            <button
              key={v}
              className={`size-opt${v === size ? ' on' : ''}`}
              aria-pressed={v === size}
              onClick={() => onSelectSize(v)}
            >
              {v}%
            </button>
          ))}
        </div>

        <div className="stage-hex">#5D18FF</div>
      </div>

      <div className="panel">
        <div className="top-tag">
          <span className="pulse" />
          Live State Machine
          <span className="update-pill">Companion · {stage.label}</span>
        </div>
        <h1>Companion Stages</h1>
        <p className="sub">
          Pick a stage and a companion, then drive its controller live — <code>isTalking</code>,{' '}
          <code>Celebrate</code> and <code>Blink</code> are the same inputs in every stage.
        </p>

        <div className="group-label">Companion</div>
        <div className="chip-row" style={{ marginBottom: 24 }}>
          {stage.characters.map((c) => (
            <button
              key={c.id}
              className={`chip-btn${c.id === character.id ? ' on' : ''}`}
              onClick={() => onSelectCharacter(c.id)}
            >
              <span className="chip-dot" />
              {c.label}
            </button>
          ))}
        </div>

        <div className="group-label">
          State <span className="live-tag">isTalking · boolean</span>
        </div>
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="row toggle-row">
            <div className="label">isTalking</div>
            <button
              className={`toggle-switch${isTalkingOn ? ' on' : ''}`}
              onClick={toggleTalking}
              disabled={!isTalkingInput}
              aria-pressed={isTalkingOn}
              aria-label="isTalking"
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </div>

        <div className="group-label">Actions</div>
        <div className="chip-row" style={{ marginBottom: 24 }}>
          <button className="chip-btn" onClick={() => celebrateInput?.fire()} disabled={!celebrateInput}>
            <span className="chip-dot" />
            Celebrate
          </button>
          <button className="chip-btn" onClick={() => blinkInput?.fire()} disabled={!blinkInput}>
            <span className="chip-dot" />
            Blink
          </button>
        </div>

        <div className="group-label">
          Item flash <span className="live-tag">flashCompass · flashMirror · flashScroll · boolean</span>
        </div>
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="row toggle-row" style={{ marginBottom: 14 }}>
            <div className="label">flashCompass</div>
            <button
              className={`toggle-switch${flashCompassOn ? ' on' : ''}`}
              onClick={() => toggleFlash(flashCompassInput, flashCompassOn, setFlashCompassOn)}
              disabled={!flashCompassInput}
              aria-pressed={flashCompassOn}
              aria-label="flashCompass"
            >
              <span className="toggle-knob" />
            </button>
          </div>
          <div className="row toggle-row" style={{ marginBottom: 14 }}>
            <div className="label">flashMirror</div>
            <button
              className={`toggle-switch${flashMirrorOn ? ' on' : ''}`}
              onClick={() => toggleFlash(flashMirrorInput, flashMirrorOn, setFlashMirrorOn)}
              disabled={!flashMirrorInput}
              aria-pressed={flashMirrorOn}
              aria-label="flashMirror"
            >
              <span className="toggle-knob" />
            </button>
          </div>
          <div className="row toggle-row">
            <div className="label">flashScroll</div>
            <button
              className={`toggle-switch${flashScrollOn ? ' on' : ''}`}
              onClick={() => toggleFlash(flashScrollInput, flashScrollOn, setFlashScrollOn)}
              disabled={!flashScrollInput}
              aria-pressed={flashScrollOn}
              aria-label="flashScroll"
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </div>

        <div className="group-label">
          Launch gesture <span className="live-tag">launchCompass · launchMirror · launchScroll · trigger</span>
        </div>
        <div className="chip-row" style={{ marginBottom: 24 }}>
          <button
            className="chip-btn"
            onClick={() => {
              setFlashCompassOn(false)
              if (flashCompassInput) flashCompassInput.value = false
              launchCompassInput?.fire()
            }}
            disabled={!launchCompassInput}
            title={launchCompassInput ? undefined : 'launchCompass input not found in this file'}
          >
            <span className="chip-dot" />
            Launch compass
          </button>
          <button
            className="chip-btn"
            onClick={() => {
              setFlashMirrorOn(false)
              if (flashMirrorInput) flashMirrorInput.value = false
              launchMirrorInput?.fire()
            }}
            disabled={!launchMirrorInput}
            title={launchMirrorInput ? undefined : 'launchMirror input not found in this file'}
          >
            <span className="chip-dot" />
            Launch mirror
          </button>
          <button
            className="chip-btn"
            onClick={() => {
              setFlashScrollOn(false)
              if (flashScrollInput) flashScrollInput.value = false
              launchScrollInput?.fire()
            }}
            disabled={!launchScrollInput}
            title={launchScrollInput ? undefined : 'launchScroll input not found in this file'}
          >
            <span className="chip-dot" />
            Launch scroll
          </button>
        </div>

        <div className="group-label">Accessory events</div>
        <div className="card" style={{ padding: 16, marginBottom: 24 }}>
          {eventLog.length === 0 ? (
            <div className="live-feed">
              <span className="live-feed-dot" />
              <span className="live-feed-label">Listening</span>
              <span className="live-feed-value">tap (release on) Compass / Mirror / Scroll on the stage…</span>
            </div>
          ) : (
            eventLog.map((e, i) => (
              <div className="live-feed" key={`${e.at}-${i}`} style={{ marginBottom: 8 }}>
                <span className="live-feed-dot" />
                <span className="live-feed-label">{e.name}</span>
                <span className="live-feed-value">
                  {character.label} · {stage.label} · {new Date(e.at).toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="state-readout">
          <span className="live-dot" />
          file: <b>{character.file}</b> · artboard: <b>{character.artboard}</b> · state machine:{' '}
          <b>{character.stateMachine}</b>
        </div>

        {modal && (
          <div className="demo-modal-backdrop" onClick={() => setModal(null)}>
            <div className="demo-modal" onClick={(e) => e.stopPropagation()}>
              <div className="demo-modal-title">{MODAL_ITEMS[modal].title} modal</div>
              <p>
                Opened on the <code>{MODAL_ITEMS[modal].event}</code> event,
                at the peak of the launch gesture. Your app's real modal goes here.
              </p>
              <button className="chip-btn on" onClick={() => setModal(null)}>
                Close
              </button>
            </div>
          </div>
        )}

        <a className="scroll-cue" href="#overview">
          <span>Integration docs</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </>
  )
}

function DocsNav() {
  const items = [
    ['overview', 'Overview'],
    ['files', 'Files'],
    ['inputs', 'Inputs'],
    ['flow', 'Item flow'],
    ['size', 'Size'],
    ['m3', 'M3 · Side-view walk'],
    ['events', 'Events'],
    ['js', 'JavaScript'],
    ['rn', 'React Native'],
    ['checklist', 'Checklist'],
  ]
  return (
    <nav className="docs-nav">
      <div className="docs-nav-label">Contents</div>
      {items.map(([id, label]) => (
        <a key={id} href={`#${id}`}>{label}</a>
      ))}
    </nav>
  )
}

function DocsBody() {
  return (
    <>
      <DocSection id="overview" eyebrow="Overview" title="Three companions, one schema, every stage">
        <p>
          Fox, Bear and Dragon each ship as their own <code>.riv</code> per stage. Stages 2 and 3 reuse
          the approved Stage 1 state machine exactly: same inputs, same animations (Idle, Talking,
          Celebrating, Blink) and same item interaction targets (Compass, Mirror). Only the
          artwork and the artboard name change, so switching stage in the app means swapping the{' '}
          <code>src</code> and <code>artboard</code> and keeping all input code as is.
        </p>
        <div className="update-grid">
          <div className="update-card system-a">
            <div className="update-card-title">Stage 1</div>
            <ul>
              <li>Artboards <code>ART_Fox</code>, <code>ART_Bear</code>, <code>ART_Dragon</code></li>
              <li>Files in <code>src/assets/stage1/</code></li>
            </ul>
          </div>
          <div className="update-card">
            <div className="update-card-title">Stage 2</div>
            <ul>
              <li>Artboards <code>STAGE2_ART_Fox</code>, <code>STAGE2_ART_Bear</code>, <code>STAGE2_ART_Dragon</code></li>
              <li>Files in <code>src/assets/stage2/</code></li>
            </ul>
          </div>
          <div className="update-card">
            <div className="update-card-title">Stage 3</div>
            <ul>
              <li>Artboards <code>STAGE3_ART_Fox</code>, <code>STAGE3_ART_Bear</code>, <code>STAGE3_ART_Dragon</code></li>
              <li>Files in <code>src/assets/stage3/</code></li>
            </ul>
          </div>
        </div>
      </DocSection>

      <DocSection id="files" eyebrow="Files" title="Where the files live">
        <table className="stage-table">
          <thead>
            <tr><th>Stage</th><th>File</th><th>Artboard</th><th>State machine</th></tr>
          </thead>
          <tbody>
            {STAGES.filter((s) => s.ready).flatMap((s) =>
              s.characters.map((c) => (
                <tr key={`${s.id}-${c.id}`}>
                  <td>{s.id}</td>
                  <td><code>{c.file}</code></td>
                  <td><code>{c.artboard}</code></td>
                  <td><code>{c.stateMachine}</code></td>
                </tr>
              ))
            )}
            {M3_COMPANIONS.map((c) => (
              <tr key={`m3-${c.id}`}>
                <td>M3</td>
                <td><code>{c.file}</code></td>
                <td><code>{c.artboard}</code></td>
                <td><code>{c.stateMachine}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          All three stages follow the same pattern: one file per companion, an artboard prefixed
          with the stage (<code>STAGE2_ART_*</code>, <code>STAGE3_ART_*</code>) and the same
          state machine name.
        </p>
      </DocSection>

      <DocSection id="inputs" eyebrow="Reference" title="Inputs">
        <div className="inputs-grid">
          <InputCard kind="Boolean" name="isTalking" desc="true → Talking loop, false → back to Idle." />
          <InputCard kind="Trigger" name="Celebrate" desc="Fires the one-shot Celebrating clip, then returns to Idle." />
          <InputCard kind="Trigger" name="Blink" desc="One-shot Blink on its own layer, works in Idle and Talking." />
          <InputCard kind="Boolean" name="flashCompass" desc="true → Compass pulses in a loop to draw attention. false → stops (the current pulse finishes)." />
          <InputCard kind="Boolean" name="flashMirror" desc="Same as flashCompass, for the Mirror." />
          <InputCard kind="Boolean" name="flashScroll" desc="Same as flashCompass, for the Scroll." />
          <InputCard kind="Trigger" name="launchCompass" desc="One-shot launch gesture for the Compass. The tap listener fires it for you." />
          <InputCard kind="Trigger" name="launchMirror" desc="One-shot launch gesture for the Mirror. The tap listener fires it for you." />
          <InputCard kind="Trigger" name="launchScroll" desc="One-shot launch gesture for the Scroll. The tap listener fires it for you." />
          <InputCard kind="Rive Event" name="CompassTapped" desc="Pointer released on the Compass tap area." />
          <InputCard kind="Rive Event" name="MirrorTapped" desc="Pointer released on the Mirror tap area." />
          <InputCard kind="Rive Event" name="CompassLaunched" desc="Peak of the Compass launch gesture. Open your modal here." />
          <InputCard kind="Rive Event" name="MirrorLaunch" desc="Peak of the Mirror launch gesture. Open your modal here." />
          <InputCard kind="Rive Event" name="ScrollTapped" desc="Pointer released on the Scroll tap area." />
          <InputCard kind="Rive Event" name="ScrollLaunch" desc="Peak of the Scroll launch gesture. Open your modal here." />
        </div>
      </DocSection>

      <DocSection id="flow" eyebrow="Milestone 2" title="Item interaction flow">
        <ol className="flow-list">
          <li>Your app sets <code>flashCompass = true</code> (or <code>flashMirror</code> / <code>flashScroll</code>). The item pulses.</li>
          <li>
            The user taps the item. On release the listener inside the file reports{' '}
            <code>CompassTapped</code> (or <code>MirrorTapped</code> / <code>ScrollTapped</code>), sets the flash Boolean to{' '}
            <code>false</code> and fires <code>launchCompass</code> (or <code>launchMirror</code> / <code>launchScroll</code>).
          </li>
          <li>The character plays the launch gesture and the item flashes brightly once.</li>
          <li>
            At the peak the file reports <code>CompassLaunched</code> (or <code>MirrorLaunch</code> / <code>ScrollLaunch</code>).
            Open your modal on this event.
          </li>
          <li>The character returns to Idle. Set the flash Boolean to <code>true</code> again if the item should flash again.</li>
        </ol>
        <p>
          Tap events fire on release, not on press. The tap areas are built into the Rive file and are
          larger than the artwork, so no extra hit area is needed in the app.
        </p>
      </DocSection>

      <DocSection id="size" eyebrow="Layout" title="Size: scaling the companion">
        <p>
          The artwork is always exported at full size (100%) and positioned identically in every
          stage. To show it smaller, for example as a scroll item or pushed further away, scale the
          canvas / view around its centre instead of changing the artboard. The demo offers{' '}
          <code>100%</code>, <code>80%</code>, <code>75%</code>, <code>50%</code>,{' '}
          <code>25%</code> and <code>15%</code>, and the size resets to 100% when you switch stage (it is kept
          when you switch companion).
        </p>
        <CodeBlock code={SIZE_EXAMPLE} />
      </DocSection>

      <DocSection id="m3" eyebrow="Milestone 3" title="Side-view walk (3 companions)">
        <p>
          Fox, Dragon and Bear each have a side-view walk in their own <code>.riv</code> in{' '}
          <code>src/assets/m3/</code>. The Fox file is named <code>lila-side-walking.riv</code>. The walk
          loops on its own and plays on the spot, facing right. To make the companion travel, move the canvas across the
          screen and mirror it with <code>scaleX(-1)</code> while it heads left.
        </p>
        <p>
          The state machine has a single input, the <code>Blink</code> trigger. It is not on a timer
          inside the file, so fire it from code at random intervals, as the demo does:
        </p>
        <CodeBlock code={M3_EXAMPLE} />
        <p>
          The demo has two modes: walking left and right with a turn at each edge, and walking in place.
        </p>
      </DocSection>

      <DocSection id="events" eyebrow="Per character" title="Events are scoped, not shared">
        <p>
          Each event belongs to its character's controller. Fox's <code>CompassTapped</code> is a
          different event from Bear's or Dragon's even though the name is the same, so listen on
          the Rive instance of the character currently on screen, as the demo does.
        </p>
      </DocSection>

      <DocSection id="js" eyebrow="JavaScript" title="Web integration example">
        <CodeBlock code={JS_EXAMPLE} />
      </DocSection>

      <DocSection id="rn" eyebrow="React Native" title="React Native example">
        <CodeBlock code={RN_EXAMPLE} />
      </DocSection>

      <DocSection id="checklist" eyebrow="Integration checklist" title="Ship it">
        <ul className="check-list boxes">
          <li>Pick the file, artboard and state machine for the stage + companion from the table above</li>
          <li>Bind <code>isTalking</code> to your speaking state</li>
          <li>Fire <code>Celebrate</code> on success moments, <code>Blink</code> on a timer</li>
          <li>Set <code>flashCompass</code> / <code>flashMirror</code> to <code>true</code> when an item should draw attention</li>
          <li>Open the item modal on <code>CompassLaunched</code> / <code>MirrorLaunch</code> (not on the tap events)</li>
          <li>Listen for events on that companion's instance only</li>
          <li>Test the files in your app on Rive iOS runtime 6.29.0</li>
          <li>Use the size steps (100 / 80 / 75 / 50 / 25 / 15 %) by scaling the canvas, not the artboard</li>
          <li>M3: move and mirror the canvas to travel (or leave it in place), and fire <code>Blink</code> from a random timer (about 2–5 s)</li>
          <li>Look inputs up case-insensitively: the Stage 3 Fox and Bear files use <code>LaunchCompass</code> / <code>LaunchMirror</code> / <code>LaunchScroll</code></li>
          <li>Keep the canvas size and alignment the same across stages: the artwork is positioned to match</li>
        </ul>
      </DocSection>

      <footer className="docs-footer">Companion Stages · Rive integration docs</footer>
    </>
  )
}

function DocSection({ id, eyebrow, title, children }) {
  return (
    <section id={id} className="doc-section">
      <div className="doc-eyebrow">{eyebrow}</div>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function InputCard({ kind, name, desc }) {
  return (
    <div className="input-card">
      <div className="input-kind">{kind}</div>
      <code>{name}</code>
      <p>{desc}</p>
    </div>
  )
}

function CodeBlock({ code }) {
  return (
    <pre className="code-block">
      <code>{code}</code>
    </pre>
  )
}

const SIZE_EXAMPLE = `// Web: scale the canvas wrapper around its centre (hit-testing for
// CompassTapped / MirrorTapped keeps working while scaled).
const SIZES = [100, 80, 75, 50, 25, 15]
wrapper.style.transformOrigin = 'center'
wrapper.style.transform = \`scale(\${size / 100})\`

// React Native: same idea on the wrapping View
<View style={{ transform: [{ scale: size / 100 }] }}>
  <CompanionCharacter stage={3} name="fox" />
</View>`

const M3_EXAMPLE = `// Web: any M3 file, e.g. the Fox
const r = new Rive({
  src: '/lila-side-walking.riv',
  canvas,
  artboard: 'Lila-Side-Walking',
  stateMachines: 'Lila-Walking',
  autoplay: true,
  layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
  onLoad: () => {
    const blink = r.stateMachineInputs('Lila-Walking').find((i) => i.name === 'Blink')

    // Random blink: every 2-5 s, with an occasional quick double blink.
    const schedule = () => setTimeout(() => {
      blink.fire()
      if (Math.random() < 0.16) setTimeout(() => blink.fire(), 220)
      schedule()
    }, 2000 + Math.random() * 3000)
    schedule()
  },
})

// Keep the canvas in place. Scroll the world behind it instead:
map.style.transform = \`translateY(\${-scrollY}px)\``

const JS_EXAMPLE = `import { Rive, Fit, Alignment, Layout, EventType } from '@rive-app/canvas'

// Stage 2 Fox. For Stage 1 use 'ART_Fox.riv' + artboard 'ART_Fox';
// for Stage 3 use 'ART_Fox_Stage3.riv' + artboard 'STAGE3_ART_Fox'.
const r = new Rive({
  src: '/ART_Fox_Stage2.riv',
  canvas: document.getElementById('fox-canvas'),
  artboard: 'STAGE2_ART_Fox',
  stateMachines: 'Fox Controller',
  autoplay: true,
  layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
  onLoad: () => {
    const inputs = r.stateMachineInputs('Fox Controller')
    const isTalking = inputs.find((i) => i.name === 'isTalking')
    const celebrate = inputs.find((i) => i.name === 'Celebrate')
    const blink = inputs.find((i) => i.name === 'Blink')

    const flashCompass = inputs.find((i) => i.name === 'flashCompass')
    const flashMirror = inputs.find((i) => i.name === 'flashMirror')

    isTalking.value = true   // Talking loop
    celebrate.fire()         // one-shot Celebrating
    blink.fire()             // one-shot Blink

    flashCompass.value = true  // pulse the compass until the user taps it
    flashMirror.value = true   // pulse the mirror

    r.on(EventType.RiveEvent, (e) => {
      // Tap events fire on release; the file already stops the flash and plays the launch gesture.
      if (e.data.name === 'CompassLaunched') { /* open compass modal */ }
      if (e.data.name === 'MirrorLaunch') { /* open mirror modal */ }
    })
  },
})`

const RN_EXAMPLE = `import Rive from 'rive-react-native'

const COMPANIONS = {
  1: {
    fox:    { resourceName: 'art_fox',          artboard: 'ART_Fox',          stateMachine: 'Fox Controller' },
    bear:   { resourceName: 'art_bear',         artboard: 'ART_Bear',         stateMachine: 'Bear Controller' },
    dragon: { resourceName: 'art_dragon',       artboard: 'ART_Dragon',       stateMachine: 'Dragon Controller' },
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

export function CompanionCharacter({ stage, name }) {
  const c = COMPANIONS[stage][name]
  const riveRef = useRef(null)

  const setTalking = (on) => riveRef.current?.setInputState(c.stateMachine, 'isTalking', on)
  const celebrate = () => riveRef.current?.fireState(c.stateMachine, 'Celebrate')
  const blink = () => riveRef.current?.fireState(c.stateMachine, 'Blink')
  const setFlash = (item, on) =>
    riveRef.current?.setInputState(c.stateMachine, item === 'compass' ? 'flashCompass' : 'flashMirror', on)

  const onRiveEvent = (event) => {
    if (event.name === 'CompassLaunched') { /* open compass modal */ }
    if (event.name === 'MirrorLaunch') { /* open mirror modal */ }
  }

  return (
    <Rive
      ref={riveRef}
      onRiveEventReceived={onRiveEvent}
      resourceName={c.resourceName}
      artboardName={c.artboard}
      stateMachineName={c.stateMachine}
      autoplay
      style={{ width: '100%', height: 320 }}
    />
  )
}`
