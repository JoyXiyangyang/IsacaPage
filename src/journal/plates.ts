import {
  aqua, at, bell, blue, brass, bubble, clip, coast, coral, cream, dark, dot, ellipse, frame,
  glint, glow, gold, ground, group, gull, harbor, hatched, ink, mark, moss, ochre, path,
  repeat, ripples, rust, sea, shade, sky, stone, transparent, verdigris, wash, whale,
} from './wash'

function feather(x: number, y: number, size: number, angle: number, fill = cream) {
  return at(x, y, size,
    path('M-2 67Q-29 45-17 16L-10 25Q-21 6-12-16L-4-4Q-16-20-1-43Q15-60 31-72Q19-49 21-40L15-32L22-36Q19-10 12-2L6 2L17-3Q11 29-2 67Z', fill, ink, 1.5) +
    wash('M-2 60L5-14L22-58Q-4-24-6 11L-14 5Z', aqua, .48) +
    mark('M3 93Q-14 25 7-21L24-60', ink, 1.8) +
    repeat(9, i => mark(`M${-4 + i * .23} ${5 + i * 5}l-12 -19M${-4 + i * .15} ${8 + i * 5}l${14 - i * .65} -16`, ink, .84, .52)), angle)
}

function opening() {
  return clip(coast(253, 97) +
    wash('M0 10H420V252H0Z', cream, .42) +
    harbor(252, 147, .5) + ripples(297, 179, .8) + ripples(153, 190, .6)) +
    gull(190, 64, .82) + gull(155, 76, .56, -8) +
    ellipse(193, 215, 99, 14, shade) +
    path('M133 144H176V159L192 173L196 209Q159 226 115 209L120 171L133 160Z', blue, ink, 2) +
    path('M117 174Q149 184 193 174V192Q164 202 116 191Z', brass, ink) +
    mark('M123 196L124 206L148 211M140 159L132 169M179 178L182 186', cream, 2.1) +
    ellipse(155, 144, 26, 8, brass, ink, 2) + ellipse(155, 144, 19, 4.5, dark) +
    feather(245, 106, 1.26, 39) + mark('M111 218Q146 227 212 217M218 221L263 218') +
    dot(260, 211, 2) + dot(293, 205, 3) + dot(298, 202, 1)
}

function pebble(x: number, y: number, s: number) {
  return at(x, y, s,
    path('M-17 1L-10-7L8-9L17-3L15 5L-8 8L-17 4Z', stone) +
    mark('M-13-2L-9-6L5-7', cream) + hatched(2, 0, 4, 3, -11, 2))
}

function reflection() {
  return clip(ground('#e3c99a') +
    mark('M0 180L72 138L38 67L116 70L186 29L182 0M0 103L47 97M264 18L287 51L366 49L376 11M321 244L295 182L420 166M195 250L117 204L66 220L16 174', ochre, 2) +
    path('M19 158L72 112L67 87L110 69L146 76L206 44L254 58L333 55L366 99L381 142L324 165L342 176L274 209L198 197L157 216L88 183L82 173Z', sea, verdigris, 2) +
    dot(240, 114, 82, glow, .42) + group('translate(222 134) rotate(-14) scale(1.21 -1.15)', whale(0, 0, 1), .89) +
    repeat(11, i => mark(`M${122 + i * 67 % 168} ${87 + i * 39 % 91}q10 3 20 0t28-1`, cream, 1.3, .57)) +
    ripples(296, 106, .96) + ripples(124, 162, .69) + ripples(227, 192, .47) +
    hatched(64, 170, 9, 13, 20)) +
    pebble(261, 216, .86) + pebble(298, 208, 1.35) + pebble(88, 72, .78) +
    repeat(5, i => glint(105 + i * 51, 102 + i * 53 % 84, .6 + i * .1)) +
    mark('M71 190L97 204L127 201M309 44L361 41', ochre)
}

