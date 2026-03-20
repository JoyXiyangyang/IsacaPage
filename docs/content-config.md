# Content Config

## 配置文件

- `src/config/site.ts`: 站点标题、SEO、主按钮文案。
- `src/config/socials.ts`: 社交链接数据。
- `src/config/projects.ts`: 项目卡片与标签。
- `src/config/home.ts`: 首页 hero、unsupported、narrative、projects 的文案与结构。
- `src/config/hero-scene.ts`: hero 3D 的地球纹理栈、纹理化深空背景层、软边星点与 streak sprite、模型路径、镜头、开场姿态、空间站保留/隐藏规则、`spinAxes`、EVA 轨道参数、材质修复规则和资产署名元数据。
- `src/config/motion.ts`: full 模式运行参数、hero 分阶段 warmup / reveal 节奏与 narrative 动效层描述。

## 规则

- 组件不直接硬编码展示文案。
- 新增 section 时，先设计配置结构，再接入组件。
- 外链和占位项目统一走配置，方便未来接 CMS 或 API。
- 首屏 3D 的资产路径、背景层、地球纹理、镜头、开场姿态、材质修复和构图优先调整 `src/config/hero-scene.ts`，不要把大段 magic numbers 留在组件里。
- hero 的关键资源预热、prepared→visible 接管与 reveal 节奏优先调整 `src/config/motion.ts`，不要把时间常量散落在 section 或 three 组件里。
- 兼容性提示文案与浏览器建议优先调整 `src/config/home.ts`。
- `src/config/hero-scene.ts` 现在也承载宇航员 EVA 图层、缆绳控制点、空间站双向量自转、EVA 前半球巡检和右侧可见区的构图参数；第一页运行时 credit 只保留本地元数据，外部来源链接统一放在 `docs/asset-attribution.md`。
- `heroSceneConfig.assets.astronaut` 管理 EVA 宇航员模型路径、缩放、右侧基准偏移、前半球轨道参数、漂移幅度、亮度增强、缆绳控制点，以及可选的节点/材质级清理配置；当前默认指向 NASA EMU 的 `astronaut-eva-realistic.glb`，并额外配置 `orbitMode`、`orbitPhaseOffsets` 与 `brightnessBoost`。



