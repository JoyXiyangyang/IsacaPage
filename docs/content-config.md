# Content Config

## 配置文件

- `src/config/site.ts`: 站点标题、SEO、主按钮文案。
- `src/config/socials.ts`: 独立社交链接数据，可供其他入口复用。
- `src/config/showcase.ts`: 第三屏全屏 showcase stage 的 section 文案、分组元数据、卡片数据、外链目标和程序化表皮配置。
- `src/config/home.ts`: 首页 hero、unsupported、narrative 的文案与结构。
- `src/config/hero-scene.ts`: Hero 3D 的地球纹理栈、柔雾星云背景层、软边星点与 streak sprite、模型路径、镜头、开场姿态、材质修复和构图。
- `src/config/motion.ts`: full 模式运行参数、Hero 分阶段 warmup / reveal / sleep-wake 节奏、第二屏桌面 keyart token，以及第三屏双轨 scanner stage token。

## 规则

- 组件不直接硬编码展示文案。
- 新增 section 时，先设计配置结构，再接入组件。
- 外链和展示卡片统一走配置，方便未来接 CMS 或 API。
- 首屏 3D 的资产路径、背景层、地球纹理、镜头、开场姿态、材质修复、宇航员材质 tuning 和构图优先调整 `src/config/hero-scene.ts`，不要把大段 magic numbers 留在组件里。
- Hero 的关键资源预热、prepared -> visible 接管、sleep-wake 阈值与 reveal 节奏优先调整 `src/config/motion.ts`，不要把时间常量散落在 section 或 three 组件里。
- 兼容性提示文案与浏览器建议优先调整 `src/config/home.ts`。
- 第三屏 showcase stage 优先调整 `src/config/showcase.ts`；新增 `project / achievement / social` 卡片时，只补配置，不改页面结构。
- Hero 与第二屏外部 asset credit 只保留本地元数据，来源链接统一放在 `docs/asset-attribution.md`；第三屏当前没有外部图片卡面依赖。


## 第一屏 Hero 场景配置

- `heroSceneConfig.assets.astronaut` 负责第一页 EVA 宇航员的构图、材质读感与 tether 软管表现；这轮对反光的压制仍优先通过现有 `materialTuning` 字段完成。
- 主要字段：
  - `targetSize / anchorOffset / baseOffset / frontBias`
  - `rotation / driftAmplitude / driftSpeed / orbitRadius / orbitHeight / orbitPhaseOffsets`
  - `materialTuning.textureAnisotropy / fabricRoughness / fabricColorLift`
  - `materialTuning.hardSurfaceRoughness / hardSurfaceMetalness`
  - `materialTuning.visorOpacity / visorTransmission / visorRoughness`
  - `materialTuning.detailLightIntensity / detailLightDistance`
  - `tether.controlOffsetA / controlOffsetB / radius / segments / radialSegments`
  - `tether.color / metalness / roughness / detailRepeat / swayStrength / swayLag`
- Hero 的宇航员清晰度与 tether 软管观感优先通过这组配置和 `NormalizedGlbModel` 的 astronaut 材质分类完成，不额外替换模型资源。
- `heroSceneConfig.backgroundLayers` 负责第一页星云幕布与星点密度。
- 主要字段：
  - `starfield.primaryCount / clusterCount / size / primaryOpacity / clusterSize / clusterOpacity`
  - `texturedLayers[*].textureUrl / opacity / position / scale / drift / pulseAmplitude / speed / blendMode`
  - `farTraffic.count / opacityRange`
- 当前第一页背景已经从旧的多层高对比科幻 nebula 栈收敛为更黑、更静态、更加柔雾化的银河幕布；如需继续贴近参考图，优先调整这组背景字段，而不是改动 Hero 主体结构。
## 首页兼容性配置

- `homeConfig.unsupported` 负责首页 full-only 兼容性 gate 的文案与提示。
- 主要字段：
  - `eyebrow / title`
  - `checkingLabel / checkingTitle / checkingDescription`
  - `browserRecommendationTitle / browserRecommendation`
  - `accessHintTitle`
  - `deviceLabel / deviceDescription / deviceHint`
  - `webglLabel / webglDescription / webglHint`
  - `reducedMotionLabel / reducedMotionDescription / reducedMotionHint`
- 首页入口当前只允许桌面支持环境进入 full 模式；移动端、平板端、触控优先环境、无 WebGL 和 reduced motion 都会落到 unsupported gate。

## 第三屏展示配置

- `showcaseConfig.section` 负责第三屏的：
  - `id`
  - `eyebrow`
  - `title`
  - `description`
  - `footer.copyright / footer.record`
  - `defaultCtaLabels`
- `showcaseConfig.groups` 负责卡片的分类标签元数据：
  - `id`
  - `label`
  - `description`