function hermit(x: number, y: number, s: number) {
  return at(x, y, s,
    path('M-8 2Q7-36 44-30Q68-25 73-38Q87-16 67 5Q65 21 25 23L6 16Z', brass, ochre, 2) +
    mark('M-2 0Q20-37 41-16Q53-2 37 8C15 18 9-9 25-11Q35-11 29 0M46-28Q67-9 50 15M60-28Q71-19 65 0', ochre, 2.5) +
    mark('M14-19Q21-26 37-22M54-25L60-18', cream, 2) +
    repeat(3, i => path(`M${3 + i * 7} 12l${6 + 12 * i} 5l${3 + 2 * i} ${15 - 2 * i}l-10 -12l-16 -2Z`, coral, rust, 1.8)) +
    path('M-22 10Q-16-5 3-3Q25 4 13 17Q-16 23-22 10Z', coral, rust) +
    path('M-16 8Q-32-1-30-12L-23-17L-36-32Q-49-17-41-4Q-37 6-16 13Z', coral, rust, 2) +
    path('M-40-7Q-56-17-48-32L-40-20L-41-37Q-25-29-31-12Z', coral, rust, 2) +
    mark('M-11 13Q-29 18-34 28M-2 14Q-20 20-20 33M0 11Q-9 26-6 33', rust, 3) +
    mark('M-14 3L-19-11M-2 1L-6-9', ink, 2) +
    dot(-19, -11, 4) + dot(-6, -9, 4) + dot(-20, -12, 1.6, cream) + dot(-7, -10, 1.6, cream) +
    mark('M-18 5Q-24 2-31 4M-16 9Q-22 8-27 16', ochre))
}

function lanterns() {
  return clip(ground(blue) +
    wash('M20 0H245L211 50L149 72L176 113L106 166L0 170Z', verdigris, .49) +
    wash('M0 163L120 155L213 194L325 162L420 175V245H0Z', stone) +
    ellipse(222, 209, 91, 13, shade) + dot(172, 84, 97, glow) +
    mark('M268 44Q353 77 344 130M268 43L275 52L286 46M293 110Q299 143 272 147', cream, 1, .55) +
    repeat(9, i => dot(254 + i * 11, 80 + i * i * .6, 2, gold))) +
    hermit(116, 190, .56) + hermit(226, 170, 1.34) +
    ellipse(170, 86, 39, 39, sea, cream, 2.3) +
    mark('M151 53Q176 37 189 58M140 104Q179 76 200 110M138 67Q173 49 201 68M164 47Q135 97 169 126M176 46Q206 100 173 126M132 86H209M163 48Q152 26 171 31Q181 35 170 48', ochre, 2.2) +
    mark('M149 63Q138 73 140 86M195 96L190 105', cream, 2.6) +
    dot(166, 76, 20, glow) + glint(159, 73, 1.1) + glint(247, 93, 1.2, gold) +
    bubble(114, 119, 4) + bubble(113, 98, 8) + bubble(282, 75, 6) + pebble(300, 209, 1.1)
}

function toll() {
  return clip(coast(289, 94) + whale(282, 110, .72, -14) +
    ripples(261, 177, 1.26) + ripples(275, 193) + ripples(172, 183, .61) +
    path('M65 40L98 32L90 219H61Z', brass, ochre) +
    hatched(76, 93, 5, 81, -3, 2, ochre)) +
    path('M51 38L233 25L241 39L230 45L51 53Z', brass, ochre, 2.2) +
    mark('M63 46L164 36M111 46L221 37M77 35L77 49M84 35L85 49', ochre, 1.4) +
    mark('M147 31L149 50M155 31L155 51M159 30L161 49', ink, 3) +
    mark('M150 100Q143 173 136 198Q137 211 151 211Q166 207 141 191', ochre, 3.6) +
    path('M141 203Q118 193 110 209Q132 204 140 222Q146 204 172 216Q162 198 141 203Z', brass, ochre) +
    bell(151, 100, 1.08, 9) + gull(262, 57, .78) + gull(290, 45, .53, 6) +
    mark('M220 70Q232 90 221 111M227 62Q248 90 230 119', ochre, 1.5)
}

function daisy(x: number, y: number, size: number, twist: number) {
  return at(x, y, size, repeat(11, i => at(0, 0, 1,
    path('M0 0Q-10-17-2-20Q8-23 1 0Z', cream, ochre, .9) + mark('M0-4L-1-13', '#cbaf6a', .65), i * 32.73)) +
    ellipse(0, 0, 6.6, 6.7, brass, ochre) +
    repeat(8, i => dot(Math.cos(i * .786) * 3.3, Math.sin(i * .786) * 3.3, .76, ochre)), twist)
}

