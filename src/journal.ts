import './journal.css'
import { plate } from './journal/plates'

type Region = '钟楼村' | '观鲸台' | '白帆栈道' | '倒悬灯塔'
type Entry = [title: string, region: Region, line: string, afterthought: string]

// IDs are save keys. The reader only ever sees the order in which they found things.
const entries: Record<number, Entry> = {
  1: ['先到的鲸影', '钟楼村', '一尾鲸游过我鞋尖前的积水。', '等我抬头，天空才慢慢暗下来。'],
  2: ['提灯的小客', '钟楼村', '湿脚印在矮墙背后拐了个弯。', '几只寄居蟹举着浮球，照亮一条旧航线。'],
  3: ['回航的钟声', '钟楼村', '我攥紧鲸鳍形的木片，拉响了钟。', '远处的海面折回一道弯弯的白浪。'],
  4: ['逆风开花', '钟楼村', '风往山下吹，花粉却往山上走。', '拨开草丛，脚下多了一条金色的小径。'],
  5: ['搁浅的发条船', '观鲸台', '望远镜里，鲸腹的藤壶挤成一座码头。', '一艘小船搁在那儿，发条还没走完。'],
  6: ['穿过木板的雨', '观鲸台', '躲在台下避雨，竟淋湿了下巴。', '一串水珠拐了个弯，钻进木板缝里。'],
  7: ['帆布上的针脚', '白帆栈道', '帆的背面藏着一小段蓝线。', '针脚时密时疏，收尾打了个水手结。'],
  8: ['攀岩的泡沫', '白帆栈道', '一串泡沫结伴爬上了岩壁。', '它们绕开的地方，恰好能容我穿过。'],
  9: ['玻璃鱼群', '白帆栈道', '我屏住呼吸，等水纹一圈圈退尽。', '石头的倒影里游出几尾透明的鱼。'],
  10: ['铜花里的鲸', '钟楼村', '远处的灯光穿过钟架的镂空花纹。', '一只小小的鲸，正好落在手心。'],
  11: ['花瓣引路', '钟楼村', '攀上缠满藤蔓的石阶，花瓣忽然散开。', '穿过拱门，栈道就在钟楼的另一边。'],
  12: ['一羽侧风', '倒悬灯塔', '一片白羽横着飞出了雨幕。', '我跟着它，落在塔背后的窄台上。'],
  13: ['三帆一鲸', '倒悬灯塔', '从灯背后望下去，三面白帆缝成一尾鲸。', '它扬起的尾尖，正指着一座桥墩。'],
  14: ['脚下的海', '白帆栈道', '旧船舱里挂着一张褪色的照片。', '我认得岸边的屋顶。那时海还在脚下。'],
  15: ['枕云石', '白帆栈道', '贝壳一路飘到洞顶的石阶旁。', '我在最高处坐了很久，等一朵云擦过膝头。'],
  16: ['无声的钟', '钟楼村', '鲸影笼住屋顶，钟摆停在了半空。', '我没听见声音，却看见钟声在海上荡开。'],
  17: ['海的另一面', '倒悬灯塔', '展开斗篷，滑过一帘悬空的水珠。', '每一滴里，都有一座泊着小船的旧港。'],
  18: ['第二道影子', '钟楼村', '我又在岔口看到了那道小小的影子。', '这回，小鲸从大鲸身下翻出来，陪我绕过岬角。'],
}

export const titles: Record<number, string> = Object.fromEntries(
  Object.entries(entries).map(([id, entry]) => [id, entry[0]]),
)

const glyphs = {
  钟楼村: 'M4 17C8 14 4 5 12 5S16 14 20 17ZM10 20Q12 23 14 20M12 5V2M7 14H17',
  观鲸台: 'M2 10L19 3L21 10L3 13ZM6 9L7 12M15 5L17 10M12 12L6 21M12 12L18 21',
  白帆栈道: 'M3 17Q5 22 12 21Q19 21 21 17ZM12 17V2L5 14H12M15 7L20 14H15Z',
  倒悬灯塔: 'M4 3H20M8 3L10 14H14L16 3M7 14H17M9 14V18L12 21L15 18V14M6 17H3M18 17H21M9 7L15 9',
  close: 'M5 5L19 19M5 19L19 5',
  previous: 'M21 12H3L10 5M3 12L10 19',
  next: 'M3 12H21L14 5M21 12L14 19',
}

function glyph(name: keyof typeof glyphs) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"
    stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]}"/></svg>`
}

const rose = `<svg class="folio-rose" viewBox="-64 -64 128 128" aria-hidden="true">
  <g stroke="currentColor" stroke-width=".8" fill="none">
    <circle r="44"/><circle r="48"/><circle r="38" stroke-width="6" stroke-dasharray=".8 4.174"/>
    ${Array.from({ length: 8 }, (_, i) => `
      <g transform="rotate(${i * 45}) scale(${i % 2 ? '.61' : '1'})">
        <path d="M0-63L-8-8L0 0L8-8Z" fill="var(--paper)"/>
        <path d="M0-63L-8-8L0 0Z" fill="currentColor"/>
      </g>`).join('')}
    <circle r="6" fill="var(--paper)"/><circle r="3" fill="currentColor"/>
  </g></svg>`

