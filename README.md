# personal-showcase-homepage

一个基于 Next.js App Router、TypeScript、Tailwind CSS 和 React Three Fiber 的个人宣传主页。当前首屏 hero 已收口为电影海报式构图：左后方电影写实地球、右上前景空间站主体、近景护航艇，并采用 full-only 运行策略。支持环境直接进入全特效场景；无 WebGL 或开启 reduced motion 时整页切到兼容性提示页。

## 快速开始
```bash
npm install
npm run dev
```

开发服务器默认启动于 `http://localhost:3000`。

## 常用命令

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm run format
```

## 当前目录结构

```text
app/                  Next.js App Router 入口
components/           UI、section 与 three 场景组件
docs/                 架构、配置与资产来源说明
hooks/                首屏挂载、资源预热与设备策略 hooks
lib/                  运行时能力检测与 profiling 工具
src/config/           文案、链接、项目、性能与 hero 场景配置
styles/               额外样式与 token 预留
tests/                profiling 与验证脚本
```

## 首页 Hero 说明

- `components/sections/home-page-gate.tsx`：整页兼容性 gate；决定渲染 full 首页还是兼容性提示页。
- `components/sections/hero-3d-section.tsx`：hero 区块装配；支持环境下会尽早挂载 Canvas，并让背景、地球、空间站、EVA 和护航艇在同一套 3D 世界里按 prepared→visible 两阶段接管。
- `components/sections/home-unsupported-stage.tsx`：无 WebGL 或 reduced motion 时的整页兼容性提示。
- `components/three/hero-scene.tsx`：镜头、灯光、纹理化银河/星云背景层、软边星点、streak 远景流量和整体场景调度；背景粒子与远景流量现在按更均匀的分布规则采样，避免局部扎堆。
- `components/three/planet-backdrop.tsx`：地球背景，运行时只保留真实地表、云层和薄大气边缘；地表材质使用独立的 `albedo / normal / roughness / emissive` 栈，并把地球整体上移到更接近左上背景主景的位置。
- `components/three/station-hero-rig.tsx`：空间站主体，保留 NASA Gateway 模型并只留下少量统一材质的支臂增强件；完整模型从右上画外缓慢驶入，稳态停在更平衡的右侧海报位，并围绕配置化 `spinAxis` 做 quaternion 自转，而不是继续累积单轴 Euler 旋转。
- `components/three/normalized-glb-model.tsx`：GLB 标准化、材质修复与已调谐场景缓存；保留原模型已有贴图链，只对缺失贴图的材质做兜底，并避免 hero 在 reveal 前后重复 traverse / clone / 调材质。
- `components/three/escort-shuttle-rig.tsx`：护航艇 kitbash 几何。
- `src/config/hero-scene.ts`：hero 资产路径、地球纹理栈、深空纹理层、sprite 背景层、镜头、开场姿态、空间站双向量 `spinAxes` / `spinCycleDuration`、EVA 前半球巡检参数与署名元数据。
- `src/config/motion.ts`：hero 分阶段 `warmup / reveal` 节奏与 narrative 动效层描述。

## 资产来源

- Hero 3D 外部资产清单见 [docs/asset-attribution.md](./docs/asset-attribution.md)。
- 当前 hero 运行时使用 NASA Gateway 模型、NASA Earth 公开纹理、NASA EMU 宇航员模型，以及仓库内自制的站体 hull 纹理、深空背景纹理和背景 sprite。
- `public/textures/hero/` 与 `public/models/hero/` 仅保留在运行时实际使用的 hero 专用资源；第一页运行时配置不再保留外部 URL，外链只留在 `docs/asset-attribution.md`。

## 架构约定

- 首页内容全部通过 `src/config/` 读取。
- `components/sections/` 负责页面区块拼装。
- `components/three/` 承载重型 3D 场景与渲染逻辑。
- `app/page.tsx` 只保留页面装配职责，客户端兼容性 gate 独立在 section 层处理。

## 后续建议

1. 对 `gateway-core.glb` 与 EVA 资产继续做离线减面或分件，以进一步缩短 prepared→visible 接管前的预热时长；当前 production 最大长任务仍更常落在 EVA 接管附近。
2. 若后续继续优化地球质感，优先替换更高质量的 Earth normal/spec 数据源，而不是继续提高 runtime 段数。
3. 若后续新增更多外部 3D 资产，继续把许可证与原始链接补到 `docs/asset-attribution.md`。

## Hero EVA Extension

- `components/three/astronaut-eva-rig.tsx`：右侧 EVA 宇航员与程序化缆绳层；宇航员当前使用 NASA EMU `astronaut-eva-realistic.glb`，沿空间站前半球安全轨道随同一 `spinAngle / currentSpinAxis` 持续巡检，并通过局部补光、更亮的缆绳材质和面向工作点的 3/4 姿态混合保持可读。
- `src/config/hero-scene.ts`：现在同时管理空间站自转速度/自转轴、宇航员 EVA 轨道参数、漂移、缆绳控制点、亮度增强和资产署名元数据。



