# Architecture

## 目标

当前架构服务于一个可持续扩展的个人宣传主页，重点是把电影海报式首屏、首屏后的独立宇航员人物插屏、桌面端 full-only 的 Firewatch 官方 9 层 PNG keyart 舞台，以及最后的全屏交互式 showcase stage 隔离开。

## 分层

- `app/`: 路由与页面入口，只负责装配。
- `components/sections/`: 首页分屏区块，每个 section 独立演进。
- `components/three/`: 首屏 3D 场景组件。
- `src/config/`: 统一管理文案、链接、展示数据、性能策略与场景配置。
- `hooks/` 与 `lib/`: 兼容性检测、挂载节奏与滚动插值工具。

## 首页结构

- `HomePageGate`: 首页总入口，先判断当前环境是否满足桌面端、WebGL 和 reduced motion 访问条件，再决定渲染 full 首页或整页兼容性提示。full 模式下会在幕布阶段的首个 idle 窗口预取后续三屏 chunk，并把真实挂载延后到幕布离场后，避免 below-the-fold 逻辑进入首页初始包。
- `HomeUnsupportedStage`: 非桌面设备、无 WebGL 或系统 reduced motion 时的整页提示页。
- `HomeCurtainLoader`: full 首页分支内的五段幕布加载层；兼容性 gate 未通过时不挂载。它至少播放 3 秒倒计时，并等待 Hero readiness 变为就绪后按左到右阶梯式上拉离场。
- `Hero3DSection`: full 模式下的首屏总入口；支持环境下尽早挂载 Canvas，并让背景、地球、空间站和 EVA 在同一套 3D 世界里按 prepared -> mounted -> visible 三阶段接管。首屏现在额外带有 `active / cooling / sleeping / warming` 生命周期，用于滑出后冻结渲染、滑回时平滑唤醒；Hero 资源 readiness 也改成聚合真实场景子树 mounted 信号，不再并行跑第二套手动预热 loader。
- `HeroPosterOverlay`: 海报式标题层，只保留顶部标签、主标题、简介和滚动提示。
- `HeroCanvas`: 首屏 Canvas 挂载与 full 场景入口；启动期只做内部 DPR / antialias 节流，并把 station / astronaut 的准备态、挂载态与可见态拆开。幕布 readiness 现在只等待背景、地球和空间站 hidden mount，EVA 会在 station intro settled 之后才真正挂进树里，再按 `motion.hero.astronautRevealDelayMs` 延后显示。幕布仍覆盖首屏时只跑 reduced budget，首页滑出主视区或标签页进入后台后会把 Canvas 切到 `frameloop="never"` 的 sleeping 状态，返回时先 warming 再回 full。
- `AstronautShowcaseSection`: 插在 Hero 和 narrative 之间的独立人物展示页；采用 `180vh` 外层加 `100vh sticky stage`，右上角极简文案，内部挂一套独立的宇航员 Canvas / Scene / Rig，不复用 Hero 的模型挂载和材质修复链路。当前 stage 顶层额外提供一层 DOM pointer input，把 sticky 区域鼠标映射到 portrait-biased 的 `[-1, 1]` 标准化空间，并通过稳定 ref/controller 向 3D 层透传 `inside / raw / smoothed / velocity / dwellZone / timeSinceEnter/Leave` 等输入，不依赖 React 高频重渲染；第二屏可见背景当前不再依赖 nebula 贴图平面，而是在宇航员背后挂一层配置驱动的 `materialBackdrop` 全屏背板，并按当前相机视域自动放大覆盖整张屏幕。模型链路会把保留 mesh->material 绑定的 `bindingUrl` glTF 与带完整贴图材质定义的 `texturedUrl` glTF 在运行时合并，再基于最终 scene 的 `Head / Neck / Spine / Shoulders` 骨骼求 portrait state，并叠加一层配置化 `portraitTargetBias` 做艺术定向。双源合并后的材质会先按 `sourceReference` 写回原版 roughness / metalness / emissiveEnabled，再按 `lookdevProfiles.visor / whiteShellMetallic / whiteTrimDielectric / darkHard / darkSoft` 做展示层微调；其中 `emissiveEnabled` 当前只保留为诊断输入，不再在无 emissive 资源时自动合成自发光。Canvas renderer 明确使用 ACES tone mapping 和持续同步的 exposure 设置，场景内 analytical lights 会统一显式打向胸像 target；viewer-style `veil + distortion` 结构继续保留，但默认关闭，避免主动抬黑位和额外屏幕畸变。Canvas 首帧和运行时相机都只使用这份 portrait state；动画会在 rig 内去掉 `Hips / Spine` translation 轨道，并在准备阶段自动挑选更稳定的起始 pose 与 auto-fit distance，避免固定镜头下的人物漂移出框或只剩下半身。所有交互骨骼继续通过当前 skeleton bone map + `getObjectByName(...)` fallback 解析，不额外引入新的运行时依赖。
  - 第二屏现在额外带一层轻量 `active / sleeping` 生命周期：离开主视区并超过 sleep margin 后把 Canvas 切到 `frameloop="never"`，回到扩展视口后直接恢复渲染；这层只做休眠/恢复，不复制 Hero 的 `cooling / warming` 预算态。
