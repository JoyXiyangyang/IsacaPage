# Performance

## 目标

当前优化策略的目标是：

- 不改变正式视觉效果
- 不降低后期、灯光、粒子或镜头质量
- 只通过资产优化、准备缓存、离屏休眠和开发态测量来降低 CPU、内存与加载压力

## 优化产物

- 原始资源继续保留在 `public/`
- 运行时优先读取 `public/optimized/`
- 重新生成优化产物的命令：

```bash
npm run perf:optimize-assets
npm run perf:asset-report
```

当前脚本会对这些资源生成优化产物：

- `public/models/hero/*`
- `public/textures/hero/*`
- `public/models/astronaut/*`
- `public/models/firewall/*`
- `public/models/sence/NightSkyHDRI008_2K_TONEMAPPED.jpg`
- `public/png/*`

## 运行时复用

### Hero

- Hero 继续保持“背景 / 地球 / 空间站先出，EVA 后挂载”的视觉节奏
- 关键路径只等待首屏必须资源
- EVA 挂载和显示继续后移，减轻首屏瞬时压力

### Astronaut

- `usePreparedAstronautAsset(...)` 使用模块级缓存
- 首次准备完成后，睡眠 / 唤醒只复用 prepared asset
- 场景准备耗时与 wake 耗时可通过开发态性能标记观察

### Firewall

- `usePreparedFirewallShowcaseAsset(...)` 使用模块级缓存
- 场景归一化、材质调优和相机构图只做一次
- sleeping 后回访直接复用

### Narrative / Projects

- Narrative 改为读取优化后的 PNG 资源
- Projects 页双轨控制器与粒子系统只在 section active 时运行，离屏后销毁

## 开发态测量

### Hero

- `lib/hero-profiler.ts`
- 用于记录 hero 资源准备、挂载和 reveal 关键节点

### Astronaut / Firewall

- `lib/scene-performance.ts`
- 当前记录：
  - `prepare-start`
  - `prepare-ready`
  - `prepare-duration`
  - `wake-start`
  - `wake-ready`
  - `wake-duration`

生产环境默认不输出这些测量；如需临时启用，可在 URL 查询串带 `scenePerf=1`。