function petal(x: number, y: number, size: number, twist: number) {
  return at(x, y, size, path('M-7 0Q0-8 8 0Q6 8-7 0Z', cream, ochre, 1), twist)
}

function windslope() {
  return clip(coast(285, 65) +
    wash('M0 102Q134 167 198 145Q290 95 420 117L420 250H0Z', stone) +
    wash('M210 150Q284 130 380 104L420 246H0L0 177Q149 202 210 150Z', moss) +
    path('M158 235C162 184 309 150 293 126Q277 108 361 113C288 116 325 126 305 144Q242 199 255 234Z', '#ebc276', ochre) +
    repeat(45, i => mark(`M${40 + i * 37 % 130} ${180 + i * 71 % 55}q-5 -19 8 -43`, i % 2 ? moss : verdigris, i % 4 * .63 + .7)) +
    repeat(23, i => dot(305 + i * 37 % 63, 138 + i * 17 % 64, 1 + i % 3, gold)) +
    mark('M176 91Q240 55 288 92Q308 98 336 90M182 99Q227 74 266 90', cream, 1.7)) +
    repeat(7, i => {
      const x = 81 + i * 18, y = 109 + (i * 47 % 71)
      return mark(`M${x - 8} 202 Q${x - 49} 154 ${x} ${y}`, ink, 2) +
        at(x - 15, 173 + i % 3 * 8, .77, path('M0 0Q-3-27 21-32Q18-9 0 0Z', moss), i % 2 ? 19 : -96) +
        daisy(x, y, .59 + (i % 4) * .22, i * 38)
    }) + repeat(9, i => petal(146 + 21 * i, 89 - i * 5 - Math.sin(i) * 14, .58 + (i % 3) * .24, i * -21)) +
    gull(224, 44, .57) + gull(240, 40, .45, 12)
}

function barnacle(x: number, y: number, s: number) {
  return at(x, y, s,
    path('M-20 7L-12-13L8-14L21 7L14 13L-10 14Z', '#ddb789') +
    ellipse(-2, -13, 11, 5, dark, ink) + mark('M-11-14Q-2-5 9-15M-5-8L-9 10M-1-7L0 5M6-8L12 9M-11-7L-16 4', ochre) +
    mark('M-8-10L-13 6M2-6L4 8', cream, 2.3))
}

function clockwork() {
  return clip(ground(sea) + dot(201, 116, 109, glow) +
    wash('M0 11L420 49V249H0Z', dark, .15) +
    repeat(11, i => mark(`M${i * 54 - 100} 59q81 81 35 197`, aqua, 9, .56)) +
    ellipse(217, 130, 109, 109, transparent, cream, 2.2) +
    ellipse(217, 130, 105, 105, transparent, dark, 1) +
    repeat(4, i => at(217, 130, 1, mark('M0-91V-71M-6-83V-78M6-83V-78', dark, 1.3), 90 * i)) +
    repeat(11, i => barnacle(52 + i * 31, 187 + Math.sin(i * 1.44) * 19, .9 + i % 3 * .21)) +
    at(207, 141, 1.13,
      path('M0-28V-67H6V-28Z', brass, ochre) +
      ellipse(-8, -72, 11, 10, transparent, gold, 5) + ellipse(13, -72, 11, 10, transparent, gold, 5) +
      path('M-42-6V-32H30V-18H45V-5Z', cream, dark) +
      path('M-52-31V-38H37V-31ZM27-38L30-55H43L40-25H30Z', coral, dark, 1.8) +
      repeat(4, i => path(`M${-35 + i * 13}-26h9v11h-9Z`, sea, dark, 1)) +
      path('M-71-12L22-7L71-24Q62 7 40 17L-43 16Z', coral, ink, 2.2) +
      mark('M-63-5Q2 10 65-15M-58 0L-49 1', cream, 2.3) +
      repeat(5, i => dot(-38 + i * 19, 8 - i % 3, 2.2, gold)), -7) +
    barnacle(147, 171, 1.15) + barnacle(191, 189, 1.6) + barnacle(269, 172, 1.42) +
    glint(189, 74, .76) + glint(254, 67, 1.1)) +
    mark('M40 114H96M336 114H387', ink, .8) + bubble(78, 86, 5)
}

