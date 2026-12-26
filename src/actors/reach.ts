import * as T from 'three'
import type { Traversal } from '../simulation'
import { smooth, clamp, mix } from '../terrain.ts'

type Arm = { arm: T.Object3D; forearm: T.Object3D; s: number }
const upperAxis = new T.Vector3(0, -1, 0)
const palm = new T.Vector3(0, -0.266, 0.01)
const lowerAxis = palm.clone().normalize()
const local = new T.Vector3(),
  pole = new T.Vector3(),
  elbow = new T.Vector3()
const upperQ = new T.Quaternion(),
  lowerQ = new T.Quaternion(),
  inverse = new T.Quaternion()

// Solve in chest space. Keep the elbow to the outside of the rib cage.
// Distances outside the chain's reach blend out instead of scaling a bone.
export function plantHand(torso: T.Object3D, side: Arm, point: T.Vector3, weight: number) {
  const { arm, forearm, s } = side
  local.copy(point).applyMatrix4(torsoInverse.copy(torso.matrixWorld).invert()).sub(arm.position)
  const distance = local.length()
  weight *= smooth(0.65, 0.525, distance)
  if (weight <= 0 || distance < 0.02) return
  const a = forearm.position.length(),
    b = palm.length(),
    d = Math.min(distance, a + b - 0.002)
  const along = (d * d + a * a - b * b) / (2 * d)
  local.multiplyScalar(1 / distance)
  pole.set(s * 0.8, -0.58, -0.58)
  pole.addScaledVector(local, -local.dot(pole)).normalize()
  elbow
    .copy(local)
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
  upperQ.setFromUnitVectors(upperAxis, pole.copy(elbow).normalize())
  lowerQ.setFromUnitVectors(
    lowerAxis,
    local.multiplyScalar(d).sub(elbow).applyQuaternion(inverse.copy(upperQ).invert()).normalize(),
  )
  arm.quaternion.slerp(upperQ, weight)
  forearm.quaternion.slerp(lowerQ, weight)
}
const torsoInverse = new T.Matrix4()
const hold = new T.Vector3(),
  shift = new T.Vector3()

export function reachStone(
  root: T.Group,
  hips: T.Group,
  torso: T.Object3D,
  sides: Arm[],
  route: Traversal,
  t: number,
) {
  const wall = route.wall!
  const climb = route.kind === 'climb'
  const side = Math.sign(route.a.z - wall.z)
  // Match the overhanging cap in cove.ts, including its width and thickness.
  const lip = wall.z + side * (wall.d + 0.19) * 0.5
  const top = wall.base + wall.h + 0.01
  const gripX = clamp(
    mix(route.a.x, route.b.x, 0.18),
    wall.x - wall.w * 0.5 + 0.31,
    wall.x + wall.w * 0.5 - 0.31,
  )
  if (climb) {
    const push = smooth(0.17, 0.51, t)
    const contact = smooth(0.015, 0.238, t) * (1 - smooth(0.49, 0.785, t))
    shift.set(gripX, top - 0.54 + 0.53 * push, lip + side * (0.53 - 0.12 * push)).sub(root.position)
    shift.applyAxisAngle(root.up, -root.rotation.y)
    hips.position.x = shift.x * contact
    hips.position.z = shift.z * contact
    hips.position.y = mix(hips.position.y, clamp(shift.y, 0.36, 1.03), contact)
  }
  torso.updateWorldMatrix(true, false)
  for (const link of sides) {
    const grip = climb
      ? smooth(0.055, 0.235, t) * (1 - smooth(0.43, 0.61, t))
      : link.s === 1
        ? smooth(0, 0.07, t) * (1 - smooth(0.21, 0.45, t))
        : 0
    if (grip <= 0) continue
    hold.set(gripX + link.s * 0.306 * -side, top + 0.051, lip - side * 0.022)
    plantHand(torso, link, hold, grip)
  }
}
