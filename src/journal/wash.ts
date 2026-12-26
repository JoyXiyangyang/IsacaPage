// A single, softly displaced pen layer keeps the ink lively at all page sizes.
// SVGs share these IDs because only the currently open page is mounted.
export const ink = '#234e56', dark = '#143f50', cream = '#fff8df', gold = '#e9af50'
export const rust = '#ac5235', verdigris = '#45837e', ochre = '#906333'
export const aqua = '#79bbba', moss = '#78976c', transparent = 'none'
export const sea = 'url(#wj-sea)', sky = 'url(#wj-sky)', brass = 'url(#wj-brass)'
export const coral = 'url(#wj-coral)', blue = 'url(#wj-blue)', stone = 'url(#wj-stone)'
export const glow = 'url(#wj-glow)', shade = 'url(#wj-shade)'

export const repeat = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
export const group = (transform: string, content: string, alpha = 1) =>
  `<g transform="${transform}" opacity="${alpha}">${content}</g>`
export const at = (x: number, y: number, scale: number, content: string, angle = 0, alpha = 1) =>
  group(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`, content, alpha)
export const path = (d: string, fill = transparent, stroke = ink, weight = 1.6, alpha = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}" opacity="${alpha}"/>`
export const mark = (d: string, color = ink, weight = 1.3, alpha = 1) =>
  path(d, transparent, color, weight, alpha)
export const wash = (d: string, color: string, alpha = 1) => path(d, color, transparent, 0, alpha)
export const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, stroke = transparent, weight = 1.3, alpha = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}" opacity="${alpha}"/>`
export const dot = (x: number, y: number, r: number, color = ink, alpha = 1) => ellipse(x, y, r, r, color, transparent, 0, alpha)
export const glint = (x: number, y: number, scale = 1, color = cream) => at(x, y, scale,
  wash('M0-9Q1-1 6 0Q1 1 0 9Q-1 1-6 0Q-1-1 0-9Z', color))
export const bubble = (x: number, y: number, r: number) =>
  dot(x, y, r, cream, .24) + ellipse(x, y, r, r, transparent, ink, .95, .5) +
  dot(x - r * .27, y - r * .38, r * .24, cream)
export const ripples = (x: number, y: number, scale = 1, color = cream) => at(x, y, scale,
  mark('M-65-5Q-37-11 19-8M-41-3Q-72 2-38 5Q-17 7 6 5M-62 4Q-43 12 14 10Q56 8 63 3M44-5Q60-2 19 3M67-2L84-2M-40 12L-60 12', color, 1.8, .9))
export const gull = (x: number, y: number, scale: number, angle = 0, color = ink) => at(x, y, scale,
  path('M-12-4Q-6-6 0 0Q5-6 14-5Q5-4 0 3Q-4-4-12-4Z', color, color, .7), angle)
export const hatched = (x: number, y: number, n: number, length: number, angle = 0, step = 3, color = ink) => at(x, y, 1,
  repeat(n, i => mark(`M${i * step} 0l-3 ${length + (i * 3 % 5)}`, color, .9, .58)), angle)