function upwardRain() {
  return clip(ground(blue) +
    repeat(4, i => wash(`M${56 + 92 * i} 41l22 -3l-58 170l-56 14Z`, aqua, .41)) +
    path('M61 21L88 25L127 215L89 202ZM309 39L342 28L340 208L309 227Z', '#906142', ink, 2) +
    repeat(6, i => at(-32 + i * 84, 0, 1, path('M0 0H78V28L37 88H-43Z', brass, ink, 2) +
      path('M-43 88H37L78 28V42L38 100H-43Z', ochre) + mark('M12 28L-27 84M19 25L6 43M68 32L37 82', ochre))) +
    mark('M104 103L120 211M319 100L320 218', cream, 1.2) +
    repeat(4, i => mark(`M311 ${118 + i * 4}Q326 ${124 + i * 4} 342 ${113 + i * 4}`, gold, 2.4)) +
    repeat(20, i => {
      const t = i / 19
      return bubble(121 + t * 142 + Math.sin(i) * 12, 214 - 134 * t * t, 2 + i * 17 % 7)
    }) + rippleDrops() + ripples(162, 211) + ripples(271, 197, .64))
}

function rippleDrops() {
  return repeat(20, i => {
    const x = 90 + i * 91 % 217, y = 98 + i * 61 % 97
    return i % 3 ? dot(x, y, .8 + i % 3 * .36, cream, .95) : glint(x, y, .6 + (i % 4) * .22)
  })
}

function seams() {
  return clip(coast(83, 110) +
    path('M33 139Q196 44 284 7L367 200Q196 137 41 150Z', '#f4e7be', ochre, 2.2) +
    wash('M50 136L284 7L267 77L256 28L263 109L239 47L218 96L213 51L191 115L191 59Z', gold, .37) +
    mark('M68 129Q205 126 364 187M92 115Q242 119 350 169M154 77Q135 106 152 151M290 23Q254 103 294 173', ochre, 1.1) +
    hatched(154, 145, 31, 6, 6, 4, ochre) +
    path('M322 0L365 228L346 230L302 3Z', brass, ink, 2) +
    mark('M317 32L345 167M329 126L339 177', ochre, 1.9) +
    mark('M329 76Q302 61 238 83L167 102Q145 107 143 94Q146 77 163 85Q188 95 156 112Q131 121 129 106Q128 92 153 93Q174 94 153 108Q141 123 114 160Q87 186 129 207', blue, 3.4) +
    repeat(14, i => mark(`M${176 + i * 10} ${101 - Math.sin(i * .19) * 20}l6 -3`, dark, 2.5)) +
    repeat(6, i => mark(`M324 ${96 + i * 4}l18 -3`, cream, 3)) +
    ripples(256, 195) + gull(92, 72, .79) + gull(72, 82, .51))
}

function climbingFoam() {
  return clip(ground(sea) +
    path('M0 0H420V244L326 188L305 118L264 84L225 74L198 88L154 90L128 131L109 196L25 225Z', stone, dark, 2) +
    path('M334 186L305 116L278 104L257 72L218 72L181 85L151 95L119 142L109 190Z', dark, ink) +
    wash('M53 0L54 98L100 103L132 65L163 48L173 0ZM390 146L331 139L317 101L295 107L316 91L288 85L277 52L303 30Z', ink, .6) +
    mark('M61 120L128 78L165 36M148 84L165 72L230 51L259 59L273 74L295 79M338 108L347 96L393 127', ink, 1.8) +
    path('M175 21Q214 100 161 175Q187 191 215 178Q272 123 231 11Z', sea, cream, 1.6, .88) +
    repeat(10, i => mark(`M${176 + i * 6} 33q30 87 -${12 + i * 2} 142`, cream, .7 + i % 3 * .6, .61)) +
    ripples(197, 175, 1.22) + ripples(265, 212) +
    repeat(21, i => bubble(289 + Math.sin(i * .5) * 13 - i * .86, 183 - 6.9 * i, 1.5 + i * 11 % 7)) +
    repeat(12, i => bubble(117 + i * 11 % 30, 189 - 6 * i, 2 + i * 7 % 5)) +
    glint(258, 139) + glint(264, 71, 1.23) + glint(138, 169, .86)) +
    pebble(332, 187, 1.13) + pebble(300, 198, .74)
}

