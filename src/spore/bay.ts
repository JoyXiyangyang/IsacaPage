import { clamp, smooth, mix, distance } from '../terrain.ts'

export const start = { x: -2.87, z: 7.5 }
export const bloom = { x: -1.28, z: -4.75 }
export const ledge = { x: -6.5, z: 0, rx: 1.54, rz: 0.47, top: 1.45 }
export const saveKey = 'spore-forest:fieldbook:v1'
export const discovery = '迟来的回声'
export const trunks = [
  [-5.8, 4.2, 0.8],
  [-5.55, -3.8, 0.77],
  [-8.9, -9.5, 1.1],
  [-10.1, 8, 1.2],
  [-1, -10, 0.7],
]
const { sin, cos, hypot } = Math
export const shore = (z: number) =>
  -1.07 +
  0.42 * sin(z * 0.92) +
  0.18 * cos(z * 1.75) +
  1.32 * Math.exp(-(((z + 4.75) / 1.97) ** 2)) +
  1.65 * smooth(6, 10, z)
export function ground(x: number, z: number) {
  const d = shore(z) - x
  const base =
    0.32 +
    0.085 * sin(z * 1.36 + x * 0.42) +
    0.07 * cos(2 * x - 0.54 * z) +
    0.032 * sin(3.3 * x + 2.6 * z) +
    0.018 * sin(z * 8 - x * 4)
  const rise = 0.36 * smooth(1.6, 6, d) + 0.44 * smooth(6, 9, z) + 0.35 * smooth(-5, -9, x)
  const cliff =
    smooth(10, 19, Math.max(-x, Math.abs(z) - 2)) * (2.7 + 1.25 * cos(x * 0.53) + sin(0.8 * z + x * 0.34))
  return mix(-1.1, base + rise + cliff, smooth(-0.83, 0.41, d))
}
export const onRock = (x: number, z: number, pad = 0) =>
  Math.abs(x - ledge.x) < ledge.rx + pad && Math.abs(z) < ledge.rz + pad
export function legal(x: number, z: number) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(z) &&
    Math.abs(z) <= 10.8 &&
    x >= -9.9 &&
    x <= shore(z) - 0.22 &&
    !onRock(x, z, 0.19) &&
    distance(x, z, bloom.x, bloom.z) > 0.76 &&
    trunks.every(([a, b, r]) => distance(x, z, a, b) > r + 0.2)
  )
}
export function trail(z: number) {
  return Math.min(shore(z) - 0.54, -1.65 + 0.71 * sin(z * 0.87))
}

type IO = Pick<Storage, 'getItem' | 'setItem'>
type Spot = { x: number; z: number }
type Data = { version: 1; safe: Spot; ids: number[]; muted: boolean }
export function notebook(storage: () => IO = () => window.localStorage) {
  const data: Data = { version: 1, safe: { ...start }, ids: [], muted: false }
  let frozen = false,
    problem = ''
  const temporary = '无法写入浏览器，本次记录仅暂存。'
  try {
    const raw = storage().getItem(saveKey)
    if (raw !== null)
      try {
        const old = JSON.parse(raw)
        if (old?.version !== 1 || !Array.isArray(old.ids) || !old.ids.every((id: unknown) => id === 1))
          throw Error()
        data.ids = [...new Set<number>(old.ids)]
        data.muted = old.muted === true
        if (legal(old.safe?.x, old.safe?.z)) data.safe = { x: old.safe.x, z: old.safe.z }
      } catch {
        frozen = true
        problem = '手记损坏，已保留原记录。本次探索仅暂存。'
      }
  } catch {
    frozen = true
    problem = temporary
  }
  return {
    data,
    get problem() {
      return problem
    },
    persist() {
      if (frozen) return
      try {
        storage().setItem(saveKey, JSON.stringify(data))
        problem = ''
      } catch {
        problem = temporary
      }
    },
  }
}

