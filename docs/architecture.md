# Architecture

## 目标

当前架构服务于一个可持续扩展的个人宣传主页，重点是把电影海报式首屏、桌面端 full-only 的第二屏 Firewatch 官方 9 层 PNG 直连 keyart 舞台，以及第三屏全屏交互式 showcase stage 隔离开。

## 分层

- `app/`: 路由与页面入口，只负责装配。
- `components/sections/`: 首页分屏区块，每个 section 独立演进。
- `components/three/`: 首屏 3D 场景组件。
- `src/config/`: 统一管理文案、链接、展示数据、性能策略与场景配置。
- `hooks/` 与 `lib/`: 兼容性检测、挂载节奏与滚动插值工具。

## 首页结构

- `HomePageGate`: 首页总入口，先判断当前环境是否满足桌面端、WebGL 和 reduced motion 访问条件，再决定渲染 full 首页或整页兼容性提示。
- `HomeUnsupportedStage`: 非桌面设备、无 WebGL 或系统 reduced motion 时的整页提示页。
- `Hero3DSection`: full 模式下的首屏总入口；支持环境下尽早挂载 Canvas，并让背景、地球、空间站和 EVA 在同一套 3D 世界里按 prepared -> visible 两阶段接管。首屏现在额外带有 `active / cooling / sleeping / warming` 生命周期，用于滑出后冻结渲染、滑回时平滑唤醒。
- `HeroPosterOverlay`: 海报式标题层，只保留顶部标签、主标题、简介和滚动提示。
- `HeroCanvas`: 首屏 Canvas 挂载与 full 场景入口；启动期只做内部 DPR / antialias 节流，并把 station / astronaut 的准备态与可见态拆开，避免 reveal 当帧才做重初始化。首页滑出主视区后会把 Canvas 切到 `frameloop="never"` 的 sleeping 状态，返回时先 warming 再回 full。
- `HeroScene`: 首屏 3D 场景本体，负责镜头、灯光、纹理化银河/星云背景、软边星点、streak 远景流量和构图调度。
- `NarrativeMotionSection`: 第二屏桌面端 full-only 的 Firewatch 官方 PNG keyart 舞台。它把 Hero 的离港势能接成一段 `离港薄幕 -> 官网 9 层 keyart -> 独立 Ishimura 标识 -> 右下角角标 -> 黑岩 handoff` 的连续滚动转场。
- `ProjectsShowcaseSection`: 第三屏全屏双轨 scanner card stream；以配置驱动的交错分轨卡片实例为唯一数据源，并在客户端运行由双 TrackStreamController 和独立 ParticleScannerSystem 组成的第三屏子系统、错位双 scanner light bar、normal/ascii 裁切和直接跳转。

## 第二屏运行方式

- 第二屏是 `300vh` 外层加 `100vh sticky stage` 的纯滚动 keyart 舞台。
- 滚动在第二屏内部只负责控制：
  - Hero 离场薄幕揭开
  - 9 张 PNG 按官网速度 `2 / 5 / 11 / 16 / 26 / 36 / 49 / 69 / 100` 做纵向位移
  - 石村号标识与右下角文案通过相同 reveal 区间进入、共同离场的透明度
  - 在露层前更早开始的黑岩 handoff
- 第二屏桌面端的主构图来自同一套 `3500x1038` 官网分层 PNG；当前不再对 PNG 做暮色蓝调色、横向漂移或缩放呼吸，桌面 full 模式的真值仍是认可过的官网 keyart 节奏。

## 第三屏运行方式

- 第三屏保留 `projects-showcase` anchor 和 `ProjectsShowcaseSection` 文件命名，但运行语义已经切成一个 `100vh` 的全屏双轨 scanner card stream，且两条轨道默认反向巡航。
- 第三屏数据只从 `src/config/showcase.ts` 读取：section 文案、分组标签、卡片字段、外链目标和 `surface` 程序化表皮都集中在一处。
- 第三屏运行时不会把项目数据复制到组件内部，而是：
  - 读取 `showcase.items`
  - 生成有限数量的可视循环实例
  - 保持统一尺寸的横向封面卡，并交错拆分到上下两条循环轨道
  - 用源项目式 `velocity + direction + friction + minCruise` 规则驱动双向惯性
  - 把拖拽输入直接映射到横向 card line
  - 在错位双 scanner light bar 上按轨驱动 `card-normal / card-ascii` 双层裁切，并允许上下轨分别定义 code reveal 方向
  - 让 rail 粒子强度、粒子数和 fade zone 按 base/scan target 过渡，而不是使用单组常量
  - 让蓝色轨道 drifter 只挂在 card stream 高度带附近，而不是铺整页背景 ambient 粒子
  - 让 `card-ascii` 退化成静态纯 code 容器，不再保留代码版银行卡壳层
  - 点击卡片时直接按 href / target 导航
- 第三屏背景层仍是平面运行时，不引入新的 3D 场景；当前主要由纯 CSS 深色品牌底、错位双 scanner glow、blue drifter、transition 粒子和程序化卡面组成。

## 配置边界

- `src/config/home.ts` 负责 hero、unsupported、narrative 的文案与区块结构；第二屏 narrative 当前只保留 `eyebrow / headline / exitHint`，并把文案块锚到右下角。
- `src/config/showcase.ts` 负责第三屏 section 文案、分组元数据、mixed showcase items、每张卡片的 `href / target / surface`，以及类型差异字段。
- `src/config/hero-scene.ts` 负责 Hero 的地球纹理栈、深空背景、星点 sprite、模型路径、镜头、自转、EVA 轨道和资产署名元数据。
- `src/config/motion.ts` 负责 full 模式运行参数、Hero 的 `warmup / prepared / reveal` 节奏与 sleep/wake 阈值、第二屏桌面舞台 token，以及第三屏的 `tracks[*].defaultDirection / laneOffsetY / scannerOffsetPercent / asciiRevealSide / seamSide`、`copyDesktopAnchor / copyMobileAnchor / streamBaseSpeed / railBaseIntensity / railScanIntensity / railBaseParticles / railScanParticles / railTransitionSpeed / trackDrifterCount` 等 scanner stage token。

## 第三屏资产策略

- 第三屏当前不读取 `public/showcase/` 之类的外部卡面目录。
- 卡片表皮完全由配置、渐变、纯色块、程序化 code rows 和 scanner 粒子动画组成。
- 标题、说明、状态、标签和跳转提示全部作为组件层文字叠加，不把文案烘焙进图片。
- `card-normal` 当前按项目 / 成果 / 社交封面处理，不再保留银行卡号、芯片或卡组织标识等金融化构件。
- 如果后续再次引入第三方第三屏资源，需把本地路径、来源 URL、作者、许可证和加工说明同步记录到 `docs/asset-attribution.md`。

## 第二屏资产策略

- 第二屏运行时直接读取 `public/png/` 下的用户提供官方视差 PNG 分层。
- 当前主实现为：
  - `parallax0.png` 到 `parallax8.png` 的官网式 9 层 keyart 速度栈
  - 一张去标识副本 `parallax2-clean.png`
  - 一张本地重绘的独立石村号标识 `public/graphics/ishimura-identity.svg`
  - 一张由 `parallax8` 底部裁出的连续底带 `public/png/parallax8-bottom-strip.png`
  - 一个运行时 cleanup patch 和黑岩 handoff matte
- 旧的 `public/textures/narrative/` 本地 SVG 景片已不再作为第二屏运行时资产。







