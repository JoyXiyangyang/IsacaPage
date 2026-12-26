import { clamp, mix, smooth } from './terrain.ts'

/** One gait clock at the fixed physics rate. Distances are in metres. */
export function strideAt(speed: number) {
  const pace = Math.sqrt(Math.min(1, speed / 8))
  const period = mix(0.87, 0.43, pace)
  // Shorten the support interval rather than clamping the speed of the boot.
  const support = Math.min(mix(0.63, 0.24, pace), 0.574 / Math.max(0.001, speed * period))
  return { period, support, length: speed * period * support }
}

export class GroundGait {
  phase = 0
  brake = 0
  impact = 0
  speed = 0
  bearing = 0
  private lastSpeed = 0
  private lastAngle = 0

  update(dt: number, speed: number, heading: number, landingSpeed: number, stairPhase?: number) {
    const deceleration = this.lastSpeed - speed
    const turn = Math.sin(heading - this.lastAngle)
    this.brake = Math.max(this.brake * Math.exp(-dt * 10), smooth(0.14, 1.45, deceleration))
    this.bearing = mix(this.bearing, clamp(turn * 3, -1, 1), 1 - Math.exp(-dt * 14))
    this.impact = Math.max(0, this.impact - dt * 4.5, smooth(1, 12, landingSpeed))
    this.lastSpeed = this.speed = speed
    this.lastAngle = heading
    if (stairPhase !== undefined) {
      this.phase = stairPhase
      return false
    }
    if (speed < 0.22) return false
    const { period } = strideAt(speed)
    const next = this.phase + dt / period
    const heelStrike = Math.floor(next * 2) !== Math.floor(this.phase * 2)
    this.phase = next % 1
    return heelStrike
  }
}
