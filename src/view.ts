import * as T from 'three'
import { createTraveler, createWhale } from './actors'
import { createCove } from './cove'
import { oceanLight } from './sunlight'
import { ambience } from './atmosphere'
import { createLandmarks } from './landmarks'
import { overheadDeck, pierHeight, blocks, inside, natural, floors, clamp, mix, smooth } from './terrain'
import type { Exploration } from './simulation'
import { traversalFraming } from './traversal-camera'

export function createView(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  // Simulation and caster poses update at 60 Hz. A camera-only redraw receives
  // the same world-space sun map without drawing the whole bay a second time.
  renderer.shadowMap.autoUpdate = false
  let shadowTime = -1
  let lastPose = '',
    dirty = true,
    submissions = 0
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(59, 1, 0.07, 340)
  const air = ambience(scene),
    cove = createCove(scene),
    landmarks = createLandmarks(scene)
  const hero = createTraveler(),
    whale = createWhale(),
    calf = createWhale(true)
  scene.add(hero.root, whale.root, calf.root)
  if (whale.water) scene.add(whale.water.layer)
  calf.root.scale.setScalar(0.35)
  const blob = new T.Mesh(
    new T.PlaneGeometry(1.7, 1.36),
    new T.ShaderMaterial({
      uniforms: { darkness: { value: 0.65 } },
      vertexShader:
        'varying vec2 shadowUV; void main(){shadowUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 shadowUV;uniform float darkness;void main(){gl_FragColor=vec4(.027,.044,.115,darkness*(1.-smoothstep(.02,.5,length(shadowUV-.5))));}',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  )
  blob.rotation.x = -Math.PI / 2
  scene.add(blob)
  const contacts = [-1, 1].map(() => {
    const m = new T.Mesh(blob.geometry, blob.material.clone())
    m.rotation.x = -Math.PI / 2
    m.material.uniforms.darkness.value = 0.84
    scene.add(m)
    return m
  })
  const sunlight = oceanLight(scene)
  const cliffSectors = scene.children.filter((o): o is T.Mesh => o instanceof T.Mesh && o.name === '海崖')
  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let wide = true,
    vistaBlend = 1
  let bank = 0,
    zoom = 5.45,
    low = false,
    previous = 0,
    bodyHeight = 0,
    liftAngle = 0,
    railLift = 0
  const dir = new T.Vector3(),
    anchor = new T.Vector3()
  function resize() {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio) * (low ? 0.8 : 1))
    renderer.setSize(w, h, false)
    dirty = true
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  function clearance(intended: number, tight: number) {
    for (let d = 0.28; d <= intended; d += 0.16) {
      const a = anchor.x + dir.x * d,
        b = anchor.z + dir.z * d,
        h = anchor.y + dir.y * d
      const land = natural(a, b)
      const ground = land.edge <= 0 && h < land.height + 0.19
      const deck = Math.abs(h - overheadDeck(a, b) + 0.22) < 0.44
      const cave = a > 27 && a < 37 && b < -0.25 && b > -4.95 && (h > 3.45 || Math.abs(a - 31.5) > 2)
      const chart =
        a > -2.9 && a < -0.83 && b < -9.9 && b > -13.1 && h > pierHeight(b) + 0.8 && h < pierHeight(b) + 3.9
      // Leave the pivot room to move away from a close wall. Still sweep
      // the full camera footprint at the far end of the boom.
      const relief = tight * smooth(3.2, 0.3, d)
      if (
        ground ||
        deck ||
        cave ||
        chart ||
        blocks.some((o) => {
          const pad = o.kind === 'wall' && o.w > 4 && h > o.base + 2.22 ? 0.92 : 0.27
          return inside(a, b, o, mix(pad, 0.08, relief)) && h > o.base - 0.12 && h < o.base + o.h + 0.2
        })
      )
        return Math.max(0.42, d - 0.18)
    }
    return intended
  }
  function orbit(yaw: number, pitch: number) {
    const cos = Math.cos(pitch)
    dir.set(-Math.sin(yaw) * cos, -Math.sin(pitch) + 0.4 * railLift, Math.cos(yaw) * cos)
  }
  function aim(s: Exploration, dt: number) {
    const { x, y, z } = s.player
    if (s.scope) {
      const offset = new T.Vector3(3, -4, 0)
      const target = whale.root.localToWorld(offset)
      camera.position.copy(whale.root.localToWorld(new T.Vector3(2, -10, 4)))
      camera.lookAt(target)
      camera.fov = 32
      camera.updateProjectionMatrix()
      return
    }
    // The starting headland has room for a wider, over-the-shoulder framing.
    const open =
      (1 - smooth(1.5, 11, Math.hypot(x, z - 19))) *
      smooth(0.32, 0.98, Math.cos(s.yaw)) *
      (1 - smooth(0.3, 0.65, Math.abs(s.pitch)))
    vistaBlend = mix(vistaBlend, Number(wide), 1 - Math.exp(-dt * 6))
    const vista = open * vistaBlend
    const lookout =
      smooth(3.2, 1.1, Math.hypot(x - 15, z + 19.4)) *
      smooth(1, 0.12, Math.abs(y - 16)) *
      smooth(0.76, 0.984, -Math.cos(s.yaw)) *
      smooth(0.14, 0.47, -s.pitch)
    const flight = s.pose === 'glide' || s.pose === 'lift'
    const lateral = s.vx * Math.cos(s.yaw) + s.vz * Math.sin(s.yaw)
    bank = mix(
      bank,
      motion.matches || !flight ? 0 : clamp(-lateral * 0.008, -0.045, 0.045),
      1 - Math.exp(-dt * 5),
    )
    const fov =
      59 +
      open * 3 +
      vista * 4.8 +
      (motion.matches ? 0 : flight ? 6 : Math.max(5 * s.passage.swell, Math.max(0, s.speed - 5) * 1.25)) -
      lookout * 12
    if (Math.abs(fov - camera.fov) > 0.06) {
      camera.fov = mix(camera.fov, fov, Math.min(1, dt * 7))
      camera.updateProjectionMatrix()
    }
    const framing = traversalFraming(x, y, z, s.yaw, s.pitch)
    const liftTarget = s.pitch - framing.pitch
    liftAngle = Math.max(liftTarget, mix(liftAngle, liftTarget, 1 - Math.exp(-7 * dt)))
    framing.pitch = Math.max(-1.48, s.pitch - liftAngle)
    const intended = s.pose === 'glide' || s.pose === 'lift' ? 6.95 : 5.45 + open * 0.84 + vista * 1.02
    // Move the boom inward before hitting walls, roofs or the underside of a deck.
    const targetY = s.footing.active ? s.footing.height : y
    bodyHeight =
      !s.grounded || Math.abs(bodyHeight - targetY) > 0.45
        ? targetY
        : mix(bodyHeight, targetY, 1 - Math.exp(-dt * (s.footing.active ? 21 : 14)))
    anchor.set(
      x + open * 1.72 + vista * 1.19 + framing.offset,
      bodyHeight + (s.sitting ? 1.08 : 1.55) + open * 0.62 + vista * 0.45,
      z,
    )
    // Shoulder the camera past the chart canopy, leaving the telescope and whale in frame.
    anchor.x +=
      1.62 *
      smooth(-10, -15, z) *
      smooth(-22, -19, z) *
      smooth(-0.1, -0.9, x) *
      smooth(-3.7, -2.3, x) *
      smooth(0.45, 0.94, Math.cos(s.yaw)) *
      smooth(2.5, 0.8, Math.abs(y - 1))
    // Look over the lower rope instead of hiding the head behind a foreground rail.
    const overBridge = x > 10 && x < 29 && z >= 1 && z <= 5 && Math.abs(y - overheadDeck(x, z)) < 1.4
    railLift = mix(
      railLift,
      overBridge ? Math.abs(Math.cos(s.yaw) * Math.cos(s.pitch)) : 0,
      1 - Math.exp(-6 * dt),
    )
    let { yaw, pitch } = framing
    // Keep the sightline outside the first mast as the deck rises into view.
    // Ease off as the player turns away. Input yaw stays independent.
    const approach =
      smooth(11.1, 9, y) *
      smooth(11, 14, x) *
      smooth(17.2, 15.1, x) *
      smooth(1.05, 2.3, z) *
      smooth(6, 3.2, z) *
      smooth(0.28, 0.86, -Math.cos(yaw))
    if (approach) {
      const clearAngle = Math.atan2(Math.max(0, x - 13.38), Math.max(0.8, z - 1))
      const bearing = Math.atan2(Math.sin(yaw), -Math.cos(yaw))
      yaw -= approach * smooth(-1, -0.12, bearing) * Math.max(0, clearAngle - 0.69 * bearing)
    }
    orbit(yaw, pitch)
    const boom = mix(intended, 3.12, framing.roof)
    let available = clearance(boom, framing.weight)
    // Probe only on a blocked traversal. The normal chase camera costs one sweep.
    if (framing.weight > 0.4 && available < 2.85) {
      for (const [turn, down] of [
        [0, 0.72],
        [0, 1.13],
        [0.42, 0.52],
        [-0.42, 0.52],
        [0.86, 0.6],
        [-0.86, 0.6],
        [0, 1.47],
      ]) {
        const trial = Math.min(-down, framing.pitch)
        orbit(framing.yaw + turn, trial)
        const distance = clearance(boom, framing.weight)
        if (distance > available) {
          yaw = framing.yaw + turn
          pitch = trial
          available = distance
          if (distance >= 2.85) break
        }
      }
      orbit(yaw, pitch)
    }
    zoom = Math.min(available, Math.max(2.6 * framing.weight, mix(zoom, available, 1 - Math.exp(-6 * dt))))
    camera.position.copy(anchor).addScaledVector(dir, zoom * smooth(0.85, 2, zoom))
    const tilt = clamp((zoom - 1.2) * 0.029, 0, 0.13)
    const skyward = motion.matches
      ? 0
      : s.passage.swell *
        0.145 *
        smooth(0.32, 0.93, Math.cos(s.yaw)) *
        (1 - smooth(0.19, 0.58, Math.abs(s.pitch)))
    camera.rotation.set(
      pitch + tilt + 0.069 * open - vista * 0.015 + skyward - 0.34 * railLift,
      -yaw + 0.09 * open - vista * 0.062,
      bank,
      'YXZ',
    )
    if (lookout > 0) {
      // Lean over the open railing. Preserve user offsets, including pitch.
      camera.position.lerp(anchor.set(x, y + 1.63, z + 1.15), lookout)
      camera.rotation.y += lookout * 0.285
      camera.rotation.x -= lookout * tilt
    }
    hero.root.visible = zoom >= 2 && lookout < 0.52
  }
  function draw(s: Exploration) {
    // A 120 Hz monitor often asks for the same 60 Hz state twice. Preserve
    // the composited frame in that case. Mouse movement and resizing can
    // still update the view between simulation steps.
    const pose = [s.player.x, s.player.y, s.player.z, s.yaw, s.pitch, s.facing, s.scope, motion.matches].join(
      ',',
    )
    if (!dirty && previous === s.t && pose === lastPose) return
    lastPose = pose
    dirty = false
    const dt = clamp(s.t - previous, 0, 0.1)
    previous = s.t
    const p = s.player,
      w = s.whale
    hero.root.visible = !s.scope
    const stair = s.footing.active ? s.footing : undefined
    const rootY = stair?.height ?? p.y
    hero.root.position.set(p.x, rootY + 0.012, p.z)
    landmarks.update(s.t, s.bell, s.halo, s.passage.swell, w.x)
    hero.root.rotation.y = s.facing
    const cos = Math.cos(s.facing),
      sin = Math.sin(s.facing)
    const ground = (side: number, forward: number) => {
      const dy = floors(p.x + cos * side + sin * forward, p.z - sin * side + cos * forward, p.y) - rootY
      return Math.abs(dy) < 0.29 ? dy : 0
    }
    hero.update(
      s.t,
      s.speed,
      s.pose,
      s.vy,
      Math.max(s.passage.shade, Math.exp(-(((s.phase - 8.7) / 2.8) ** 2))),
      s.grounded ? ground : undefined,
      stair,
      s.traversal,
      s.gait,
      s.bell,
      landmarks.bellGrip,
    )
    const floor = floors(p.x, p.z, p.y)
    blob.visible = floor > -5 && p.y - floor < 3 && !stair
    for (let i = 0; i < 2; i++) {
      const m = contacts[i],
        foot = stair?.feet[i]
      m.visible = !!foot?.planted
      if (m.visible && foot) {
        m.position.set(foot.x + sin * 0.04, foot.y + 0.008, foot.z + cos * 0.04)
        m.scale.set(stair?.wood ? 0.2 : 0.16, stair?.wood ? 0.176 : 0.283, 1)
      }
    }
    blob.position.set(p.x, floor + 0.055, p.z)
    blob.material.uniforms.darkness.value = 0.67 * clamp(1 - (p.y - floor) * 0.38, 0, 1)
    whale.root.position.set(w.x, w.y, w.z)
    whale.root.rotation.set(s.passage.roll, w.angle, s.passage.pitch, 'YZX')
    whale.update(s.t, s.phase, s.passage, s.scope)
    calf.root.visible = s.companion > 0
    if (calf.root.visible) {
      const f = 19 - s.companion,
        u = Math.min(1, f * 0.36)
      calf.root.position.set(
        mix(w.x, 13 * Math.sin(f * 0.49), u),
        mix(w.y - 3, 7 + Math.sin(f * 1.32), u),
        mix(w.z, 6 + 9 * Math.cos(f * 0.49), u),
      )
      calf.root.rotation.y = f * 0.49
      calf.update(s.t * 1.3)
    }
    air(s)
    sunlight(s)
    cove(s, dt)
    aim(s, dt)
    // Tall, narrow cliff bounding spheres reach far above the horizon.
    // The sector AABBs are already in world coordinates.
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const sector of cliffSectors) sector.visible = frustum.intersectsBox(sector.geometry.boundingBox!)
    if (!low && shadowTime !== s.t) {
      renderer.shadowMap.needsUpdate = true
      shadowTime = s.t
    }
    renderer.render(scene, camera)
    submissions++
  }
  return {
    draw,
    renderer,
    resize,
    get submissions() {
      return submissions
    },
    get framing() {
      const project = (node: T.Object3D) => {
        const v = node.getWorldPosition(new T.Vector3()).project(camera)
        return [(v.x + 1) / 2, (1 - v.y) / 2]
      }
      return {
        distance: zoom,
        visible: hero.root.visible,
        head: project(hero.face),
        body: project(hero.torso),
      }
    },
    setWide(value: boolean) {
      dirty = true
      wide = value
    },
    setLow(value: boolean) {
      low = value
      renderer.shadowMap.enabled = !low
      shadowTime = -1
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) obj.material.needsUpdate = true
      })
      resize()
    },
  }
}
