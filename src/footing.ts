import { clamp, floors, mix, smooth, stoneAt, woodAt, streetZ, type Point } from './terrain.ts'
import type { Exploration } from './simulation.ts'

function shoe(side: number) {
  return {
    side,
    x: 0,
    y: 0,
    z: 0,
    lock: { x: 0, y: 0, z: 0 },
    planted: false,
    contact: false,
    roll: 0,
    phase: 0,
  }
}
type Shoe = ReturnType<typeof shoe>

// The stance point is in world space. Keep the heel and toe inside a tread
// by reserving more room beyond the ankle in the direction of travel.
function landing(p: Point, yaw: number, side: number, lead: number, wood: boolean) {
  const sn = Math.sin(yaw),
    cs = Math.cos(yaw)
  let x = p.x + 0.127 * side * cs + lead * sn,
    z = p.z - 0.127 * side * sn + lead * cs
  const slab = wood ? woodAt(x + 0.042 * sn, z + 0.042 * cs) : stoneAt(x + 0.042 * sn, z + 0.042 * cs)
  if (slab) {
    if (wood) z = slab.z - 0.042 * cs
    else x = clamp(x + 0.044 * sn, slab.x - 0.105, slab.x + 0.105) - 0.044 * sn
    return { x, y: slab.y + slab.cap, z }
  }
  const y = floors(x, z, p.y)
  return { x, y: Math.abs(y - p.y) < 0.5 ? y : p.y, z }
}

export class Footing {
  feet = [shoe(-1), shoe(1)]
  active = false
  wood = false
  height = 0
  weight = 0
  phase = 0
  incline = 0
  pelvis = 0.75
  private lastYaw = 0
  private moving = false
  clear() {
    this.active = this.moving = false
    this.weight = 0
    for (const f of this.feet) f.contact = f.planted = false
  }

  update(s: Exploration, dt: number) {
    const p = s.player
    const { x, y, z } = p
    const wood =
      x >= 16 && x <= 18.5 && z > 4.48 && z < 8.77 && Math.abs(y - clamp((-3 * (z - 5)) / 3.25, -3, 0)) < 0.25
    const stone = x < -3.4 && x > -13.1 && Math.abs(z - streetZ(x)) < 2.13 && y >= 0 && y <= 3.15
    if (!s.grounded || s.traversal || s.sitting || s.scope || (!wood && !stone)) {
      this.clear()
      this.height = y
      return
    }
    const raw = wood
      ? clamp((-3 * (z - 5)) / 3.25 + 0.08, -3, 0)
      : clamp(((-x - 3.75) * 3) / 8.5 + 0.011, 0, 3)
    const edge = wood
      ? Math.min(z - 4.48, 8.77 - z, (x - 16) * 6, (18.5 - x) * 6)
      : Math.min(-3.4 - x, x + 13.1, (2.13 - Math.abs(z - streetZ(x))) * 3)
    this.weight = smooth(0, 0.48, edge)
    const tilt = wood ? -s.vz : -s.vx
    this.incline = tilt / Math.max(0.5, s.speed)
    const target = mix(y, raw, this.weight)
    // Bound the change when entering from the side or braking on the top landing.
    this.height =
      this.active && Math.abs(target - this.height) < 0.39
        ? this.height + clamp(target - this.height, -dt * (wood ? 8.6 : 3.8), dt * (wood ? 8.6 : 3.8))
        : target
    const moving = s.speed > 0.22
    const reset =
      !this.active || wood !== this.wood || Math.cos(s.facing - this.lastYaw) < 0.95 || this.moving !== moving
    this.lastYaw = s.facing
    this.wood = wood
    this.active = true
    this.moving = moving
    const speed = s.speed
    const stride = wood ? clamp(0.15 + speed * 0.143, 0.5, 1.4) : clamp(0.24 + speed * 0.153, 0.53, 1.58)
    // One phase spans both legs. At high speeds leave a flight interval.
    const span = wood ? 0.125 : 0.285
    const support = clamp(span / (2 * stride), 0.062, 0.45)
    if (reset) this.phase = 0
    else if (moving) this.phase = (this.phase + (speed * dt) / (2 * stride)) % 1
    let height = wood ? 0.644 : 0.699 + Math.min(0, this.incline) * 0.018
    if (!moving) height += 0.039
    for (const f of this.feet) {
      const u = (this.phase + (f.side < 0 ? 0.5 : 0)) % 1
      f.phase = u
      const touch = !moving || u < support
      f.contact = touch && !f.planted && !reset && moving
      if (touch && (!f.planted || reset)) {
        f.lock = landing(
          p,
          s.facing,
          f.side,
          moving ? (support - 2 * u) * stride + 0.041 * this.incline : 0,
          wood,
        )
      } else if (!touch && reset) {
        f.lock = landing(p, s.facing, f.side, -0.16, wood)
      }
      f.planted = touch
      if (touch) {
        f.x = f.lock.x
        f.y = f.lock.y
        f.z = f.lock.z
        f.roll = 0
        // A downhill boot can be a full riser below the pelvis. Keep the knee
        // just short of extension while transferring weight to that support.
        const radius2 = (f.x - x) ** 2 + (f.z - z) ** 2
        height = Math.min(
          height,
          f.y - this.height + 0.088 + Math.sqrt(Math.max(0.01, 0.717 ** 2 - radius2 + 0.127 ** 2)),
        )
        if (f.contact) s.sound('step')
      } else this.swing(f, p, s.facing, stride, support)
    }
    this.pelvis = reset ? height : this.pelvis + clamp(height - this.pelvis, -dt * 1.25, dt * 0.65)
  }

  private swing(f: Shoe, p: Point, yaw: number, stride: number, support: number) {
    const t = (f.phase - support) / (1 - support)
    const lead = (2 * (1 - f.phase) + support) * stride + 0.041 * this.incline
    const next = landing(p, yaw, f.side, lead, this.wood)
    // Lift early on ascent. Reach down with a nearly level sole on descent.
    const rise = Math.sin(Math.PI * t)
    const push = 0.1 * Math.sin(2 * Math.PI * t)
    f.x = mix(f.lock.x, next.x, t) - push * Math.sin(yaw)
    f.z = mix(f.lock.z, next.z, t) - push * Math.cos(yaw)
    const lift = rise * (this.wood ? 0.18 : 0.106 + 0.045 * stride)
    const clearance = Math.max(this.height - 0.17, mix(f.lock.y, next.y, t))
    f.y = Math.min(this.height + 0.33, clearance + lift)
    const step = this.wood ? woodAt : stoneAt
    for (const d of [-0.07, 0.15]) {
      const lip = step(f.x + Math.sin(yaw) * d, f.z + Math.cos(yaw) * d)
      if (lip) f.y = Math.max(f.y, lip.y + lip.cap + 0.012 * rise)
    }
    f.roll = rise * (0.12 - 0.17 * this.incline)
  }
}
