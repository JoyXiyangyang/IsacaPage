// Time in seconds, shared by the sky, wake, surf and whale animation.
export const cycle = 44
export const falls = { x: 27.3, y: 4.55, z: -4.8 }
export const eclipseAt = (phase: number) => Math.exp(-(((phase - 8.7) / 1.7) ** 2))
export const breathAt = (phase: number) => Math.exp(-(((phase - 7.65) / 0.95) ** 2))
// A short slack tide at both turns. Integrate the velocity in simulation
// time so a bell summons never teleports individual water drops.
export function flowAt(phase: number) {
  const v = Math.sin(((phase - 2) * Math.PI * 2) / cycle)
  return Math.tanh(4 * v) * Math.min(1, Math.abs(v) * 5)
}
export function panAt(dx: number, dz: number, yaw: number) {
  return (Math.cos(yaw) * dx + Math.sin(yaw) * dz) / Math.max(1, Math.hypot(dx, dz))
}
