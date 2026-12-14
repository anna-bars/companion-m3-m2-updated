import { useMemo } from 'react'

// Case-insensitive state machine input lookup.
// The Stage 3 Fox / Bear files expose `LaunchCompass` / `LaunchMirror` / `LaunchScroll`
// (capital L) while every other file uses `launchCompass` etc. Matching on the lower-cased
// name keeps one code path for all files.
export function useInput(rive, stateMachine, name) {
  return useMemo(() => {
    if (!rive) return null
    const inputs = rive.stateMachineInputs(stateMachine) ?? []
    const wanted = name.toLowerCase()
    return inputs.find((i) => i.name.toLowerCase() === wanted) ?? null
  }, [rive, stateMachine, name])
}

// Fires `input` at random intervals (default 2–5 s). About one blink in six is a quick double
// blink, which reads as more natural than a metronome.
export function startRandomBlink(input, { min = 2000, max = 5000, onFire } = {}) {
  let timer
  let cancelled = false
  const fire = () => {
    input.fire()
    onFire?.()
  }
  const schedule = () => {
    timer = setTimeout(() => {
      if (cancelled) return
      fire()
      if (Math.random() < 0.16) setTimeout(() => !cancelled && fire(), 220)
      schedule()
    }, min + Math.random() * (max - min))
  }
  schedule()
  return () => {
    cancelled = true
    clearTimeout(timer)
  }
}