function fish(x: number, y: number, s: number, angle: number) {
  return at(x, y, s,
    path('M-25 0Q-16-21 11-18L4-10M-4 6L12 15L19 6', aqua, cream, 1.4, .8) +
    path('M-41-13Q-32-7-22-3Q14-22 35-2Q34 8 14 11Q-2 15-22 2Q-31 10-41 11Q-36 0-41-13Z', aqua, cream, 1.7, .73) +
    wash('M-21 2Q5 12 29 4Q11 19-21 2Z', cream, .83) +
    mark('M-35 1L7-1Q27-3 29 0M15-10Q9 0 17 7', cream, 1.2) +
    repeat(6, i => mark(`M${-15 + i * 4} 0l-5 5M${-15 + i * 4} 0l-4 -5`, cream, .8)) +
    ellipse(21, -3, 3.3, 3.3, dark, cream) + dot(22, -4, 1, cream) + glint(5, -7, .73), angle)
}

function minnows() {
  return clip(ground(blue) +
    wash('M25 43L231 0L145 251L61 251Z', aqua, .29) +
    wash('M233 0H326L210 251H151Z', aqua, .22) +
    repeat(13, i => mark(`M${i * 73 % 383} ${37 + i * 29 % 180}q10 -13 47 -3l18 4`, aqua, 1.4, .48)) +
    repeat(11, i => pebble(i * 46, 205 + Math.cos(i) * 14, 1.5 + i % 3)) +
    fish(110, 120, -.74, 19) + fish(195, 126, 1.62, -9) + fish(269, 71, 1.1, -4) +
    fish(304, 136, .78, -21) + fish(246, 164, .91, -14) + fish(157, 72, .69, 12) +
    ripples(158, 196, .86) + ripples(237, 206, .65) + ripples(301, 109, .46) +
    repeat(12, i => bubble(95 + i * 149 % 242, 42 + i * 91 % 134, 1.4 + i % 4)) +
    glint(220, 48, .77) + glint(115, 147, 1.15))
}

function fretwork() {
  return clip(ground(stone) +
    repeat(9, i => path(`M${i * 52} 0v265h48V0Z`, brass, ochre)) +
    repeat(22, i => mark(`M${19 + i * 127 % 357} ${6 + i * 53 % 112}q-5 72 1 132`, ochre, 1, .4)) +
    ellipse(210, 124, 104, 104, brass, ochre, 2) +
    repeat(12, i => at(210, 124, 1,
      path('M-20-89Q-19-98 0-102Q15-101 20-89L12-77L0-83L-12-77Z', ochre) +
      ellipse(0, -92, 4, 4, cream, ochre) + mark('M-8-91L-15-88L-11-82M9-91L16-88L12-82', gold), i * 30)) +
    ellipse(210, 124, 77, 77, blue, ink, 2.5) +
    ellipse(210, 124, 72, 72, transparent, gold, 1.4) +
    dot(202, 118, 67, glow) + dot(211, 119, 49, '#ffe8a3') + dot(209, 123, 38, cream) +
    mark('M148 147L161 144L181 151L210 157L260 148L272 149M199 164H251M216 171H231', cream, 1.4) +
    at(210, 118, .53, whale(0, 0, 1, -14)) +
    glint(265, 96, .86) + glint(165, 86, .66) + glint(240, 159, .84)) +
    ellipse(210, 124, 107, 107, transparent, ochre, 2.5) +
    repeat(4, i => at(210, 124, 1, glint(0, -107, 1.63, rust), i * 90))
}