- `FirewallShowcaseSection`: 插在 narrative 和 projects 之间的静态 3D 场景页；同样采用 `180vh` 外层加 `100vh sticky stage`，左上角配置驱动文案，内部只有 textured glTF、双向 directional lights 和自动循环镜头，不引入鼠标交互。该页默认使用以 source reference target 为锚点的手调中近景 interior framing，让塔楼主体保持在画面中心附近；只有这套构图失效时才回退到 source reference + fit-to-bounds 的保底链路。镜头只在 `holdRange` 内稳定播放，进入段、离开段、离屏和标签页隐藏时都会停止，并平滑回到基础构图。Canvas 额外带有独立的两态 `active / sleeping` 生命周期，离屏时直接停渲染。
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

- `src/config/home.ts` 负责 hero、astronautShowcase、curtainLoader、unsupported、narrative 的文案与区块结构；宇航员插屏当前只保留 `eyebrow / title / description` 三段文案，第二屏 narrative 继续只保留 `eyebrow / headline / exitHint`。
- `src/config/showcase.ts` 负责第三屏 section 文案、分组元数据、mixed showcase items、每张卡片的 `href / target / surface`、结构化页脚备案信息，以及类型差异字段。
- `src/config/hero-scene.ts` 负责 Hero 的地球纹理栈、深空背景、星点 sprite、模型路径、镜头、自转、EVA 轨道和资产署名元数据。
- `src/config/astronaut-scene.ts` 负责宇航员插屏的双源 glTF 路径、胸像构图参数、原版 `sourceViewer` 校准输入、程序化环境反射、三灯布局、practical lights、viewer-style 后期参数、tone mapping exposure、阴影参数、动画起始相位，以及双源材质合并后的 `sourceReference + lookdevProfiles` 运行参数。该文件同时负责第二屏 `background.materialBackdrop` 全屏背板的可见材质配置，以及宇航员交互骨骼的 canonical `interactionNodes` 别名表，作为 `Head / Neck / Spine / Shoulders / Arms / ForeArms / Hands` 等 additive 层的唯一节点真值。`sourceViewer` 当前是参考输入，不再被 1:1 套到本地 `Environment` 强度上；环境反射、主灯和 practical glow 需要在本地显示链里重新配平。
- `src/config/firewall-scene.ts` 负责中间 Firewall 展示页的 glTF 路径、以 source reference target 为主体锚点的手调中近景 interior framing、source reference fallback、双向主灯和舞台背景色；source reference 当前既承担 fallback/diagnostic，也提供默认塔楼主体锚点。该页不接宇航员的双源材质修复链，也不接项目页的 scanner 系统。
- `src/config/motion.ts` 负责 full 模式运行参数、Hero 的 `warmup / prepared / reveal` 节奏与 sleep/wake 阈值、幕布加载层倒计时 / 分片 / 阶梯上拉 token、宇航员插屏的 sticky / reveal / exit / cameraDrift / modelFloat token，以及交互系统的 `pointer / look / turn / inspect / gesture` token；这些 token 决定 pointer dead zone、recover damping、各骨骼 yaw/pitch 限幅、inspect dwell、gesture queue、min gap 和大动作 cooldown。第二屏桌面舞台 token，以及第三屏的 `tracks[*].defaultDirection / laneOffsetY / scannerOffsetPercent / asciiRevealSide / seamSide`、`copyDesktopAnchor / copyMobileAnchor / streamBaseSpeed / railBaseIntensity / railScanIntensity / railBaseParticles / railScanParticles / railTransitionSpeed / trackDrifterCount` 等 scanner stage token 仍继续放在同一份 motion 配置里。
  - 宇航员插屏的 motion token 现在还包含 `lifecycle.sleepEnterMarginPx / wakeEnterMarginPx`，只用于第二屏离屏休眠和回屏恢复，不参与 Hero 的四态资源预算。
  - Firewall 展示页的 motion token 额外包含 `lifecycle` 和 `cameraLoop`，前者只做离屏休眠，后者只控制自动镜头的循环幅度、周期与停止/恢复阻尼。

## 性能策略

- 运行时优先读取 `public/optimized/` 下的优化产物；原始源资源继续保留在 `public/` 供离线优化脚本再生成。
- Hero / Astronaut / Firewall 三个重场景都带开发态性能打点：
  - Hero 通过 `lib/hero-profiler.ts` 记录首屏准备与 reveal 节点
  - Astronaut / Firewall 通过 `lib/scene-performance.ts` 记录场景准备耗时与 sleeping -> active 恢复耗时
- Astronaut 与 Firewall 的 prepared asset 现在都使用模块级缓存：
  - 首次准备完成后缓存 scene、材质调优、绑定与构图结果
  - section 进入 sleeping 后只停渲染
  - section 唤醒时直接复用缓存，不重复深准备
- Projects 页的 scanner / 粒子 / 双轨控制器只在 section active 区间运行，离屏后销毁，避免后台持续占用 CPU。
- Narrative 页继续保留现有分层和滚动效果，但运行时默认读取优化后的 PNG 产物，不改变层数和速度栈。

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




