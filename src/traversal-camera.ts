import { blocks, clamp, mix, smooth } from './terrain.ts'

const ledges = blocks.filter((o) => o.kind !== 'wall')

// Keep the player's look direction as input. Only the rendered camera moves.
// Look down over a ledge when backing onto it, and shoulder away from the
// eaves on the narrow side of the village lane before starting a vault.
export function traversalFraming(x: number, y: number, z: number, yaw: number, pitch: number) {
  const dx = -Math.sin(yaw),
    dz = Math.cos(yaw)
  let weight = 0,
    shoulder = 0,
    elevation = -pitch
  for (const o of ledges) {
    const u = x - o.x,
      v = z - o.z
    const gap = Math.max(0, Math.abs(u) - o.w / 2, Math.abs(v) - o.d / 2)
    const influence = smooth(5.1, 2.7, gap) * smooth(3, 1.6, y - o.base - o.h)
    if (!influence) continue
    weight = Math.max(weight, influence)
    if (o.kind === 'vault') {
      const lane = smooth(0.28, 0.92, dz) * influence
      shoulder = lane * clamp((x + 19.12) * 0.23, -0.23, 0.42)
      elevation = Math.max(elevation, mix(-pitch, 0.32, influence * smooth(1.1, 0.25, pitch)))
    } else {
      // The near lip must clear the chest, not just the camera pivot.
      const toward = -(u * dx + v * dz) / Math.max(0.01, Math.hypot(u, v))
      const rise = Math.max(0, o.base + o.h + 0.19 - (y + 0.99))
      const angle = Math.min(1.12, Math.atan2(rise, Math.max(0.47, gap - 0.1)))
      elevation = Math.max(elevation, mix(-pitch, angle + 0.09, influence * smooth(0, 0.62, toward)))
    }
  }
  // Shift the pivot past the near jamb instead of rotating the player's
  // heading through a large arc when approaching the tide pool.
  const mouth =
    smooth(31.7, 34, x) *
    smooth(36.5, 34.4, x) *
    smooth(-3.7, -5.25, z) *
    smooth(0.4, 0.96, dz)
  const pool = mouth * smooth(-9.5, -6.9, z)
  // Preserve the existing close-up when the player deliberately looks
  // down at the fish. Return to the shoulder view before the climb.
  const inspect = pool * smooth(-7.2, -5.8, z) * smooth(-0.55, -0.98, pitch)
  shoulder += 0.38 * pool
  weight = Math.max(weight, pool) * (1 - inspect)
  return {
    weight,
    yaw: yaw + shoulder * (1 - inspect),
    pitch: -elevation,
    offset: -1.12 * pool * (1 - inspect),
    // Keep the camera under the curved roof until the climber has
    // cleared the lip, even after the shoulder is back in the center.
    roof: mouth * smooth(-11.1, -8.4, z),
  }
}
