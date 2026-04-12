# 首页文案与第三屏卡片配置手册

## 目的

这份文档只回答两类维护问题：

1. 首页和站点相关文字配置分别在哪些文件。
2. 第三屏卡片配置文件在哪，以及每个字段会在页面哪个位置生效。

当前仓库的真实配置源以 `src/config/` 为准；页面组件负责读取配置，不直接硬编码主要展示内容。

## 配置文件地图

### 首页与站点文案

- `src/config/home.ts`
  - 首页 Hero 主文案。
  - 首页 unsupported gate 文案。
  - 第二屏宇航员插屏文案。
  - 第四屏 Firewall 展示页文案。
  - narrative 过渡页文案。
  - 第一屏海报式站点文字标识 `hero.nav.label / hero.nav.name`。
- `src/config/hero-scene.ts`
  - 第一屏右上角场景标签 `heroSceneConfig.sceneLabel`，例如当前的 `Orbital Poster Hero`。
- `src/config/site.ts`
  - 浏览器网页标题。
  - 站点级标题、SEO、全局主文案。
- `src/config/socials.ts`
  - 独立社交入口配置，供站点其他位置复用。
- `src/config/motion.ts`
  - 第二屏图形 logo 资源路径 `motionConfig.narrative.identity.src`。
- `app/layout.tsx`
  - 把 `siteConfig.seo.title` 挂到 Next.js metadata。

### 第三屏卡片与展示文案

- `src/config/showcase.ts`
  - 第三屏 `showcaseConfig.section`：标题、副标题、说明、页脚、默认 CTA。
  - 第三屏 `showcaseConfig.groups`：卡片分类元数据。
  - 第三屏 `showcaseConfig.items`：所有卡片数据、跳转目标、卡面皮肤和 code 容器输入。

### 运行参数与样式映射

- `src/config/motion.ts`
  - 第三屏双轨、scanner、粒子、卡片尺寸、轨道位置等运行时参数。
- `components/sections/projects-showcase-section.tsx`
  - 第三屏卡片字段如何落位到正面卡面和链接行为。
- `lib/showcase/track-stream-controller.ts`
  - `surface.serial`、`surface.codeRows`、`surface.variant`、`surface.palette` 如何被转成 ASCII code 容器内容。
- `app/globals.css`
  - `data-layout` 和 `data-variant` 真正对应的卡片样式规则。

## 首页文案配置说明

### `src/config/home.ts`

这个文件当前包含三组首页内容：

- `homeConfig.hero`
  - 第一屏 Hero 的主文案层：眉标、标题、说明、海报说明、滚动提示。
- `homeConfig.unsupported`
  - 不支持环境的整页拦截文案，包括桌面端限制、WebGL 不可用、reduced motion 提示。
- `homeConfig.narrative`
  - 第二屏 narrative 的 `id`、下一屏锚点、眉标、标题和离场提示。

如果你只是要改首页左侧那组主海报文案，通常先看这个文件，而不是组件文件。

### `src/config/hero-scene.ts`

这个文件除了控制第一页 3D 场景，也包含第一页右上角的小场景标签：

- `heroSceneConfig.sceneLabel`
  - 当前就是 `Orbital Poster Hero`。

它会在 `HeroPosterOverlay` 的右上角胶囊标签中显示，所以如果你要改的正是 `Orbital Poster Hero` 这句，应该改这里，而不是 `homeConfig.hero.eyebrow`。

### `src/config/site.ts`

这个文件用于站点级标题、SEO 或其他全局文案。它不直接控制第三屏卡片，但属于“站点相关文字配置”的主要入口。

### `src/config/socials.ts`

这个文件是独立社交入口配置，适合放可复用的外链资料。第三屏当前卡片本身仍以 `src/config/showcase.ts` 为直接数据源，但如果未来要把社交入口统一抽离，这里是优先入口。
### 网页标题与 logo 在哪配置

#### 浏览器网页标题

当前网页标题的真实配置入口是 `src/config/site.ts`：