function arch() {
  return clip(coast(206, 108) +
    wash('M22 0H425V255H277L271 128Q214 33 150 126L135 252H0Z', stone) +
    path('M106 225L109 126Q113 37 211 31Q305 36 314 123L313 218H277L276 129Q213 33 148 129L145 218Z', '#d6bc8b') +
    repeat(11, i => at(211, 135, 1,
      path('M-14-100L14-99L10-69L-9-68Z', i % 4 === 0 ? stone : '#cdb98c') +
      mark('M-12-93L11-93M-6-72L-10-86', cream, 1.6) + hatched(1, -82, 3, 10), -82 + i * 16.4)) +
    mark('M106 152H150M105 161H149M111 178H145M278 146H314M282 152H316M275 170H317') +
    path('M107 239L139 184L200 149L226 154L270 192L339 234Z', brass, ochre) +
    repeat(5, i => path(`M${171 - i * 10} ${168 + i * 13}h${76 + i * 18}l-1 7h-${77 + i * 19}Z`, '#e3c593', ochre)) +
    wash('M0 143L157 182L115 226L23 231ZM420 140L284 186L305 222L402 245Z', moss) +
    repeat(19, i => at(88 + i * 13, 42 + Math.cos(i * .27) * 35, .84 + (i % 4) * .19,
      mark('M0 0Q-14 21 1 44', verdigris, 2.4) +
      path('M-6 20Q-23 18-20 37Q-7 35-6 20M-4 13Q7 20 11 0Q-3 5-4 13M-5 35Q9 29 8 44Q1 46-5 35', moss, ink, .9))) +
    repeat(11, i => petal(71 + i * 25, 183 + Math.sin(i * .7) * 16, .75, i * 54))) +
    daisy(99, 191, .78, 7) + daisy(83, 178, .53, 12) + daisy(323, 187, .71, -13)
}

function updraft() {
  return clip(ground(sky) +
    path('M176 22L214 45L252 47L287 60L362 41L383 4L168 3Z', stone) +
    hatched(219, 29, 13, 13, 9, 4) +
    path('M238 39Q262 48 307 42L289 113H253Z', cream, ink, 2) +
    wash('M284 44L281 113H289L307 42Z', ink, .3) +
    path('M244 66Q267 71 301 67L296 86Q266 90 248 85Z', coral) +
    path('M261 123L263 139H280L282 123Z', brass) + dot(271, 131, 32, glow) +
    path('M258 138H284L271 147Z', coral) +
    path('M230 113Q268 119 306 113L304 122Q272 129 231 122Z', brass) +
    mark('M231 114V103Q267 112 305 103V113M239 106V114M258 109V115M278 109V115M298 105V113M271 122V138M271 147V153') +
    wash('M0 172C48 128 72 168 121 163Q149 134 191 169C215 166 211 144 254 159Q279 120 350 155Q392 131 420 162L420 246H0Z', cream, .76) +
    mark('M55 173C104 139 131 208 202 168S331 123 395 147M87 213C176 229 271 113 387 158', cream, 2.5) +
    repeat(22, i => bubble(63 + i * 12, 179 - Math.sin(i * .6) * 23, 1.9 + i % 4)) +
    rippleDrops() + gull(317, 106, .79, -10) + gull(348, 96, .61)) +
    feather(159, 123, 1.35, 23) + glint(111, 101, .9) + glint(185, 42, .71)
}

function fullSail() {
  return clip(coast(113, 91) +
    path('M48 217V53M207 214V34M371 228V51', transparent, ochre, 5.3) +
    path('M51 58L135 81L156 183Q114 163 58 180Z', '#f4dfb5', ochre, 2) +
    path('M141 83L208 40L271 76L284 179Q209 158 161 184Z', '#fff4d1', ochre, 2) +
    path('M276 80L365 61L353 175Q314 153 288 180Z', '#f4dfb5', ochre, 2) +
    wash('M62 68L73 159L72 87L82 153L81 83L92 96ZM155 95L209 44L210 70L193 138L188 90L173 112ZM295 90L355 72L333 124L333 93L306 137Z', gold, .35) +
    mark('M38 56L97 63M192 30L275 70M277 73L369 55M365 63L374 47M49 63L58 44', ink, 1.6) +
    `<g stroke-dasharray="3.2 4.5">
      ${path('M74 121Q79 101 142 103L148 125Q91 144 74 121Z', ink, ink, 1.8, .86)}
      ${path('M151 103Q181 87 207 109L265 131L264 137Q221 128 207 124Q190 152 167 146L190 124H155Z', ink, ink, 1.8, .86)}
      ${path('M284 132Q301 134 316 111L348 106L330 127L340 149Q313 149 303 134L284 138Z', ink, ink, 1.8, .86)}
      ${mark('M81 122Q114 132 146 120M154 115L188 110M199 115L265 133M291 132L332 115', cream, 1.5)}
    </g>` + dot(97, 115, 2.4, cream) +
    repeat(3, i => ripples(87 + i * 103, 195 + i % 2 * 12, .84)) +
    mark('M83 181h33m46 2h51m93-18h16m3 37h42M100 201h26', cream, 1.2))
}

