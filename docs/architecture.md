# Architecture

## 目标

当前架构服务于一个可持续扩展的个人宣传主页，重点是把电影海报式首屏、内容配置和后续重型交互隔离开。

## 分层

- `app/`: 路由与页面入口，只负责装配。
- `components/sections/`: 首页分屏区块，每个 section 独立演进。
- `components/three/`: 首屏 3D 场景、模型装配、镜头和后处理承载层。
- `src/config/`: 统一管理文案、链接、项目数据、性能策略与 hero 场景配置。
- `hooks/` 与 `lib/`: 兼容性检测、挂载节奏、资源预热与 profiling 工具。

## 首页结构

- `HomePageGate`: 首页总入口，先判断浏览器兼容性，再决定渲染 full 首页或整页兼容性提示。
- `HomeUnsupportedStage`: 无 WebGL 或 reduced motion 时的整页提示页。
- `Hero3DSection`: full 模式下的首屏总入口；支持环境下会尽早挂载 Canvas，并让背景、地球、空间站、EVA 和护航艇在同一套 3D 世界里按 prepared→visible 两阶段接管。
- `HeroPosterOverlay`: 海报式标题层，只保留顶部标签、主标题、简介和滚动提示。
- `HeroCanvas`: Canvas 挂载与 full 场景入口；启动期只做内部 DPR / antialias 节流，并把 station / astronaut 的准备态与可见态拆开，避免 reveal 当帧才做重初始化。
- `HeroScene`: 首屏 3D 场景本体，负责镜头、灯光、纹理化银河/星云背景、软边星点、streak 远景流量和构图调度；背景粒子与远景流量改成更均匀的有界分布，降低成团扎堆感。
- `PlanetBackdrop`: 左后大体量地球，真实地表层独占显示；占位层只保留短暂的暗面轮廓和薄大气，正式材质使用分离的 `albedo / normal / roughness / emissive` 栈，并把地球位置上移到更偏左上的背景主景。
- `StationHeroRig`: 前景空间站主体，以 Gateway GLB 为主，附加件只保留统一材质、轮廓有价值的双支臂；完整模型从右上画外驶入，稳态停在更平衡的右侧海报位，之后围绕两套配置化 `spinAxes` 做 quaternion ping-pong 自转，以保持初始姿态不变、稳态位置固定，并更完整地展示站体全貌。
- `EscortShuttleRig`: 近景护航艇。
- `NarrativeMotionSection`: 第二屏叙事节奏区。
- `ProjectsShowcaseSection`: 第三屏项目卡片区。

## 配置边界

- `src/config/home.ts` 负责 hero、unsupported、narrative、projects 的文案与区块结构。
- `src/config/hero-scene.ts` 负责 hero 的地球纹理栈、纹理化深空背景层、星点/streak sprite、模型路径、镜头、开场姿态、空间站保留规则、`spinAxes`、EVA 轨道参数和资产署名元数据；运行时资产 credit 只保留本地元数据，不再承载外部来源 URL。
- `src/config/motion.ts` 负责 full 模式运行参数、hero 分阶段 `warmup / prepared / reveal` 节奏与 narrative 动效层描述。

## 扩展原则

- 页面区块继续通过 `components/sections/` 新增并接入 `app/page.tsx`。
- 新增文本、链接、按钮文案、项目数据时，优先写入 `src/config/`。
- 新增重型模型或后处理时，优先在 `src/config/hero-scene.ts` 增加资源元数据，再接入 `components/three/`。
- 首页现在只暴露 full 用户态模式；不支持环境不再走轻量 3D，而是直接进入兼容性提示页。

## Latest Hero Additions

- `AstronautEvaRig`: 右侧 EVA 宇航员层，使用 NASA EMU 宇航服 GLB 作为右侧小型细节点缀；它会共享空间站当前 `spinAngle / currentSpinAxis`，沿前半球安全轨道随站体自转改变漂浮位置，并通过工作点朝向与镜头 3/4 姿态混合、局部补光和可复用的程序化缆绳几何保持可读。