- `showcaseConfig.items` 负责 mixed showcase 卡片数据，按 `order` 排序并允许混排：
  - 公共字段：`type / groupId / slug / order / title / description / tags / status / href / target / layout / surface / ctaLabel`
  - `surface` 子字段：`variant / palette / serial / codeRows`
  - `surface.serial` 现在只作为封面系统标签源，不再渲染为银行卡式长编号。
  - `surface.variant` 枚举：`mist-white / split-band / blue-orb / sunrise-fade / ember-black / obsidian-top / platinum-mono / ice-halo`
  - `surface.palette` 子字段：`base / panel / accent / secondary / glow / code / ink`
  - `project` 扩展字段：`role / timeframe`
  - `achievement` 扩展字段：`metric / timeframe / proof`
  - `social` 扩展字段：`platform / handle / metric`
- 第三屏组件不会直接写死卡面图片或跳转目标，而是始终读 `showcaseConfig.items[*].surface` 与 `href / target`。
- `layout` 继续存在，但只影响卡片文字排版和信息密度，不再承担主要视觉皮肤选择职责。
- `motionConfig.hero` 现在额外负责 `sleepEnterMarginPx / wakeEnterMarginPx / wakeDebounceMs`，用来控制首页 Canvas 的 sleeping / warming 切换。`useHeroAssetReadiness` 也会按这套生命周期保留首次 warmup 结果，不再在离屏后重置。`motionConfig.showcase` 负责第三屏的：
  - `stageRevealRange`
  - `streamBaseSpeed`
  - `streamMinCruiseSpeed`
  - `streamMaxReleaseSpeed`
  - `dragFriction`
  - `cardWidth`
  - `cardHeight`
  - `cardGap`
  - `scannerWidth`
  - `scannerHeight`
  - `railBaseIntensity`
  - `railScanIntensity`
  - `railBaseParticles`
  - `railScanParticles`
  - `railBaseFadeZonePx`
  - `railScanFadeZonePx`
  - `railTransitionSpeed`
  - `trackDrifterCount`
  - `trackDrifterBandHeightPx`
  - `transitionParticleCount`
  - `transitionBurstStrength`
  - `backgroundParticlesEnabled`
  - `tracks[*].defaultDirection / laneOffsetY / scannerOffsetPercent / asciiRevealSide / seamSide`
  - `copyDesktopAnchor / copyMobileAnchor / backgroundGlowOpacity / backgroundGlowScale / backgroundGlowCycleS`

## 第三屏实现约束

- 第三屏是 `100vh` 的全屏双轨 scanner 舞台，不再回退成普通网格 section。
- 横向卡片统一尺寸，按配置交错拆到上下两条 card stream；上轨默认向右，下轨默认向左。
- 拖拽输入直接作用在各自轨道的 card line 上，运行时通过 `requestAnimationFrame` 写 line transform、双向惯性和按轨 card clipping。
- 两条错位紫色 scanner light bar 分别服务各自轨道；上轨 code 面默认在右侧，下轨 code 面默认在左侧，桌面端主标题保留左侧锚点，中央信息条显示 `eyebrow + description`，底部激光页脚显示 `footer` 配置。
- 第三屏当前不渲染背景 ambient 粒子；粒子预算集中在源码式 rail 粒子、蓝色轨道 drifter 和 seam transition。
- `card-ascii` 必须是纯 code 容器：代码静态生成、铺满容器、近乎无边框，只允许右侧更暗的 vignette，不保留 chip、holder、serial、边框或 normal 卡片文案残留。
- 点击卡片时默认直接按配置的 `href / target` 跳转。
- 第三屏内部仍保留 reduced motion 运行开关，但首页入口当前会先在兼容性 gate 阶段拦截 reduced motion 环境，因此 full 首页默认只在桌面支持环境挂载。

## 第二屏实现约束

- 第二屏内部当前以桌面端 full keyart 为真值；滚动驱动不再依赖 React 高频 state 更新，而是直接用 `requestAnimationFrame` 写 layer transform。
- 第二屏是纯滚动的海报式宣传页；滚动现在拆成 entry / travel / settle / handoff 四段，分别负责首帧建立、中段官网层速差、较短的构图停留和更早开始的黑岩接管；右下角文案与 USGI 标识现在通过相同 reveal 区间同步出现。
- 第二屏运行时直接读取 `public/png/` 下的本地 PNG 资源、一张去标识副本、一张由 `parallax8` 底部裁出的连续底带资源和本地石村号 SVG 标识资源；底部默认只保留薄封边和弱 seam cover，主补底由前景底带承担，额外黑岩只在 handoff 时出现。
- narrative 运行时默认不保留外部 URL，也不再混用第二屏旧 SVG 资源。