- `siteConfig.title`
  - 站点级标题文案。
- `siteConfig.seo.title`
  - 当前真正挂到浏览器标题和 Open Graph 的标题。

运行时接线在 `app/layout.tsx`：

- `metadata.title = siteConfig.seo.title`
- `openGraph.title = siteConfig.seo.title`

如果你要改浏览器标签页标题，优先改 `siteConfig.seo.title`。

#### 当前项目里的“logo”分两种理解

1. 首屏文字标识

如果你说的是第一页左上那组海报式文字标识，它不来自单独图片资源，而是来自 `src/config/home.ts`：

- `homeConfig.hero.nav.label`
  - 小号标签文字。
- `homeConfig.hero.nav.name`
  - 主名称文字。

2. 第二屏图形 logo

如果你说的是第二屏顶部那张图形标识，它的资源入口在 `src/config/motion.ts`：

- `motionConfig.narrative.identity.src`
  - 当前指向第二屏 logo 资源。

这个资源会在 `components/sections/narrative-motion-section.tsx` 中被读取并渲染。

#### 当前浏览器 tab icon 的配置位置

当前浏览器 tab icon 已经通过 `app/icon.svg` 提供。

也就是说：

- 浏览器标题来自 `src/config/site.ts`。
- 第一屏文字标识来自 `src/config/home.ts`。
- 第二屏图形标识来自 `src/config/motion.ts`。
- 浏览器 tab icon 则是 `app/icon.svg` 这个 App Router 文件级元数据资源。

如果后续要更换浏览器图标，优先直接替换 `app/icon.svg`；这类资源不走 `src/config/`。

## 第三屏卡片配置文件

第三屏卡片配置文件是：`src/config/showcase.ts`。

它导出 `showcaseConfig`，主要分成三部分：

- `showcaseConfig.section`
- `showcaseConfig.groups`
- `showcaseConfig.items`

### `showcaseConfig.section`

这一层控制第三屏整体文案，而不是单张卡片：

- `id`
  - 第三屏 section 的 DOM 标识。
- `eyebrow`
  - 中央信息条的前半段眉标。
- `title`
  - 左侧主标题。
- `description`
  - 中央信息条的后半段说明。
- `footer.copyright`
  - 底部页脚左侧文字。
- `footer.icpRecord`
  - ICP 备案信息，可选链接。
- `footer.publicSecurityRecord`
  - 公安备案信息、可选链接和图标资源。
- `defaultCtaLabels`
  - 第三屏卡片默认 CTA 文案。
  - 当某张卡片没写 `ctaLabel` 时，会按 `item.type` 回退到这里：
    - `project` -> 默认项目 CTA
    - `achievement` -> 默认成果 CTA
    - `social` -> 默认入口 CTA

### `showcaseConfig.groups`

这一层是卡片分类元数据，不直接决定卡面样式，但会参与分类语义和部分 fallback 文案：

- `id`
  - 分组唯一标识。
  - `items[*].groupId` 必须命中这里已有的 `id`。
- `label`
  - 分组标签。
  - 在某些 fallback 场景下会参与卡片品牌或说明语义。
- `description`
  - 分组文字说明，主要用于内容组织和后续维护理解。

### `showcaseConfig.items`

这一层是真正的第三屏卡片数据源。组件会先按 `order` 排序，再混排到上下两条轨道。

## 第三屏卡片公共字段解读

以下字段适用于 `project / achievement / social` 三类卡片。

### `type`

决定卡片类型，以及顶部类型标签：

- `project` -> `Project`
- `achievement` -> `Proof`
- `social` -> `Link`

它也决定后续哪些扩展字段会被读取，以及默认 CTA 回退到哪类。

### `groupId`

卡片所属分组，必须对应 `showcaseConfig.groups[*].id`。

它本身不直接画在卡面上，但会影响分组语义；当某些文案需要 fallback 时，也会参考所属 group 的 `label`。

### `slug`

卡片唯一标识，主要用于：

