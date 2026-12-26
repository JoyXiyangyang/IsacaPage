import { breathAt, falls, panAt } from './tide'
import type { Exploration } from './simulation'

// Short diegetic cues. Audio is created only after a player gesture.
export class CoveAudio {
  private ctx?: AudioContext
  private output?: GainNode
  private surf?: BiquadFilterNode
  private cascade?: { filter: BiquadFilterNode; level: GainNode; pan: StereoPannerNode }
  private whale?: StereoPannerNode
  private range?: GainNode
  private spray?: GainNode
  private foot: 'board' | 'stone' | 'wet' = 'stone'
  private bell?: StereoPannerNode
  private last = -1
  start() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      const out = (this.output = ctx.createGain())
      out.gain.value = 0
      out.connect(ctx.destination)
      const waves = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const data = waves.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 0.135
      const loop = ctx.createBufferSource()
      loop.buffer = waves
      loop.loop = true
      const filter = (this.surf = ctx.createBiquadFilter())
      filter.type = 'lowpass'
      filter.frequency.value = 540
      filter.Q.value = 0.5
      loop.connect(filter).connect(out)
      const pan = ctx.createStereoPanner(),
        level = ctx.createGain(),
        spray = ctx.createBiquadFilter()
      level.gain.value = 0
      spray.type = 'bandpass'
      spray.frequency.value = 1300
      spray.Q.value = 0.78
      loop.connect(spray).connect(level).connect(pan).connect(out)
      this.cascade = { filter: spray, level, pan }
      this.whale = ctx.createStereoPanner()
      this.range = ctx.createGain()
      this.whale.connect(this.range).connect(out)
      const foam = ctx.createBiquadFilter()
      foam.type = 'bandpass'
      foam.frequency.value = 1840
      foam.Q.value = 0.45
      this.spray = ctx.createGain()
      this.spray.gain.value = 0
      loop.connect(foam).connect(this.spray).connect(this.whale)
      this.bell = ctx.createStereoPanner()
      this.bell.connect(out)
      loop.start()
    }
    void this.ctx.resume()
  }
  volume(active: boolean) {
    if (this.ctx && this.output)
      this.output.gain.setTargetAtTime(active ? 0.45 : 0, this.ctx.currentTime, 0.08)
  }
  tide(s: Exploration) {
    if (!this.ctx || !this.cascade || this.ctx.currentTime - this.last < 0.032) return
    const now = (this.last = this.ctx.currentTime)
    const { x, y, z } = s.player
    this.foot =
      (x > 10 && x < 29 && z >= 1 && z <= 5) ||
      (s.footing.active && s.footing.wood) ||
      (Math.abs(x) < 3 && z < -6 && y > 0 && y < 3)
        ? 'board'
        : s.near(0, 15, 2.3) || s.near(34, -6, 4)
          ? 'wet'
          : 'stone'
    const pan = (a: number, b: number) => panAt(a - x, b - z, s.yaw)
    const distance = Math.hypot(x - falls.x, y - falls.y, z - falls.z)
    const force = Math.abs(s.waterSpeed)
    const { filter, level, pan: source } = this.cascade
    source.pan.setTargetAtTime(0.92 * pan(falls.x, falls.z), now, 0.085)
    filter.frequency.setTargetAtTime(1080 + 540 * s.waterSpeed, now, 0.36)
    level.gain.setTargetAtTime((0.19 + 0.93 * force) / (1 + (distance / 11) ** 2), now, 0.21)
    this.whale?.pan.setTargetAtTime(0.81 * pan(s.whale.x, s.whale.z), now, 0.16)
    const far = Math.hypot(x - s.whale.x, y - s.whale.y, z - s.whale.z)
    const shelter = y < -0.8 || (x > 28 && z < 0 && z > -6) ? 0.42 : 1
    this.range?.gain.setTargetAtTime(shelter * (0.34 + 1.03 / (1 + (far / 27) ** 2)), now, 0.12)
    this.spray?.gain.setTargetAtTime(
      s.passage.swell * (0.09 + 1.42 * Math.exp(-(((s.passage.age - 0.97) / 0.53) ** 2))),
      now,
      0.12,
    )
    this.bell?.pan.setTargetAtTime(0.76 * pan(-18, -6), now, 0.12)
    this.surf?.frequency.setTargetAtTime(
      (s.grounded ? 470 : 1450) + 175 * Math.sin(s.t * 0.93) + 85 * s.speed + 800 * breathAt(s.phase),
      now,
      0.18,
    )
  }
  cue(name: string) {
    if (!this.ctx || !this.output) return
    const ctx = this.ctx,
      out = (name === 'whale' ? this.whale : name === 'bell' ? this.bell : null) ?? this.output
    function sound(
      a: number,
      b: number,
      seconds: number,
      gain: number,
      attack = 0.012,
      type: OscillatorType = 'sine',
    ) {
      const source = ctx.createOscillator(),
        env = ctx.createGain(),
        now = ctx.currentTime
      source.type = type
      source.frequency.setValueAtTime(a, now)
      source.frequency.exponentialRampToValueAtTime(b, now + seconds)
      env.gain.setValueAtTime(0.0001, now)
      env.gain.exponentialRampToValueAtTime(gain, now + attack)
      env.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
      source.connect(env).connect(out)
      source.start(now)
      source.stop(now + seconds)
    }
    if (name === 'step') {
      if (this.foot === 'board') sound(184, 65, 0.154, 0.081, 0.008, 'triangle')
      else if (this.foot === 'wet') sound(328, 71, 0.124, 0.052, 0.016)
      else sound(120, 42, 0.105, 0.078)
    }
    if (name === 'jump') sound(170, 300, 0.22, 0.042)
    if (name === 'bell')
      for (const f of [285, 572, 835, 1194, 1601]) sound(f, f * 0.996, 3.7, (0.17 * 285) / f)
    if (name === 'whale') {
      sound(157, 50, 4, 0.22, 0.92)
      sound(252, 114, 3, 0.066, 0.7, 'triangle')
    }
    if (name === 'wind') sound(75, 239, 1.2, 0.05, 0.32)
    if (name === 'finding') {
      sound(952, 1122, 0.87, 0.055)
      sound(1832, 2026, 0.63, 0.04)
    }
  }
}