const crest = `<svg class="folio-crest" viewBox="0 0 260 76" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="130" cy="41" r="31" stroke-dasharray="1 4"/>
    <path d="M98 22L90 19M162 22L170 19M130 2V10M121 9L120 5M139 9L140 5"/>
    <path d="M121 58C126 48 118 42 110 39Q95 36 89 15C105 26 120 13 130 29C141 14 156 26 171 15Q166 35 150 39C141 42 134 48 139 58Z" fill="currentColor"/>
    <path d="M95 22C108 30 119 22 127 34M134 34Q138 25 153 25M107 31Q124 33 127 45M138 38L147 32" stroke="var(--paper)"/>
    <path d="M11 53H79Q90 48 103 54T125 54T147 54T169 54H249M58 60H85Q95 56 109 60T131 60T152 60T175 60H202M109 65Q115 63 127 65T151 65" fill="var(--paper)" stroke-width="1.6"/>
    <path d="M45 40Q51 37 56 43Q60 36 68 37M62 30Q65 29 69 32Q72 27 78 28M189 38Q194 36 199 41Q203 34 209 35"/>
  </g></svg>`

export function createJournal(onClose: () => void) {
  const root = document.createElement('div')
  root.id = 'whale-journal'
  root.hidden = true
  root.innerHTML = `
    <div class="folio-book" role="dialog" aria-modal="true" aria-labelledby="folio-title">
      <section class="folio-index">
        <header>
          ${crest}
          <h2 id="folio-title">冒险图鉴</h2>
          <div class="folio-subtitle">倒悬鲸海</div>
        </header>
        <nav aria-label="发现目录"></nav>
        <div class="folio-blank">${rose}</div>
      </section>
      <section class="folio-leaf">
        <button type="button" class="folio-close" aria-label="收起图鉴">${glyph('close')}</button>
        <article aria-live="polite" aria-atomic="true"></article>
        <footer>
          <button type="button" class="folio-prev" aria-keyshortcuts="ArrowLeft">${glyph('previous')}上一篇</button>
          ${rose}
          <button type="button" class="folio-next" aria-keyshortcuts="ArrowRight">下一篇${glyph('next')}</button>
        </footer>
      </section>
    </div>`
  document.body.appendChild(root)

  const index = root.querySelector('nav')!
  const article = root.querySelector('article')!
  const exit = root.querySelector<HTMLButtonElement>('.folio-close')!
  const prev = root.querySelector<HTMLButtonElement>('.folio-prev')!
  const next = root.querySelector<HTMLButtonElement>('.folio-next')!
  let history: number[] = []
  let page = -1
  let priorFocus: HTMLElement | null = null

  function turn(to: number) {
    if (to < 0 || to >= history.length) return
    const old = index.children[page]
    old?.removeAttribute('aria-current')
    page = to
    const current = index.children[page] as HTMLButtonElement
    current.setAttribute('aria-current', 'page')
    current.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const id = history[page]
    const [title, region, first, last] = entries[id]
    article.innerHTML = `
      <div class="folio-place">${glyph(region)}${region}</div>
      ${plate(id)}
      <h3>${title}</h3>
      <p>${first}<br>${last}</p>`
    prev.disabled = page === 0
    next.disabled = page === history.length - 1
  }

  exit.onclick = onClose
  root.addEventListener('click', (event) => {
    if (event.target === root) onClose()
  })
  prev.onclick = () => turn(page - 1)
  next.onclick = () => turn(page + 1)

  const onKey = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key
    if (key === 'Tab') {
      const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button:enabled'))
      const position = buttons.findIndex((button) => button === document.activeElement)
      const target = position < 0 ? 0 : (position + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length
      buttons[target].focus()
    } else if (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'PageUp') turn(page - 1)
    else if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'PageDown') turn(page + 1)
    else if (key === 'Home') turn(0)
    else if (key === 'End') turn(history.length - 1)
    else return
    event.preventDefault()
    if (key !== 'Tab' && index.contains(document.activeElement)) {
      ;(index.children[page] as HTMLButtonElement)?.focus({ preventScroll: true })
    }
  }

  return {
    open(ids: number[]) {
      history = [...new Set(ids)].filter((id) => Number.isInteger(id) && Object.hasOwn(entries, id))
      index.replaceChildren()
      page = -1
      for (const [i, id] of history.entries()) {
        const [title, location] = entries[id]
        const button = document.createElement('button')
        button.type = 'button'
        button.innerHTML = `${glyph(location)}<span>${title}</span><i></i><small>${location}</small>`
        button.onclick = () => turn(i)
        index.appendChild(button)
      }
      if (root.hidden) priorFocus = document.activeElement as HTMLElement | null
      root.classList.toggle('folio-empty', !history.length)
      root.classList.toggle('folio-single', history.length < 2)
      root.hidden = false
      exit.focus({ preventScroll: true })
      if (history.length) {
        turn(history.length - 1)
      } else {
        prev.disabled = next.disabled = true
        article.innerHTML = `
          ${plate(0)}
          <h3>空白的一页</h3>
          <p>海风翻开了手记。<br>在海湾遇见的奇景，会一笔一笔留在这里。</p>`
      }
      window.addEventListener('keydown', onKey)
    },
    close() {
      if (root.hidden) return
      window.removeEventListener('keydown', onKey)
      root.hidden = true
      priorFocus?.focus({ preventScroll: true })
      priorFocus = null
    },
  }
}
