# personal-showcase-homepage

一个基于 Next.js App Router、TypeScript、Tailwind CSS 和 React Three Fiber 的个人宣传主页。当前首页由电影海报式 Hero、桌面端 full-only 的第二屏 Firewatch 官方 9 层 PNG 直连 keyart 舞台，以及第三屏全屏双轨 scanner card stream 组成；第三屏当前采用配置驱动的上下对冲双轨卡片流、错位双 scanner、静态 pure code 容器和 normal/ascii 双层裁切。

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
npm run perf:optimize-assets
npm run perf:asset-report
```

## 当前目录结构

```text
app/                  Next.js App Router 入口
components/           UI、section 与 three 场景组件
docs/                 架构、配置与资产来源说明
hooks/                首屏挂载、资源预热、滚动与 section 进度 hooks
lib/                  运行时能力检测、插值与 profiling 工具
public/png/           第二屏官方视差 PNG 分层与去标识副本
public/graphics/      第二屏本地重绘标识资源
src/config/           文案、链接、展示数据、性能与场景配置
styles/               额外样式与 token 预留
tests/                profiling 与验证脚本
```

## 首页分屏说明

- `components/sections/home-page-gate.tsx`：整页兼容性 gate；决定渲染 full 首页还是兼容性提示页。
- `components/sections/hero-3d-section.tsx`：首屏 Hero 总装配；支持环境下尽早挂载 Canvas，并让背景、地球、空间站、EVA 和护航艇在同一套 3D 世界里按 prepared -> visible 两阶段接管。
- `components/sections/narrative-motion-section.tsx`：第二屏桌面端 full-only 的 Firewatch 官方 PNG 直连 keyart 舞台。Hero 把滚动接到第二屏后，第二屏按官网层速度驱动 9 张 PNG，独立叠加石村号标识，并在离场时只保留最外层黑岩继续 handoff 到第三屏。
- `components/sections/projects-showcase-section.tsx`：第三屏全屏双轨 scanner card stream。参考 CodePen 的运行模型，当前用源码优先迁移的方式保留上下对冲 card line、错位双 scanner、双向 inertia、rail / seam 粒子和 normal / ascii 裁切。
- `src/config/showcase.ts`：第三屏 section 文案、分组元数据、卡片内容、外链目标和程序化卡面 `surface` 配置。
- `src/config/motion.ts`：Hero 节奏 token、第二屏桌面 keyart token，以及第三屏的双轨 stream / scanner / rail / drifter 舞台 token。

## 第二屏与第三屏设计方向

- 第二屏桌面端服务 full 链路；内部以官方 9 层 PNG 直连方案为主，不再使用本地重绘 SVG 景片。
- 第二屏到底和进入第三屏时，只允许最外层黑岩继续往下延申，第三屏的深色基底直接承接这次 handoff。
- 第三屏当前的目标是继续向参考 CodePen 收紧，但保留站点化的程序化卡面：
  - 极简固定文案 + 全屏横向 card stream
  - 固定紫色 scanner light bar
  - 只保留 rail / seam / 轨道 drifter 粒子，不绘制背景 ambient 粒子
  - normal / ascii 双层裁切
  - 双向 drag inertia
  - 直接按配置跳转
  - static pure code 容器
  - normal cover 改为项目 / 社交封面语义，不再使用银行卡式信息层
- 第三屏所有卡片文案、链接、目标和程序化表皮都来自配置文件；后续新增卡片仍然只补配置，不改 JSX 结构。

## 资产来源

- Hero 3D 与第二屏官方资产清单见 [docs/asset-attribution.md](./docs/asset-attribution.md)。
- 运行时只读取 `public/` 下的本地模型、纹理、第二屏 PNG 和图形资源；外部来源链接只保留在文档中。
- 第三屏当前不再依赖外部图片卡面，视觉由配置、CSS 渐变、程序化 code rows 和粒子动画共同生成。

## 性能与优化产物

- 运行时重资源优先从 `public/optimized/` 读取；原始源资源继续保留在 `public/` 作为可回滚输入。
- 当源模型或贴图更新后，先重新生成优化产物：

```bash
npm run perf:optimize-assets
npm run perf:asset-report
```

- 当前重场景还带有开发态性能打点：
  - Hero 走 `lib/hero-profiler.ts`
  - Astronaut / Firewall 走 `lib/scene-performance.ts`
- 第二页和 Firewall 页已经支持睡眠后复用已准备好的场景资产，不会在每次回访时重复走整套深准备流程。

## 架构约定

- 首页内容全部通过 `src/config/` 读取。
- `components/sections/` 负责页面区块拼装。
- `components/three/` 只承载首屏 Hero 的重型 3D 场景。
- `app/page.tsx` 只保留页面装配职责，客户端兼容性 gate 独立在 section 层处理。
- 第二屏 narrative 继续作为桌面端优先的官方 PNG keyart 舞台；第三屏已切成配置驱动的全屏双轨 scanner card stream stage。



