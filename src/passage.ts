import { clamp, mix, pierHeight, smooth, type Point } from './terrain.ts'
import type { Exploration } from './simulation.ts'

type Pose = Point & { angle: number }
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k

// Geometry, not the region name. The clue directly under this deck has identical XZ.
export function onPier(p: Point) {
  return Math.abs(p.x) <= 3 && p.z >= -21 && p.z <= -6 && Math.abs(p.y - pierHeight(p.z)) < 0.12
}

// A visual detour from the tide orbit. Neither the journal nor the lift reads this clock.
export class Passage {
  age = -1
  approach = 0
  swell = 0
  shade = 0
  pitch = 0
  roll = 0
  veil = 0
  private ready = true
  private away = false
  private join = 0
  private from: Pose = { x: 0, y: 0, z: 0, angle: 0 }
  get stage() {
    if (this.age < 0) return this.approach > 0 ? 'approach' : 'patrol'
    if (this.approach < 1) return 'approach'
    return this.age < 1.15 ? 'breach' : this.age < 3.65 ? 'pass' : 'return'
  }
  summon(whale: Pose) {
    this.ready = true
    this.join = 2.8
    Object.assign(this.from, whale)
  }
  update(s: Exploration, w: Pose, dt: number, newCycle: boolean) {
    const p = s.player
    const deck = s.grounded && onPier(p)
    if (Math.abs(p.x) > 8 || p.z > 4) this.away = true
    if (newCycle && this.away) this.ready = true
    if (this.join > 0) {
      this.join = Math.max(0, this.join - dt)
      const f = smooth(2.8, 0, this.join)
      w.x = mix(this.from.x, w.x, f)
      w.y = mix(this.from.y, w.y, f) + Math.sin(Math.PI * f) * 8
      w.z = mix(this.from.z, w.z, f)
      w.angle = turn(this.from.angle, w.angle, f)
    }
    const approaching = Math.abs(p.x) < 7.2 && p.z < 9.4 && p.z > -22 && p.y > -0.45 && p.y < 4
    if (this.age < 0 && this.ready && deck) {
      this.age = 0
      this.ready = this.away = false
    }
    const pending = this.age >= 0
    const prepare = pending || (this.ready && approaching)
    this.approach = clamp(this.approach + dt * (prepare ? 1 / 1.57 : -0.76), 0, 1)
    if (pending && this.approach === 1) {
      if (!this.age) s.sound('whale')
      this.age += dt
      if (this.age >= 7.9) {
        this.age = -1
        this.approach = 0
      }
    }
    const t = Math.max(0, this.age)
    const a = this.approach
    const depart = smooth(5.3, 7.9, t)
    this.swell = smooth(0, 0.92, a) * (1 - smooth(4.7, 7.85, t))
    this.shade = smooth(0.22, 1.54, t) * (1 - smooth(2.36, 4.7, t))
    this.pitch =
      (-0.31 * smooth(0.72, 1, a) + 0.34 * smooth(0.15, 1.95, t) + 0.34 * smooth(2.75, 5.22, t)) *
      (1 - depart)
    this.roll = 0.18 * Math.sin(t * 1.67) * this.swell
    // Rejoin behind the opaque part of the sea. Avoid dragging the animal across the tower.
    const dive = smooth(0.03, 0.54, a) * (1 - smooth(0.68, 1, a))
    const rise = smooth(4.63, 5.45, t) * (1 - smooth(6.9, 7.9, t))
    this.veil = Math.max(dive, rise)
    if (a === 0) return
    const blend = smooth(0.29, 0.96, a) * (1 - depart)
    const x = -20 + 7.96 * t
    const z = -39 + 5.4 * Math.sin(0.78 * t) + 4.15 * smooth(0.21, 1.58, t) * (1 - smooth(2.13, 3.22, t))
    const y =
      30 -
      19.45 * smooth(0, 1.24, t) +
      19 * smooth(2.48, 5.54, t) +
      0.48 * Math.sin(0.9 * s.t) * (1 - smooth(0, 0.63, t))
    w.x = mix(w.x, x, blend)
    w.z = mix(w.z, z, blend)
    w.y = mix(mix(w.y, y, blend), 36, this.veil)
    w.angle = turn(w.angle, -Math.atan2(4.21 * Math.cos(0.78 * t), 7.96), blend)
  }
}