export type Cue = 'touch' | 'reply' | 'step' | 'brush' | 'land'
export class Bay {
  x: number
  z: number
  y: number
  yaw = 0
  pitch = 0.024
  facing = 0
  time = 0
  walk = false
  speed = 0
  vy = 0
  stride = 0
  vault: null | { z: number; end: number; age: number } = null
  wave = -10
  response = -10
  notice = -10
  lastStep = -10
  cue: (name: Cue) => void = () => {}
  readonly book: ReturnType<typeof notebook>
  constructor(book: ReturnType<typeof notebook>) {
    this.book = book
    this.x = book.data.safe.x
    this.z = book.data.safe.z
    this.y = ground(this.x, this.z)
  }
  get grounded() {
    return !this.vault && this.vy === 0
  }
  get near() {
    return this.grounded && distance(this.x, this.z, bloom.x, bloom.z) < 2.12
  }
  get age() {
    return this.time - this.response
  }
  get action() {
    return this.near && this.age > 4.4 ? (this.book.data.ids.length ? '再次轻触' : '轻触花苞') : ''
  }
  get lowRock() {
    return (
      this.grounded &&
      Math.abs(this.x - ledge.x) < ledge.rx + 0.17 &&
      Math.abs(this.z) < 1.43 &&
      legal(this.x, -Math.sign(this.z) * 1.26)
    )
  }
  get state() {
    return this.vault
      ? 'vault'
      : !this.grounded
        ? 'jump'
        : this.speed < 0.01
          ? 'idle'
          : this.speed < 3
            ? 'walk'
            : this.speed < 5
              ? 'run'
              : 'sprint'
  }
  save(force = false) {
    const p = this.book.data.safe
    if (!this.grounded || !legal(this.x, this.z) || (!force && distance(this.x, this.z, p.x, p.z) < 2.1))
      return
    this.book.data.safe = { x: this.x, z: this.z }
    this.book.persist()
  }
  home() {
    this.x = start.x
    this.z = start.z
    this.y = ground(this.x, this.z)
    this.yaw = this.facing = this.vy = this.speed = 0
    this.pitch = 0.024
    this.vault = null
    this.wave = this.response = this.notice = -10
    this.save(true)
  }
  step(dt: number, keys: Set<string>, press: Set<string>) {
    const ageBefore = this.age
    this.time += dt
    if (press.has('KeyX')) this.walk = !this.walk
    if (press.has('KeyE') && this.action) {
      this.response = this.time
      this.cue('touch')
    }
    if (this.age >= 1.6 && ageBefore < 1.6) {
      this.cue('reply')
      if (!this.book.data.ids.includes(1)) {
        this.book.data.ids.push(1)
        this.notice = this.time
        if (this.grounded) this.save(true)
        else this.book.persist()
      }
    }
    const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const forward = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')
    const right = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
    const length = hypot(forward, right)
    const dx = (forward * sin(this.yaw) + right * cos(this.yaw)) / (length || 1)
    const dz = (-forward * cos(this.yaw) + right * sin(this.yaw)) / (length || 1)
    if (press.has('Space') && this.grounded) {
      const end = -Math.sign(this.z) * 1.26
      if (this.lowRock) {
        this.vault = { z: this.z, end, age: 0 }
        this.facing = this.z > 0 ? 0 : Math.PI
      } else this.vy = 5.5
    }
    const trip = this.vault
    if (trip) {
      trip.age = clamp(trip.age + dt / 0.73, 0, 1)
      this.z = mix(trip.z, trip.end, smooth(0, 1, trip.age))
      const floor = mix(ground(this.x, trip.z), ground(this.x, trip.end), trip.age)
      this.y = mix(floor, ledge.top + 0.09, smooth(0, 0.36, trip.age) * smooth(1, 0.65, trip.age))
      if (trip.age === 1) {
        this.z = trip.end
        this.y = ground(this.x, this.z)
        this.vault = null
        this.cue('land')
      }
      return
    }
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight')
    if (length || this.age < 0.74) {
      const target = length ? Math.atan2(dx, -dz) : Math.atan2(bloom.x - this.x, this.z - bloom.z) - 0.21
      const angle = target - this.facing
      this.facing += Math.atan2(sin(angle), cos(angle)) * (1 - Math.exp(-dt * 18))
    }
    const step = (sprint ? 8.6 : this.walk ? 2.25 : 4.6) * dt
    const x = this.x,
      z = this.z
    if (legal(x + dx * step, z)) this.x += dx * step
    if (legal(this.x, z + dz * step)) this.z += dz * step
    const dist = distance(this.x, this.z, x, z)
    this.speed = dist / dt
    this.stride += dist * (this.walk && !sprint ? 5.7 : sprint ? 2.9 : 3.75)
    const floor = ground(this.x, this.z)
    if (this.vy !== 0) {
      this.vy -= 20.5 * dt
      this.y += this.vy * dt
      if (this.y <= floor) {
        this.vy = 0
        this.cue('land')
      }
    }
    if (this.grounded) {
      this.y = floor
      if (dist && this.time - this.lastStep > (this.walk ? 0.46 : sprint ? 0.25 : 0.32)) {
        this.cue('step')
        this.lastStep = this.time
      }
      if (this.z < 6.2 && this.z > 1.2 && this.x > -4.45 && this.time - this.wave > 6 && dist) {
        this.wave = this.time
        this.cue('brush')
      }
      this.save()
    }
  }
}