const pigment = (name: string, colors: string[]) =>
  `<linearGradient id="wj-${name}" x1="25%" y1="0%" x2="53%" y2="100%">${colors.map((c, i) =>
    `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`

const contours = [
  'M32 133L16 116L38 109L27 100L65 88L33 84L68 72L58 65L97 56L86 48L130 41L110 37L145 31L141 24L194 26L188 19Q218 24 255 16L247 21L281 22L275 28L318 29L300 34L339 43L331 50L371 57L355 62L381 76L369 80L398 93L382 107L408 118L391 129L403 138L381 148L394 159L355 173L383 177L357 181L369 186L320 205L334 207L285 216L304 221L253 225L259 229L211 227L198 237L160 223L128 229L133 220L94 217L100 211L69 201L81 196L49 190L55 184L29 177L46 167L19 160L42 151L14 142Z',
  'M32 94Q28 72 89 54L75 45L129 45Q136 24 198 19L180 25L227 16L220 20L304 31L291 36Q363 48 378 77L366 78L394 109L384 116L401 143L373 158L388 164Q356 204 319 208L327 213L265 221L279 225L205 230L218 236L148 226L137 231Q61 218 40 188L54 187L24 171L31 167L16 144L26 132L14 112L25 116Z',
]

export function frame(id: number, contents: string) {
  const brush = contours[id % 2]
  return `<svg class="folio-plate" viewBox="0 0 420 252" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <defs>
      ${pigment('sky', ['#68b4c8', '#b6dacf', '#f8e4b5'])}
      ${pigment('sea', ['#a9d4c3', '#64b6af', '#2b7a8a', '#255974'])}
      ${pigment('blue', ['#2f7891', '#285d74', '#123f57'])}
      ${pigment('brass', ['#e8b765', '#f8d592', '#ba7441', '#e6a74e'])}
      ${pigment('coral', ['#ecab63', '#d76f44', '#993d2d'])}
      ${pigment('stone', ['#cabf90', '#759583', '#436b6c'])}
      <radialGradient id="wj-glow"><stop stop-color="#fffde2"/><stop offset=".45" stop-color="#fff1b0" stop-opacity=".7"/><stop offset="1" stop-color="#ffde89" stop-opacity="0"/></radialGradient>
      <radialGradient id="wj-shade"><stop stop-color="#073344" stop-opacity=".7"/><stop offset="1" stop-color="#2d5b60" stop-opacity="0"/></radialGradient>
      <clipPath id="wj-shape"><path d="${brush}"/></clipPath>
      <filter id="wj-ink" x="-3%" y="-4%" width="106%" height="108%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".086 .12" numOctaves="3" seed="${id + 1}" result="fiber"/>
        <feDisplacementMap in="SourceGraphic" in2="fiber" scale="1.85" xChannelSelector="R" yChannelSelector="B" result="wet"/>
        <feColorMatrix in="fiber" type="saturate" values="0" result="mono"/>
        <feComponentTransfer in="mono"><feFuncA type="linear" slope=".36"/></feComponentTransfer>
        <feComposite in2="wet" operator="in"/>
        <feBlend in2="wet" mode="multiply"/>
      </filter>
    </defs>
    <g filter="url(#wj-ink)">
      ${at(11, 15, .95, wash(brush, id === 14 ? gold : aqua, .38), -2)}
      ${repeat(27, i => {
        const a = i * 2.4 + id * .09
        return dot(210 + (187 + i % 6 * 2) * Math.cos(a), 126 + (103 + i % 4 * 3) * Math.sin(a),
          .5 + i % 5 * .44, [ink, gold, verdigris, rust][i % 4], .52)
      })}
      ${contents}
    </g>
  </svg>`
}

export const clip = (content: string) => `<g clip-path="url(#wj-shape)">${content}</g>`
export const ground = (color: string) => wash('M0 0H420V252H0Z', color)

export function coast(x = 300, y = 80) {
  return ground(sky) +
    dot(x, y, 83, glow) + dot(x, y, 34, '#ffedad', .93) +
    mark(`M${x - 44} ${y - 8}h73m-46 17h57m-46 12h67m-213 23h82m-40 9h97`, cream, 1.5, .85) +
    wash('M0 113Q68 110 88 123Q103 122 122 138Q143 127 166 141Q203 129 221 146L246 149L155 185H0Z', verdigris, .39) +
    wash('M0 117L66 129L77 138L113 139L129 154L180 163L148 183H0ZM420 112L334 134L317 149L300 151L282 165H420Z', ink, .6) +
    wash('M0 175C47 161 113 173 164 161S305 170 420 149V256H0Z', sea) +
    repeat(22, i => mark(`M${i * 61 % 389} ${170 + i * 17 % 65}q7-2 15 0t32-1`, cream, i % 2 + .6, .56))
}

// A humpback swimming to the right. Draw the fluke, pleats and fins separately.
export function whale(x: number, y: number, size: number, angle = 0) {
  return at(x, y, size,
    path('M-65-7Q-65-26-54-36Q-71-37-79-22Q-93-27-114-19Q-107-11-92-11Q-85-10-75 1Z', blue, dark, 1.7) +
    path('M29 6Q46 42 64 42L56 36L52 31L45 10Z', blue, dark) +
    path('M-80-12C-66 6-53-18-24-18L-18-23L-10-19C36-31 66-27 87-16Q96-14 102-8C108 9 67 27 35 24Q10 23-22 7Q-37 2-54 0Q-77 4-80-12Z', blue, dark, 2) +
    path('M-15 3Q15 10 36 6C60 2 83 1 102-8Q102 12 67 21Q28 34-15 3Z', '#e0debe', dark, 1.4) +
    repeat(8, i => mark(`M${23 + i * 10} ${7 - i * 1.4}q-6 ${8 - i} ${-8 + i * .9} ${13 - (i - 3) ** 2 * .37}`, ink, 1, .78)) +
    mark('M-48-8Q-30-14-20-13M-11-17Q35-29 64-20M77-18L84-14', aqua, 2.1) +
    path('M17 4C0 12-25 39-36 49Q-26 51-17 45L-11 44L-7 40L1 39Q18 31 28 14', blue, dark) +
    mark('M24 15Q12 31-6 37L-16 42L-30 46M35 5Q66 3 92-6', cream, 1.45) +
    dot(49, -4, 3.8, aqua) + dot(50, -4, 2.6, dark) + dot(50.8, -4.8, .9, cream) +
    repeat(22, i => dot(-25 + i * 37 % 111, -10 + (i * 17 % 11) - 6, i % 3 * .48 + .45, cream, .46)), angle)
}

export function bell(x: number, y: number, scale: number, angle = 0) {
  return at(x, y, scale,
    path('M-10-36V-47Q-10-57 0-57Q10-57 10-48V-36L4-36V-47Q0-55-4-47V-36Z', brass, ochre, 2) +
    path('M-43 36C-17 9-41-36 0-38C41-36 17 7 43 36L43 42H-43Z', brass, ochre, 2) +
    wash('M19-25Q14-20 14 8L23 33L37 34Q23 10 24-10Z', ochre, .4) +
    mark('M-31 18Q-3 13 31 18M-32 21Q0 17 32 21M-40 33Q0 27 40 33M-25-18Q0-24 25-18M-27-12Q0-19 27-12', ochre, 1.6) +
    mark('M-15-22Q-10-31 0-32M-17-7L-21 11M-26 24L-29 28M-36 36L-12 34', cream, 2.1) +
    glint(0, 0, 1.35, ochre) + hatched(15, -9, 4, 15, -5, 2, ochre) +
    ellipse(0, 42, 43, 7, dark, ochre, 2.5) +
    path('M-2 38L-2 53H2V38Z', brass, ochre) + ellipse(0, 54, 6, 6, brass, ochre), angle)
}

export function harbor(x: number, y: number, scale: number, vintage = false) {
  const pen = vintage ? '#654b37' : ink
  return at(x, y, scale,
    wash('M-126 0L-94-14L-67-15L-49-23L5-14L35-6L88-23L135-14V8H-126Z', pen) +
    repeat(5, i => at(-77 + i * 23, -7 - i * 15 % 11, .87,
      path('M-11 5V-19L-1-25L12-18V5Z', cream, pen, 2) +
      path('M-15-17L-2-30L16-17Z', vintage ? ochre : rust, pen) +
      mark('M-5-11V-7M5-11V-7M0 4V-3', pen, 3))) +
    path('M50-8L54-59H66L72-8Z', cream, pen, 2) +
    path('M52-35H68L69-26H51ZM49-58H71V-62H49ZM50-71L60-80L70-71Z', vintage ? pen : rust, pen) +
    path('M54-62V-71H66V-62Z', gold, pen) +
    mark('M60-81V-88M-106 8H115M-81 15H-31M-16 19H24M38 12H81M35 23H56', pen, 2))
}
