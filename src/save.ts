import { home, floors, overheadDeck, blocks, inside, type Point } from './terrain.ts'

export const key = 'ocean-above:fieldbook:v1'
export type Save = {
  version: 1
  terrain?: 2
  ids: number[]
  doubleShadow: boolean
  safe: Point
  muted: boolean
}
type StorageIO = Pick<Storage, 'getItem' | 'setItem'>
function valid(p: Point, legacy = false) {
  return (
    p &&
    [p.x, p.y, p.z].every(Number.isFinite) &&
    Math.abs(p.y - floors(p.x, p.z, p.y, legacy)) < 0.35 &&
    p.y >= -3.2 &&
    !blocks.some((b) => inside(p.x, p.z, b, 0.3) && p.y < b.base + b.h - 0.1 && p.y + 1.6 > b.base)
  )
}
export function createSave(storage: () => StorageIO = () => window.localStorage) {
  const data: Save = { version: 1, terrain: 2, ids: [], doubleShadow: false, safe: { ...home }, muted: false }
  let corrupt = false,
    problem = ''
  const formatProblem = '旧手记无法读取，原记录已保留。本次探索将临时保存。'
  const writeProblem = '暂时无法保存，离开网页后可能丢失本次进度。'
  try {
    const raw = storage().getItem(key)
    if (raw !== null) {
      try {
        const old = JSON.parse(raw) as Save
        if (
          old.version !== 1 ||
          !Array.isArray(old.ids) ||
          old.ids.some((id) => !Number.isInteger(id) || id < 1 || id > 18)
        )
          throw new Error('format')
        data.ids = [...new Set(old.ids)]
        data.doubleShadow = old.doubleShadow === true
        data.muted = old.muted === true
        const p = old.safe
        if (old.terrain === 2) {
          if (valid(p)) data.safe = { ...p }
        } else if (valid(p, true)) {
          // Resolve the legacy surface before lifting the point. The two decks
          // both have walkable space below them at identical x/z coordinates.
          const deck = overheadDeck(p.x, p.z)
          const hint = Number.isFinite(deck) && p.y >= -0.35 ? deck : p.y
          const mapped = { x: p.x, z: p.z, y: floors(p.x, p.z, hint) }
          if (valid(mapped)) data.safe = mapped
        }
      } catch {
        corrupt = true
        problem = formatProblem
      }
    }
  } catch {
    problem = writeProblem
  }
  function persist() {
    if (corrupt) return
    try {
      storage().setItem(key, JSON.stringify(data))
      problem = ''
    } catch {
      problem = writeProblem
    }
  }
  return {
    data,
    persist,
    get problem() {
      return problem
    },
    discover(id: number) {
      if (data.ids.includes(id)) return false
      data.ids.push(id)
      persist()
      return true
    },
  }
}
export type Logbook = ReturnType<typeof createSave>