- 运行时生成唯一 key。
- 后续维护时快速定位某张卡片。
- 避免混排复制时实例冲突。

它不是用户可见文案，但必须保持唯一、稳定、可搜索。

### `order`

第三屏全局排序依据。

组件会先按 `order` 升序排序，再拆分到上下两轨，所以它直接决定整屏卡片的混排顺序。

### `title`

卡面主标题，也就是正面卡片中最醒目的大标题。

### `description`

当前主要承担数据语义和内容说明作用。第三屏正面卡面不会把它作为大段正文直接展示，所以它更像维护字段和未来扩展字段，而不是当前主视觉文字。

### `tags`

优先参与卡片底部 lead 信息拼接。

当前实现会优先取前两个 tag，组成封面左下角的引导信息；如果没有可用 tag，才会退回到别的来源。

### `status`

状态字段。

当前主要用于非 `achievement` 卡片的左下 footer：

- `project` 和 `social` 默认左下显示 `status`
- `achievement` 左下会被 `proof` 覆盖，因此 `status` 不作为左下主显示

### `href`

卡片点击后跳转的目标地址。第三屏卡片是可点击的整张链接面板。

### `target`

可选跳转目标：

- `_blank`
  - 新窗口打开。
- `_self`
  - 当前页打开。

如果不写，运行时会按链接类型推断：

- `#`、`/`、`mailto:` 默认 `_self`
- 其他外链默认 `_blank`

### `layout`

只影响信息密度和文字排版，不负责主要视觉皮肤。

当前三档含义：

- `feature`
  - 主标题更大，适合主案例或重点项目。
- `standard`
  - 默认密度。
- `compact`
  - 标题、meta、footer 字号更紧，整体更收。

它通过卡片根节点上的 `data-layout` 触发样式规则：

- `feature` 会放大标题。
- `compact` 会收紧标题宽度，并降低 system label、meta、footer 的字号。

### `surface`

第三屏最重要的卡面表皮配置。

它同时控制两件事：

1. 正面 normal 卡片的视觉皮肤。
2. 背面 `card-ascii` code 容器的源码内容来源。

`surface` 的详细解释见后面的单独章节。

### `ctaLabel`

可选 CTA 文案覆盖字段。

- 写了：优先显示该卡自己的 CTA。
- 不写：回退到 `showcaseConfig.section.defaultCtaLabels[item.type]`。

它显示在卡片右下角 footer 的第二行。

## 三种卡片类型的扩展字段

### `project`

`project` 卡片会额外读取：

- `role`
  - 显示在中部 meta 行。
- `timeframe`
  - 显示在右下 footer。

适合放项目角色、职责、案例时间段。

### `achievement`

`achievement` 卡片会额外读取：

- `metric`
  - 显示在中部 meta 行。
- `timeframe`
  - 显示在右下 footer。
- `proof`
  - 显示在左下 footer，替代普通卡片的 `status`。

适合放成果指标、完成时间和证明语句。

### `social`

`social` 卡片会额外读取：

- `platform`
  - 显示在顶部 brand 区域。
- `handle`
  - 作为中部 meta 行来源，也承担社交身份语义。
- `metric`
  - 显示在右下 footer。

适合放 GitHub、Portfolio 等外部入口。

## `surface` 详细解释

`surface` 的结构是：

- `variant`
- `palette`
- `serial`
- `codeRows`

### `surface.variant`

`variant` 不是自由布局开关，而是卡片皮肤预设选择器。

运行时会把它写到卡片根节点的 `data-variant` 上，再由 `app/globals.css` 选择对应预设样式。

当前 8 个值的大致视觉含义：

- `mist-white`
  - 浅色雾面白卡，整体更轻、更干净。
- `split-band`
  - 上浅下深的分带卡面，强调上下分区。
- `blue-orb`
  - 深色底 + 蓝色球形辉光，更偏冷色科技感。
- `sunrise-fade`
  - 浅暖到冷蓝的渐变卡，整体更明亮。
- `ember-black`
  - 深色炭黑底 + 暖橙余烬感，整体更重。