function photo() {
  return clip(ground(stone) +
    repeat(7, i => mark(`M0 ${i * 37}h420m-397 3h275`, ink, 1.2, .53)) +
    ellipse(227, 162, 174, 96, shade)) +
    at(211, 126, 1,
      path('M-121-92H122V105H-121Z', cream, ochre, 1.8) +
      path('M-109-80H109V78H-109Z', '#e3c68e', ochre) +
      dot(-50, -31, 22, '#f6e1ae') +
      wash('M-108-14L-82-26L-43-13L-19-17L25-6L82-24L108-18V75H-108Z', ochre, .42) +
      wash('M-108 14L108 8V77H-108Z', '#9d9370') +
      harbor(4, 13, .77, true) +
      repeat(18, i => mark(`M${i * 68 % 177 - 101} ${27 + i * 11 % 50}l21 -1`, i % 3 ? cream : ochre, .98, .7)) +
      path('M-48 44L-34 23V44ZM-55 47H-24L-32 52H-49Z', cream, ochre) +
      gull(-13, -41, .64, 8, ochre) + gull(-38, -51, .44, 4, ochre) +
      mark('M-98 90Q-17 101 44 91M58 93L84 91M91-80L80-63L84-60L74-48', ochre, 1.1, .58) +
      path('M-128-48L-80-96H-106L-128-72ZM128 54L75 108H99L128 78Z', brass, ochre) +
      ellipse(7, -92, 9, 9, coral, rust) + dot(4, -95, 2.4, cream), -8)
}

function shell(x: number, y: number, s: number, angle: number) {
  return at(x, y, s,
    path('M-5 12L-18-2Q-22-12-14-9Q-14-17-7-14Q-4-20 2-16Q9-18 11-11Q21-11 19-4L5 12L6 16H-5Z', brass, ochre, 1.6) +
    repeat(5, i => mark(`M${i * 7 - 14} ${-14 + (i - 2) ** 2}L${-2 + i} 10`, rust, 1.1)) +
    mark('M-5 11H5', ochre, 1.4), angle)
}

function clouds() {
  return wash('M0 164Q65 133 95 153Q143 106 177 160Q217 141 227 171Q250 96 301 132Q355 86 392 147H420V252H0Z', cream, .88) +
    wash('M0 232Q48 153 119 209Q184 154 209 203Q312 114 349 162Q398 152 420 190V252H0Z', aqua, .43) +
    mark('M67 180Q115 152 143 172M203 200Q270 116 319 162M279 185Q328 140 359 179M160 140Q132 125 124 144', cream, 2.1)
}

function traveler(x: number, y: number, s: number, seated = false) {
  return at(x, y, s,
    path(seated
      ? 'M-8-18L15-21L28-6L24-3L14-14L12 0L7 0L6-12L-5-12Z'
      : 'M-6-18L-3 1H1L2-13L6 2H10L7-21Z', dark) +
    path('M1-41Q-14-30-13-22L-29-13L-16-15L-19-11Q-6-9 10-20L7-32Z', brass, ochre, 1.4) +
    path('M-4-39Q-13-42-8-51Q0-56 6-48L11-50L7-45L9-43L2-37Z', dark, ink) +
    path('M-9-39Q-5-45 6-41L8-36L-11-33Z', gold, ochre, 1.3) +
    mark('M-6-31Q-7-17-20-15M0-30L9-23', ochre, 1.3))
}

function cloudseat() {
  return clip(ground(sky) + dot(264, 88, 117, glow) + dot(264, 88, 42, '#fce7ad') + clouds() +
    path('M28 8H412L405 246L334 250L353 200L342 151L357 130L336 96L329 62L258 45L174 56L124 91L99 142L92 196L29 194Z', blue) +
    path('M44 199L21 135L79 110L120 74L182 51L252 29L199 15L66 34Z', stone) +
    path('M0 245V179L105 163L135 153L212 161L238 157L260 167L241 178L244 189L213 191L204 219L190 227V252Z', stone) +
    wash('M57 188L130 171L202 172L247 166L216 184L178 185L159 226L90 227Z', verdigris) +
    mark('M108 161L139 155L202 164L237 159M83 190L157 180L148 193L175 200M219 178L208 185L192 211', cream, 2) +
    hatched(126, 182, 13, 25, -4) +
    mark('M44 122L66 128L109 82L174 53M346 75L370 131L351 151L368 166', cream, 1.4, .5) +
    repeat(11, i => bubble(80 + 2 * i, 126 - i * 8, i % 4 + 2)) +
    shell(100, 156, .83, -29) + shell(109, 93, .6, 48) + shell(142, 63, .41, -17) +
    traveler(227, 171, .94, true) + gull(272, 105, .83, -9) + gull(303, 85, .54) + gull(241, 92, .43))
}

