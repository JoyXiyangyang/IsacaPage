import {
  overheadDeck,
  blocks,
  inside,
  distance,
  clamp,
  mix,
  floors,
  zone,
  smooth,
  home,
  type Point,
  type Block,
} from './terrain.ts'
import type { Logbook } from './save.ts'

export type Traversal = {
  wall?: Block
  kind: 'vault' | 'climb' | 'lift' | 'return'
  a: Point
  b: Point
  duration: number
  elapsed: number
}
export type Input = { keys: Set<string>; pressed: Set<string> }
type Sound = 'bell' | 'finding' | 'water' | 'jump' | 'whale' | 'step' | 'wind'
export const currentStart = { x: 1, y: 1, z: -19 }
const dock = { x: 11.8, y: 16, z: -20.1 }
const sideDock = { x: 20, y: 16, z: -23 }
const branchLimit = 0.74
const square = (n: number) => n * n
import { cycle, flowAt } from './tide.ts'
import { Footing } from './footing.ts'
import { GroundGait } from './gait.ts'
import { Passage } from './passage.ts'
export class Exploration {
  book: Logbook
  player: Point
  t = 0
  yaw = 0
  pitch = -0.16
  facing = Math.PI
  walk = false
  vx = 0
  vz = 0
  vy = 0
  pose = 'idle'
  grounded = true
  gliding = false
  traversal: Traversal | null = null
  phase = 6
  waterSpeed = flowAt(this.phase)
  waterDistance = 0
  bell = 0
  halo = 0
  tide = 0
  liftTime = 0
  companion = 0
  glimpse = 0
  scope = false
  sitting = false
  cabin = false
  whale = { x: -6, y: 13, z: -16, angle: 0 }
  readonly footing = new Footing()
  readonly passage = new Passage()
  message = ''
  notice = 0
  remark = ''
  hint = ''
  action = ''
  discovery = 0
  private linger = 0
  private watched = 0
  private saved = 0
  readonly gait = new GroundGait()
  private landed = 0
  private summoned = false
  private pendingJump = 0
  sound: (name: Sound) => void = () => {}
  constructor(book: Logbook) {
    this.book = book
    this.player = { ...book.data.safe }
    if (this.player.y > 9) this.yaw = Math.PI
    this.facing = Math.PI - this.yaw
    this.updateWhale(0)
  }
  near(x: number, z: number, r: number, y?: number) {
    const p = this.player
    return square(p.x - x) + square(p.z - z) < r * r && (y === undefined || Math.abs(p.y - y) < 1.85)
  }
  get speed() {
    return Math.hypot(this.vx, this.vz)
  }
  get region() {
    return zone(this.player)
  }
  get underBell() {
    return this.phase >= 1 && this.phase <= 5.8
  }
  get liftActive() {
    return this.liftTime > 0
  }
  get steeringLift() {
    const trip = this.traversal
    return trip?.kind === 'lift' && trip.elapsed < trip.duration * branchLimit
  }
  get windFeather() {
    return this.traversal?.kind === 'lift' ? this.steeringLift : this.liftActive
  }
  get state() {
    return this.traversal?.kind || this.pose
  }
  see(x: number, z: number) {
    const p = this.player
    return (x - p.x) * Math.sin(this.yaw) - (z - p.z) * Math.cos(this.yaw) > 0.48 * distance(x, z, p.x, p.z)
  }
  say(text: string, id = 0) {
    this.message = text
    this.notice = 3.6
    this.discovery = id
  }
  discover(id: number, feedback = '') {
    const added = this.book.discover(id)
    if (added || feedback) this.say(feedback, added ? id : 0)
    if (added) this.sound('finding')
  }
  checkpoint(force = false) {
    const p = this.player
    if (!this.grounded || this.traversal || p.y < -3.1) return
    if (!force && distance(this.book.data.safe.x, this.book.data.safe.z, p.x, p.z) < 2.2) return
    if (
      [
        [0.48, 0],
        [-0.48, 0],
        [0, 0.48],
        [0, -0.48],
      ].some(([a, b]) => Math.abs(floors(p.x + a, p.z + b, p.y) - p.y) > 0.56)
    )
      return
    this.book.data.safe = { ...p }
    this.book.persist()
  }
  resetPosition(toStart = false) {
    this.footing.clear()
    this.player = { ...(toStart ? home : this.book.data.safe) }
    this.vx = this.vy = this.vz = 0
    this.grounded = true
    this.traversal = null
    this.gliding = this.sitting = this.scope = false
    this.pose = 'idle'
    this.pitch = -0.16
    this.yaw = this.player.y > 9 ? Math.PI : 0
    this.facing = Math.PI - this.yaw
    this.say(toStart ? '回到了风铃岬' : '风把你送回了安全的地方')
  }
  private updateWhale(dt: number) {
    const old = this.phase
    this.phase = (old + dt) % cycle
    const q = this.phase
    this.waterSpeed = mix(this.waterSpeed, flowAt(q), 1 - Math.exp(-dt * 5))
    this.waterDistance += Math.abs(this.waterSpeed) * dt * 1.8
    // On the low pass, the shadow reaches the bell first, then the pier.
    const a = ((q - 8) * Math.PI * 2) / cycle
    this.whale.x = 36 * Math.sin(a) - 4.6 * Math.cos(a) ** 4
    this.whale.z = 14 - 24 * Math.cos(a)
    this.whale.y =
      15 +
      1.8 * Math.sin(a * 2.0) +
      2 * Math.sin(a) +
      0.55 * Math.sin(this.t * 0.7) +
      6 * smooth(-8, -23, this.whale.x)
    this.whale.angle = -Math.atan2(24 * Math.sin(a), 36 * Math.cos(a))
    // First sight from the cape. Let the near shoulder lead and leave room for the flukes.
    const reveal = 1 - smooth(1.2, 6, this.t)
    this.whale.x = mix(this.whale.x, -10.55 + 1.58 * this.t, reveal)
    this.whale.z = mix(this.whale.z, -11 + 1.25 * this.t, reveal)
    this.whale.y = mix(this.whale.y, 15.75 + 0.26 * Math.sin(this.t), reveal)
    this.whale.angle = mix(this.whale.angle, -0.47 + 0.043 * this.t, reveal)
    this.passage.update(this, this.whale, dt, old > q)
    if (old < 7 && q >= 7) {
      this.liftTime = 24
      this.sound('whale')
      this.summoned = false
    }
    if (old > q) this.sound('whale')
    if (dt === 0 && q > 7 && q < 31) this.liftTime = 31 - q
  }
  private begin(kind: Traversal['kind'], b: Point, duration: number, wall?: Block) {
    this.traversal = { a: { ...this.player }, b, kind, duration, elapsed: 0, wall }
    this.gliding = this.grounded = false
    this.vx = this.vz = this.vy = 0
    this.pose = kind === 'return' ? 'glide' : kind
  }
  private traverse(dt: number, ix: number) {
    const route = this.traversal!,
      p = this.player
    route.elapsed += dt
    const { a, kind } = route,
      t = clamp(route.elapsed / route.duration, 0, 1)
    if (this.steeringLift) {
      if (ix > 0.42) route.b = sideDock
      if (ix < -0.42) route.b = dock
    }
    const b = route.b,
      flight = kind === 'lift' || kind === 'return'
    const u = smooth(kind === 'climb' ? 0.4 : 0, 1, t)
    const lift = kind === 'climb' ? smooth(0, 0.74, t) : smooth(0, 1, t)
    const arch = kind === 'vault' ? 1.4 : kind === 'climb' ? 0.36 : kind === 'lift' ? 2.0 : 1.2
    const x = mix(a.x, b.x, u)
    p.x = kind === 'lift' ? mix(p.x, x, clamp(dt * 12 + t ** 9, 0, 1)) : x
    // Curve the side gust around the tower's hanging lantern and below-deck struts.
    const arc = kind === 'lift' && b === sideDock ? 5.2 * Math.sin(t * Math.PI) : 0
    p.z = kind === 'lift' ? mix(p.z, mix(a.z, b.z, u) + arc, clamp(dt * 12 + t ** 9, 0, 1)) : mix(a.z, b.z, u)
    p.y = mix(a.y, b.y, lift) + Math.sin(t * Math.PI) * arch
    this.facing = Math.atan2(b.x - a.x, b.z - a.z)
    if (t === 1) {
      Object.assign(p, b)
      this.traversal = null
      this.grounded = true
      this.pose = 'land'
      this.landed = 0.16
      if (kind === 'lift' && b === sideDock) this.discover(12)
      else if (kind === 'lift') this.say('登上了倒悬灯塔 · 转身俯瞰白帆')
      if (flight) this.checkpoint(true)
    }
  }
  private attemptJump(ix: number, iz: number) {
    const p = this.player
    if (!this.grounded) {
      if (!this.gliding) {
        this.gliding = true
        this.sound('wind')
      }
      return
    }
    if (Math.hypot(ix, iz) > 0.3) {
      for (const b of blocks) {
        if (
          b.kind === 'wall' ||
          !inside(p.x + ix * 1.05, p.z + iz * 1.05, b, 0.14) ||
          p.y > b.base + b.h - 0.45
        )
          continue
        const vault = b.kind === 'vault'
        const z = vault
          ? b.z + Math.sign(iz) * 1.1
          : clamp(p.z + iz * 1.4, b.z - b.d / 2 + 0.45, b.z + b.d / 2 - 0.45)
        const x = vault ? p.x + ix * 1.3 : clamp(p.x + ix * 1.4, b.x - b.w / 2 + 0.45, b.x + b.w / 2 - 0.45)
        if (vault && Math.abs(iz) < 0.45) continue
        const y = vault ? floors(x, z, p.y) : b.base + b.h
        if (
          y < -4 ||
          blocks.some((c) => c !== b && inside(x, z, c, 0.3) && y + 1.55 > c.base && y < c.base + c.h)
        )
          continue
        this.begin(b.kind, { x, y, z }, vault ? 0.46 : 0.79, b)
        this.sound('jump')
        return
      }
    }
    this.grounded = false
    this.vy = 7.15
    this.sound('jump')
  }
  private move(dt: number, input: Input) {
    const k = input.keys,
      press = input.pressed
    const axis = (a: string, b: string) => Number(k.has(a)) - Number(k.has(b))
    if (!this.scope) {
      this.yaw += (axis('ArrowRight', 'ArrowLeft') * dt * Math.PI) / 1.6
      this.pitch = clamp(this.pitch + axis('ArrowUp', 'ArrowDown') * dt * 1.2, -1.36, 1.25)
    }
    let m = axis('KeyW', 'KeyS'),
      s = axis('KeyD', 'KeyA')
    const length = Math.max(1, Math.hypot(m, s))
    m /= length
    s /= length
    const ix = Math.sin(this.yaw) * m + Math.cos(this.yaw) * s,
      iz = -Math.cos(this.yaw) * m + Math.sin(this.yaw) * s
    if (this.traversal) {
      this.traverse(dt, ix)
      return
    }
    if (press.has('KeyX')) this.walk = !this.walk
    if (m || s || press.has('Space')) this.scope = this.sitting = false
    if (this.scope || this.sitting) {
      this.pose = this.sitting ? 'sit' : 'idle'
      this.vx = this.vz = 0
      return
    }
    if (press.has('Space')) this.pendingJump = 0.06
    if (this.pendingJump > 0) {
      this.attemptJump(ix, iz)
      this.pendingJump = 0
      if (this.traversal) return
    }
    const sprint = k.has('ShiftLeft') || k.has('ShiftRight')
    if (!k.has('Space')) this.gliding = false
    const speed = this.gliding ? 7.6 : sprint ? 8.6 : this.walk ? 2.25 : 4.6
    const gain = 1 - Math.exp(-(this.grounded ? 18 : 7) * dt)
    this.vx = mix(this.vx, ix * speed, gain)
    this.vz = mix(this.vz, iz * speed, gain)
    const p = this.player
    if (this.speed > 0.1) {
      const d = Math.atan2(this.vx, this.vz) - this.facing
      this.facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-18 * dt))
    }
    const obstacle = (x: number, z: number) => {
      if (blocks.some((b) => inside(x, z, b, 0.3) && p.y + 1.52 > b.base && p.y < b.base + b.h - 0.16))
        return true
      const roof = overheadDeck(x, z)
      if (p.y < roof - 0.49 && p.y > roof - 1.87) return true
      return floors(x, z, p.y) > p.y + 0.31
    }
    if (!obstacle(p.x + this.vx * dt, p.z)) p.x += this.vx * dt
    else this.vx = 0
    if (!obstacle(p.x, p.z + this.vz * dt)) p.z += this.vz * dt
    else this.vz = 0
    const floor = floors(p.x, p.z, p.y)
    const wasGround = this.grounded
    this.vy = Math.max(this.gliding ? -2.45 : -28, this.vy - 20.5 * dt)
    const ceiling = overheadDeck(p.x, p.z) - 1.89
    if (this.vy > 0 && p.y <= ceiling && p.y + this.vy * dt > ceiling) {
      p.y = ceiling
      this.vy = 0
    } else p.y += this.vy * dt
    this.grounded = this.vy <= 0 && p.y <= floor + (wasGround ? 0.23 : 0.001)
    if (this.grounded) {
      if (!wasGround && this.vy < -6) this.landed = 0.135
      p.y = floor
      this.vy = 0
      this.gliding = false
      this.pose =
        this.landed > 0
          ? 'land'
          : this.speed < 0.22
            ? 'idle'
            : this.speed > 6
              ? 'sprint'
              : this.speed < 3
                ? 'walk'
                : 'run'
    } else this.pose = this.gliding ? 'glide' : this.vy > 0 ? 'jump' : 'fall'
    if (p.y < -9) this.resetPosition()
    if (this.liftActive && this.near(currentStart.x, currentStart.z, 1.65, 1) && this.vy >= -4) {
      this.begin('lift', dock, 4.6)
      this.sound('wind')
    }
  }
  private clues(dt: number, interact: boolean) {
    const p = this.player
    const near = (x: number, z: number, r: number, y: number) => this.near(x, z, r, y)
    this.action = ''
    this.hint = ''
    this.remark = ''
    if (this.traversal) {
      if (this.steeringLift)
        this.remark =
          this.traversal.b === sideDock ? '乘上侧风 · 向西可回到主气流' : '乘着逆雨上升 · 向东追随羽毛'
      return
    }
    const prompt = (txt: string, act: () => void) => {
      if (!this.grounded) return
      this.action = txt
      if (interact) {
        this.vx = this.vz = 0
        act()
      }
    }
    if (near(-18, -6, 3.3, 3)) {
      prompt(this.underBell ? '敲响悬钟' : '敲钟召鲸', () => {
        this.bell = 3
        if (this.underBell) {
          this.halo = 6
          this.discover(16, '钟声隐去，金色波纹在海面荡开')
        } else {
          this.sound('bell')
          this.phase = cycle - 0.8
          this.passage.summon(this.whale)
          this.summoned = true
          this.discover(3, this.liftActive ? '鲸歌从西边传来，逆雨正在升起' : '鲸歌从西边传来，逆雨即将升起')
        }
      })
    } else if (near(-1.65, -17, 2.6, 1)) {
      prompt(this.scope ? '放下望远镜' : '使用望远镜', () => {
        this.scope = !this.scope
        this.watched = 0
      })
    } else if (near(20, 6, 2.6, -3)) {
      prompt(this.cabin ? '合上舱门' : '推开暗舱', () => {
        this.cabin = !this.cabin
        if (this.cabin) this.discover(14)
      })
    } else if (near(34, -11, 3, 2.1) && p.y > 1.8) {
      prompt(this.sitting ? '起身' : '坐下观云', () => {
        this.sitting = !this.sitting
        if (this.sitting) this.discover(15)
      })
    } else if (near(14, -19, 1.75, 16) && p.y > 15.6) {
      prompt('乘回程气流', () => this.begin('return', { x: 8, y: 0, z: 4 }, 4.3))
    }
    if (this.scope) {
      this.watched += dt
      if (this.watched > 0.75) this.discover(5)
      return
    }
    if (!this.action) {
      if (near(-18, 3.3, 2.3, 3)) this.hint = '向前 + 空格  翻越'
      else if (near(-9, 3.4, 3.9, 1.5) || near(34, -11, 4, 0)) this.hint = '贴近岩沿 + 空格  攀爬'
      else if (near(17, 4.5, 2.3, 0)) this.hint = '向南沿木阶走下栈桥'
      else if (p.y > 13 && this.grounded) this.hint = '跃出后再按住空格滑翔'
      else if (near(1, -17, 6, 1))
        this.hint = this.liftActive ? '走入逆雨，乘风升空' : '等候鲸影，或到钟楼敲钟'
      else if (!this.grounded && !this.gliding) this.hint = '再次按住空格  滑翔'
    }
    if (near(0, 15, 2.35, 0)) {
      if (this.book.data.doubleShadow && this.companion <= 0) {
        this.companion = 19
        this.discover(18)
        this.sound('whale')
      } else if (this.phase >= 4 && this.phase < 13) this.discover(1)
    }
    if (near(-18, 1.4, 1.95, 3) && p.z < 2.9) this.discover(2)
    if (near(-7, -3.5, 2.3, 1)) this.discover(4)
    if (near(0, -11.8, 2.6, -2.45) && this.pitch > -0.06) this.discover(6)
    if (near(19, 1.75, 3.1, 0) && p.z < 3.25 && this.see(19, -2)) this.discover(7)
    if (near(31, -2, 2.45, 0)) this.discover(8)
    if (near(34, -6, 2.7, 0) && this.speed < 0.38) {
      this.linger += dt
      if (this.linger > 1.25) this.discover(9)
      if (this.linger > 2.75) {
        if (!this.book.data.doubleShadow) {
          this.book.data.doubleShadow = true
          this.book.persist()
          this.say('两道鲸影游向了风铃岬的水洼')
        }
        this.tide = 3
      }
    } else this.linger = 0
    if (near(-20, -8, 1.95, 3) && this.see(14, -23)) this.discover(10)
    if (near(-9, 3.4, 2.15, 3.45) && p.y > 3.1 && this.grounded) this.discover(11)
    if (near(15, -19.4, 2.9, 16) && this.see(19, 1) && this.pitch < -0.15) this.discover(13)
    if (this.gliding && near(16, -11, 5.3, 12.3)) {
      this.glimpse = 3.8
      this.discover(17)
    }
    if (this.summoned && !this.action) this.remark = '沿花坡前往观鲸台'
  }
  step(dt: number, input: Input) {
    this.t += dt
    for (const name of [
      'bell',
      'halo',
      'tide',
      'companion',
      'glimpse',
      'liftTime',
      'notice',
      'landed',
    ] as const)
      this[name] = Math.max(0, this[name] - dt)
    this.updateWhale(dt)
    const { x, z } = this.player
    const airborne = !this.grounded,
      fallSpeed = -this.vy
    this.move(dt, input)
    this.footing.update(this, dt)
    const pace =
      this.grounded && dt > 0
        ? Math.min(this.speed, Math.hypot(this.player.x - x, this.player.z - z) / dt)
        : 0
    const strike = this.gait.update(
      dt,
      pace,
      this.facing,
      airborne && this.grounded ? fallSpeed : 0,
      this.footing.active ? this.footing.phase : undefined,
    )
    if (strike) this.sound('step')
    this.clues(dt, input.pressed.has('KeyE'))
    if (this.t - this.saved > 1.75) {
      this.checkpoint()
      this.saved = this.t
    }
  }
}