- `obsidian-top`
  - 上深下浅的黑曜分层卡，更适合作为主案例面。
- `platinum-mono`
  - 铂金灰白单色系，金属感更强、对比更克制。
- `ice-halo`
  - 偏冷白和冰蓝辉光的轻亮卡面。

如果你要换卡片整体气质，优先改 `variant`，而不是先拆 CSS。

### `surface.palette`

`palette` 会映射成一组 CSS 变量：

- `base` -> `--surface-base`
- `panel` -> `--surface-panel`
- `accent` -> `--surface-accent`
- `secondary` -> `--surface-secondary`
- `glow` -> `--surface-glow`
- `code` -> `--surface-code`
- `ink` -> `--surface-ink`

这些颜色大致控制：

- `base`
  - 卡面主底色。
- `panel`
  - 深色面、下沉区或暗部层次。
- `accent`
  - 暖高光、主强调色。
- `secondary`
  - 冷副色或辅助发光层。
- `glow`
  - 卡面辉光和 halo 感。
- `code`
  - ASCII code 容器的代码主色倾向。
- `ink`
  - 正面卡片正文墨色基准。

如果 `variant` 决定了“皮肤结构”，那 `palette` 决定的就是“这张皮肤里的色系”。

### `surface.serial`

`serial` 有两层用途：

- 先被格式化为卡面系统标签。
- 同时进入 ASCII code library，参与 code 容器文本生成。

也就是说，它不是单纯的展示编号，而是第三屏卡片身份和代码纹理的一部分。

### `surface.codeRows`

`codeRows` 不会以普通正文直接渲染在正面卡片上。

它的实际用途是：

- 作为第三屏 `card-ascii` 的源码片段输入。
- 和 `serial`、`variant`、`palette` 一起，被 `track-stream-controller.ts` 拼成一组 code library。
- 再生成满铺在 code 容器中的 ASCII 文本内容。

如果你想改变扫描后 code 面的语义和技术气质，优先改 `codeRows`。

## 第三屏字段与页面槽位速查

### 顶部区域

- `platform` 或品牌 fallback -> 顶部左侧 brand
- `type` -> 顶部右侧类型标签

### 中部区域

- `surface.serial` 处理后的结果 -> system label
- `title` -> 主标题
- `role / metric / handle` -> meta 行

### 底部左侧

- `tags` 前两个 -> lead 信息优先来源
- `proof` 或 `status` -> 左下第二行

### 底部右侧

- `timeframe` 或 `metric` -> 右下第一行
- `ctaLabel` 或默认 CTA -> 右下第二行

### 扫描后 code 容器

- `surface.variant`
- `surface.palette`
- `surface.serial`
- `surface.codeRows`

以上四项会共同影响 `card-ascii` 的代码内容和色彩气质。

## 安全修改规则

- 新增第三屏卡片时，优先只改 `src/config/showcase.ts`。
- `slug` 必须保持唯一，避免实例 key 和维护定位冲突。
- `groupId` 必须先在 `showcaseConfig.groups` 中存在。
- `order` 直接决定双轨混排顺序，调整前先确认前后关系。
- 想换卡面皮肤，优先改 `surface.variant`。
- 想微调色系，优先改 `surface.palette`。
- 想改扫描后的 code 面语义，优先改 `surface.codeRows` 和 `surface.serial`。
- 想覆盖按钮文案，再写 `ctaLabel`；否则默认走 `section.defaultCtaLabels`。
- 如果只是要改首页文案，不要去改第三屏组件，优先改 `src/config/home.ts`。

## 维护建议

- 改文案先看 `src/config/home.ts` 和 `src/config/showcase.ts`，不要先改组件。
- 改第三屏卡片时，先判断自己是在改：内容、排序、皮肤、配色，还是 code 面；每类都有对应字段，不要混改。
- 如果后续卡片类型新增，不仅要补 `src/config/showcase.ts` 的类型，还要同步核对 `projects-showcase-section.tsx` 的字段落位逻辑。



