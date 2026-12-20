import { useState, useEffect, useRef } from 'react'
import { useRive, Layout, Fit, Alignment } from '@rive-app/react-webgl2'
import { useInput, startRandomBlink } from './riveInputs.js'
import { useRivBuffer } from './protectedRiv.js'

import foxWalk from './assets/m3/lila-side-walking.riv'
import dragonWalk from './assets/m3/dragon-side-walking.riv'
import bearWalk from './assets/m3/bear-side-walking.riv'

// Milestone 3: side-view walk. One file per companion, one artboard, one state machine.
// The walk loops on its own; the only input is the `Blink` trigger.
export const M3_COMPANIONS = [
  { id: 'fox', label: 'Fox', file: 'lila-side-walking.riv', src: foxWalk, artboard: 'Lila-Side-Walking', stateMachine: 'Lila-Walking' },
  { id: 'dragon', label: 'Dragon', file: 'dragon-side-walking.riv', src: dragonWalk, artboard: 'Dragon-Side-Walking', stateMachine: 'Dragon-Walking' },
  { id: 'bear', label: 'Bear', file: 'bear-side-walking.riv', src: bearWalk, artboard: 'Bear-Side-Walking', stateMachine: 'Bear-Walking' },
]

const WALK_SPEED = 0.27 // travel speed, in character canvas widths per second
const TURN_MS = 260 // how long the turn-around takes
const SIDE_ROOM = 0.22 // empty margin inside the square artboard on each side, as a share of its width

export const WALK_MODES = [
  { id: 'patrol', label: 'Walk left and right' },
  { id: 'spot', label: 'Walk in place' },
]

