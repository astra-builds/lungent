// One shared breathing clock drives the lungs, the headlines and the sound.

const CYCLE = 5.4 // seconds, close to a relaxed adult breath
const INHALE = 0.42
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)

export const breath = { value: 0.2, pulse: -1, holding: false, heldFor: 0, rate: 0 }
let phase = 0

export function updateBreath(dt: number, reduced: boolean) {
  const before = breath.value
  if (breath.holding) {
    breath.heldFor += dt
    breath.value += (1.55 - breath.value) * (1 - Math.exp(-dt * 0.9))
    breath.pulse = Math.min(1.25, breath.pulse < 0 ? 0 : breath.pulse + dt * 0.55)
    phase = INHALE
  } else if (reduced) {
    breath.value = 0.35
    breath.pulse = -1
  } else {
    phase = (phase + dt / CYCLE) % 1
    const inhaling = phase < INHALE
    const target = inhaling ? ease(phase / INHALE) : 1 - ease((phase - INHALE) / (1 - INHALE))
    breath.value += (target - breath.value) * (1 - Math.exp(-dt * 5))
    breath.pulse = inhaling ? (phase / INHALE) * 1.2 : -1
  }
  breath.rate = dt > 0 ? (breath.value - before) / dt : 0
  updateSound(breath.rate)
}

export function holdBreath(on: boolean) {
  if (on === breath.holding) return
  breath.holding = on
  if (on) {
    breath.heldFor = 0
    breath.pulse = 0
  }
}

// Optional breath sound: filtered noise whose loudness follows airflow.
let audio: { ctx: AudioContext; gain: GainNode; filter: BiquadFilterNode } | null = null
let soundOn = false

function buildAudio() {
  const ctx = new AudioContext()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.045 * (Math.random() * 2 - 1)) / 1.045
    data[i] = last * 3.4
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 0.8
  const gain = ctx.createGain()
  gain.gain.value = 0
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start()
  return { ctx, gain, filter }
}

export function setBreathSound(on: boolean) {
  soundOn = on
  if (on && !audio) audio = buildAudio()
  if (audio) void (on ? audio.ctx.resume() : audio.ctx.suspend())
}

function updateSound(rate: number) {
  if (!soundOn || !audio) return
  const flow = Math.min(1, Math.abs(rate) * 1.7)
  audio.gain.gain.setTargetAtTime(flow * 0.5, audio.ctx.currentTime, 0.12)
  audio.filter.frequency.setTargetAtTime(rate > 0 ? 620 + flow * 420 : 300 + flow * 220, audio.ctx.currentTime, 0.15)
}