function silence() {
  return clip(ground(sky) +
    wash('M0 0H420V113Q300 135 216 117Q117 148 0 121Z', sea) +
    repeat(6, i => ellipse(187, 89, 23 + i * 30, 6 + i * (i * .6 + 5.5), transparent, cream, 2 - i * .18, .9)) +
    ripples(187, 86, .46) +
    whale(120, 110, .57, -23) +
    clouds() +
    path('M348 0H384L354 232H325Z', brass, ochre, 2) +
    mark('M357 11L327 211M354 48Q312 95 294 69M68 173H158M145 182H203', ochre, 1.6) +
    hatched(342, 133, 6, 77, 4, 3, ochre)) +
    bell(271, 143, 1.42, 36) + glint(199, 88, 1.1) +
    mark('M213 206Q205 206 187 195M206 214Q193 214 179 201', ochre, 1.4)
}

function bead(x: number, y: number, s: number, detail: boolean) {
  return at(x, y, s,
    ellipse(0, 5, 83, 84, sea, cream, 2.5) +
    ellipse(0, 4, 79, 79, transparent, dark, 1.3) +
    dot(1, 5, 76, glow) +
    (detail ? harbor(0, 13, .57) + ripples(10, 42, .68) + gull(-39, -21, .57) :
      mark('M-68 10Q-46 22 0 8T71 10M-55 20L57 10', cream, 7, .64)) +
    mark('M-69 3Q-64-51-15-63M24 76Q49 68 61 47', cream, 5.7) +
    ellipse(33, -53, 12, 5, cream, transparent, 0, .89) +
    glint(-51, -35, 1.52))
}

function otherSide() {
  return clip(ground(blue) +
    repeat(22, i => mark(`M${30 + i * 18} 8q10 102 -16 228`, aqua, i * 3 % 5 + 1, .38)) +
    bead(89, 81, .52, false) + bead(80, 177, .17, false) +
    bead(343, 169, .42, false) + bead(323, 50, .21, false) +
    bead(215, 119, 1.11, true) +
    repeat(18, i => bubble(65 + i * 123 % 287, 18 + i * 71 % 207, i % 5 + 1)) +
    glint(313, 115) + glint(115, 191, 1.3) + glint(73, 149, .83))
}

function secondShadow() {
  return clip(ground(sky) + dot(257, 71, 142, glow) +
    wash('M0 0H420V53Q377 49 311 62T190 51T83 57L0 49Z', sea) +
    repeat(13, i => mark(`M${i * 72 % 361} ${27 + i * 7 % 27}q14-4 30 0t22 0`, cream, 1.5, .63)) +
    repeat(5, i => wash(`M${161 + i * 19} 47l12 8l-127 167l-38 -10Z`, cream, .18)) +
    clouds() + whale(211, 102, 1.22, -6) + whale(277, 153, .53, -7) +
    path('M0 190L59 182L111 197L128 190L151 202L118 220L97 249H0Z', stone) +
    traveler(110, 192, .79) + hatched(69, 187, 9, 22, 10, 4) +
    repeat(13, i => bubble(215 + i * 56 % 105, 102 + i * 19 % 83, i % 3 + 1.2)) +
    glint(303, 157, .72) + glint(267, 135, .54))
}

// The illustration at index zero belongs to the empty journal.
const illustrations = [
  opening, reflection, lanterns, toll, windslope, clockwork, upwardRain, seams,
  climbingFoam, minnows, fretwork, arch, updraft, fullSail, photo,
  cloudseat, silence, otherSide, secondShadow,
]

export function plate(id: number) {
  return frame(id, illustrations[id]())
}