export function WalkStage({ tabs, view, onSelectView, companion, onSelectCompanion, controls }) {
  const stageRef = useRef(null)
  const walkerRef = useRef(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const { walkMode, blinkRef } = controls
  const size = Math.round(Math.max(200, Math.min(440, box.w * 0.6, box.h * 0.6)))

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // pos: 0 = left edge, 1 = right edge. dir: 1 = heading right. face: the drawn scaleX (-1..1).
  const walk = useRef({ pos: 0.5, dir: 1, face: 1 })

  useEffect(() => {
    if (!box.w) return
    const min = -size * SIDE_ROOM
    const span = Math.max(1, box.w - size - min * 2)
    let raf
    let last = performance.now()
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const m = walk.current
      if (walkMode === 'spot') {
        // back to the middle, facing right
        m.pos = 0.5
        m.dir = 1
        m.face = 1
      } else {
        const step = (dt * 1000 * 2) / TURN_MS
        m.face = m.dir > 0 ? Math.min(1, m.face + step) : Math.max(-1, m.face - step)
        // travel only once the turn is finished
        if (m.face === m.dir) m.pos += (m.dir * size * WALK_SPEED * dt) / span
        if (m.pos >= 1) { m.pos = 1; m.dir = -1 }
        if (m.pos <= 0) { m.pos = 0; m.dir = 1 }
      }
      const el = walkerRef.current
      if (el) el.style.transform = `translateX(${min + m.pos * span}px) scaleX(${m.face})`
      raf = requestAnimationFrame(tick)
    }
    tick(last)
    return () => cancelAnimationFrame(raf)
  }, [walkMode, box.w, size])

  return (
    <div className="stage m3-stage" ref={stageRef}>
      <div className="stage-grid" />
      <StageTabs tabs={tabs} view={view} onSelectView={onSelectView} />

      <div className="m3-picker" role="group" aria-label="M3 companion">
        {M3_COMPANIONS.map((c) => (
          <button
            key={c.id}
            className={`m3-pick${c.id === companion.id ? ' on' : ''}`}
            aria-pressed={c.id === companion.id}
            onClick={() => onSelectCompanion(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="walker" ref={walkerRef} style={{ width: size, height: size }}>
        {/* key= remounts a clean Rive instance per companion */}
        <WalkerRive key={companion.id} companion={companion} size={size} blinkRef={blinkRef} controls={controls} />
      </div>
    </div>
  )
}

function WalkerRive({ companion, size, blinkRef, controls }) {
  const [failed, setFailed] = useState(false)
  const { buffer, error: loadError } = useRivBuffer(companion.src)
  useEffect(() => { if (loadError) setFailed(true) }, [loadError])
  const { rive, RiveComponent } = useRive(
    buffer && {
      buffer,
      artboard: companion.artboard,
      stateMachines: companion.stateMachine,
      autoplay: true,
      layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
      // The shared offscreen renderer (the React default) drops the hair and ears of the walking
      // files. Rendering straight to the canvas draws them correctly.
      useOffscreenRenderer: false,
      onLoadError: () => setFailed(true),
    },
  )
  const blinkInput = useInput(rive, companion.stateMachine, 'Blink')
  const { randomBlink, onBlink } = controls

  useEffect(() => {
    if (!rive) return
    rive.resizeDrawingSurfaceToCanvas()
  }, [rive, size])

  // Hand the input to the panel's "Blink now" button.
  useEffect(() => {
    blinkRef.current = blinkInput ? () => { blinkInput.fire(); onBlink() } : null
    return () => { blinkRef.current = null }
  }, [blinkInput, blinkRef, onBlink])

  // Random blink, driven from code.
  useEffect(() => {
    if (!blinkInput || !randomBlink) return
    return startRandomBlink(blinkInput, { onFire: onBlink })
  }, [blinkInput, randomBlink, onBlink])

  if (failed) return <div className="missing-artboard">Couldn't load <code>{companion.file}</code></div>
  return <RiveComponent />
}

export function StageTabs({ tabs, view, onSelectView }) {
  return (
    <div className="stage-tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={t.id === view}
          className={`stage-tab${t.id === view ? ' active' : ''}`}
          onClick={() => onSelectView(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function WalkPanel({ companion, controls }) {
  const { randomBlink, setRandomBlink, walkMode, setWalkMode, blinkRef, blinkCount } = controls
  return (
    <div className="panel">
      <div className="top-tag">
        <span className="pulse" />
        Live State Machine
        <span className="update-pill">Companion · M3</span>
      </div>
      <h1>Side-view walk</h1>
      <p className="sub">
        Fox, Dragon and Bear can walk left and right, turning at each edge, or walk in place. The only input is <code>Blink</code>, and the demo
        fires it from code at random intervals.
      </p>

      <div className="group-label">
        Blink <span className="live-tag">Blink · trigger</span>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="row toggle-row">
          <div className="label">Random blink (code)</div>
          <button
            className={`toggle-switch${randomBlink ? ' on' : ''}`}
            onClick={() => setRandomBlink(!randomBlink)}
            aria-pressed={randomBlink}
            aria-label="Random blink"
          >
            <span className="toggle-knob" />
          </button>
        </div>
        <div className="row">
          <div className="chip-row" style={{ margin: 0 }}>
            <button className="chip-btn" onClick={() => blinkRef.current?.()}>
              <span className="chip-dot" />
              Blink now
            </button>
            <span className="blink-count">fired {blinkCount}×</span>
          </div>
        </div>
      </div>

      <div className="group-label">Walk</div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="row">
          <div className="chip-row" style={{ margin: 0 }} role="group" aria-label="Walk mode">
            {WALK_MODES.map((m) => (
              <button
                key={m.id}
                className={`chip-btn m3-mode${walkMode === m.id ? ' on' : ''}`}
                aria-pressed={walkMode === m.id}
                onClick={() => setWalkMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="state-readout">
        <span className="live-dot" />
        file: <b>{companion.file}</b> · artboard: <b>{companion.artboard}</b> · state machine:{' '}
        <b>{companion.stateMachine}</b>
      </div>

      <a className="scroll-cue" href="#m3">
        <span>Integration docs</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </div>
  )
}
