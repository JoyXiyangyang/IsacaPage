import * as THREE from 'three'
import { lookout, boardwalk, sails, pennant } from './landmarks/harbor.ts'
import { lighthouse } from './landmarks/lighthouse.ts'
import { belfry, village } from './landmarks/village.ts'
import { detailPair, v } from './landmarks/batch'
import { paint, breeze } from './landmarks/paint.ts'

export function createLandmarks(scene: THREE.Scene) {
  const { booth, casting, handle } = belfry()
  const { flag, wave } = pennant()
  scene.add(
    ...village(paint),
    paint(booth, 'upright'),
    casting,
    handle,
    detailPair(paint(lookout(), 'east'), paint(lookout(false), 'east'), v(0, 1.8, -13), 21),
    flag,
    detailPair(paint(boardwalk(), 'north'), paint(boardwalk(false), 'north'), v(19, 1, 3), 23),
    paint(sails(), 'upright'),
    paint(lighthouse()),
  )

  const bellGrip = new THREE.Vector3()
  let lastRing = -10,
    previous = 0,
    previousHalo = 0
  return {
    bellGrip,
    update(time: number, bell: number, halo = 0, gust = 0, whaleX = 0) {
      breeze.value.set(time, whaleX, gust)
      wave(time, gust)
      if (bell > previous || halo > previousHalo) lastRing = time
      previous = bell
      previousHalo = halo
      const delta = Math.max(0, time - lastRing)
      const impulse = Math.pow(Math.max(0, 1 - delta / 3), 1.5)
      const swing = Math.sin(delta * 7.82) * impulse
      const held = Math.min(1, delta * 2.8, halo / 0.85)
      casting.rotation.x = 0.51 * swing * (1 - held) + 0.42 * held
      handle.rotation.x = 0.073 * Math.sin(time * 1.8) + 0.12 * swing
      handle.position.y = casting.position.y - 3.17 * Math.cos(casting.rotation.x)
      handle.position.z = casting.position.z - 3.17 * Math.sin(casting.rotation.x)
      if (bell > 2.18) handle.localToWorld(bellGrip.set(-0.23, -2.13, 1.1))
    },
  }
}
