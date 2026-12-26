# 云上海志 · Skybound Atlas

**一次关于 3D 网页的探索。** 如果把网站的入口放在一座海岬上，让人沿着石路、风向和鲸影选择下一站，浏览网页会是什么感觉？

[**在线演示 · isaca.run ↗**](https://isaca.run/)　·　[操作指南](#操作指南)　·　[技术实现](#技术实现)　·　[本地运行](#本地运行)　·　[性能与验证](#性能与验证)

[![《倒悬鲸海》实机画面，穿黄披风的旅人站在风铃岬的岔路口，巨鲸在倒悬的海面下游过](./docs/images/start.jpg)](https://isaca.run/)

**云上海志** 用 Three.js、TypeScript 和 WebGL 2 在浏览器里搭建可步行、可攀爬、可滑翔的三维空间。首个世界 **《倒悬鲸海》（Ocean Above）** 把一片海放到了天空。你从风铃岬出发，走过的地方、遇见的奇观，会按发现顺序装订成一本手绘冒险手记。

项目面向桌面浏览器和键鼠操作。打开演示，等「海风正在抵达」变成「开始探索」即可进入。建议开启浏览器硬件加速，戴上耳机听听钟声从哪个方向传来。

## 从风铃岬出发

第一段路可以用来试试三种不同的网页交互。

- **沿中路去观鲸台。** 走上栈桥，抬头等巨鲸破海。再从桥下经过一次，看看同一个平面位置、不同高度为什么会触发不同的事件。
- **向左走进钟楼村。** 按 `X` 慢行上阶，观察脚掌如何落在石板上。走到钟绳旁按 `E`，听见钟声后，留意屋顶和石路上掠过的阴影。
- **向右穿过白帆栈道。** 走近看木纹、绳结和帆布上的线条。等你找到升空的逆雨，试着从高处再看这三面帆。

| 钟楼村 · 窗下的柔影 | 观鲸台 · 巨鲸掠过栈桥 |
| :---: | :---: |
| ![钟楼村的木窗、花箱与石板路](./docs/images/village.jpg) | ![观鲸台上方的巨鲸和黄铜望远镜](./docs/images/pier.jpg) |
| **白帆栈道 · 木作与帆影** | **潮洞 · 沿岩壁上升的气泡** |
| ![白帆下的栈道、木桩与栏绳](./docs/images/boardwalk.jpg) | ![潮洞中的湿石、水面和气泡](./docs/images/cave.jpg) |

岛上共有 **18 项隐藏发现**。手记只展示你已经遇见的内容，可以随时折返或换一条路。

## 操作指南

| 操作 | 键鼠 |
| --- | --- |
| 移动与环顾 | `W A S D` 按镜头方向移动，鼠标或方向键转动视角。鼠标未锁定时可按住左键拖动 |
| 调整步速 | 按住 `Shift` 冲刺，按 `X` 切换步行与慢跑 |
| 跳跃、翻越、攀爬 | 按空格跳跃。朝低墙或可攀爬的石沿移动时按空格翻越或爬上 |
| 滑翔 | 起跳后松开空格，在空中再次按住展开斗篷，松开收拢 |
| 互动 | 靠近钟绳、望远镜等物件，出现提示时按 `E` |
| 冒险手记 | `J` 打开或收起，方向键翻页，`Home` / `End` 跳到首尾 |
| 画面与声音 | `F` 全屏，`M` 静音，`C` 切换风铃岬附近的全景与近景 |
| 暂停与返回 | `Esc` 暂停或返回。暂停菜单可切换画质，也可保留手记回到风铃岬 |

**关于存档**　手记、安全落点和静音状态自动保存在当前浏览器的 `localStorage`。继续使用原来的浏览器配置和站点地址即可续玩。协议、域名或端口不同会得到独立存档，清除站点数据会删除进度。旧版存档仍使用 `ocean-above:fieldbook:v1`。

## 技术实现

### 让空间承担导航

路口有三条可以直接走进去的路。建筑的轮廓、风向和光影提供远处的线索，靠近物件才显示按键提示。桥面和桥下可以拥有相同的水平坐标，观鲸事件还会检查人物与桥面的高度差。你可以在 [passage.ts](./src/passage.ts) 里找到这段判断。

### 让动作和镜头共用地形信息

模拟以 60 Hz 固定步长更新。角色走上台阶时，落脚、身体起伏和相机高度分别处理。翻越时，镜头还要给墙沿和手脚留出空间。可以从 [角色模拟](./src/simulation.ts) 读到 [足部落点](./src/footing.ts)，再看 [翻越镜头](./src/traversal-camera.ts) 如何取景。

### 让手绘质感经得起走近看

场景将程序化几何、手绘风格贴图和 GLSL 着色器结合起来。相机移动时，近处的花草、岛群与云层产生视差。窗台下方的柔影写入模型顶点颜色，鲸影和阳光则随时间变化。近处的檐瓦和花瓣保留曲面，远处切换为更轻的几何体。

| 想研究的内容 | 源码入口 |
| --- | --- |
| 浏览器事件、游戏时钟、画质切换 | [main.ts](./src/main.ts) · [view.ts](./src/view.ts) |
| 地形、道路、植被与建筑批量绘制 | [terrain.ts](./src/terrain.ts) · [cove.ts](./src/cove.ts) · [batch.ts](./src/landmarks/batch.ts) |
| 天海、云层、逆流瀑布与光照 | [atmosphere.ts](./src/atmosphere.ts) · [waterfall.ts](./src/waterfall.ts) · [sunlight.ts](./src/sunlight.ts) |
| 地表材质、建筑着色与模型细节 | [surfaces.ts](./src/surfaces.ts) · [paint.ts](./src/landmarks/paint.ts) · [village.ts](./src/landmarks/village.ts) |
| 旅人的动作与鲸群游动 | [traveler.ts](./src/actors/traveler.ts) · [gait.ts](./src/gait.ts) · [whale.ts](./src/actors/whale.ts) |
| Web Audio 声场、手记插图与存档兼容 | [audio.ts](./src/audio.ts) · [plates.ts](./src/journal/plates.ts) · [save.ts](./src/save.ts) |

## 本地运行

推荐使用 **Node.js 24**、npm 和支持 WebGL 2 的桌面浏览器。运行测试建议使用 Node.js 22.13 或更高版本。

```sh
git clone https://github.com/JoyXiyangyang/IsacaPage.git
cd IsacaPage
npm ci
npm run dev
```

打开终端显示的地址，通常是 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。所有场景资源都随仓库提供，本地运行无需配置 API 密钥或数据库。

### 构建与部署

```sh
npm run build
npm run preview
```

构建会先执行 TypeScript 类型检查，再由 Vite 生成 `dist/`。预览通常位于 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。将 `dist/` **里面的文件**部署到静态站点根路径即可。

当前贴图从 `/sky.png` 等根路径加载。如果要部署到子目录，需要同时调整 Vite 的 `base`、[资源加载路径](./src/surfaces.ts) 和 [页面引用](./index.html)。首屏资源包含约 26 MB 的本地 PNG，若长时间停在加载页，可在浏览器网络面板检查贴图请求，修复后点击「重新加载」。

## 性能与验证

精细档的目标是桌面端原生 **1920 × 1080、60 FPS**。轻盈档降低内部渲染分辨率并关闭动态阴影，可以从暂停菜单切换。

在 Windows、Core Ultra 7 155H、Intel Arc Graphics 和 Chrome 159 上，使用生产构建、设备像素比 1 和同一条约 90 秒的路线，精细档前台回放结果如下。

| 回放 | 平均每秒提交画面 | 最慢整秒 | P95 间隔 | P99 间隔 | 最长间隔 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 第一轮 | 60.00 | 59 | 17.4 ms | 17.9 ms | 32.9 ms |
| 第二轮 | 60.00 | 59 | 17.6 ms | 17.9 ms | 32.8 ms |

这里统计的是游戏提交绘制的频率 `drawsPerSecond`。高刷新率屏幕上的 `requestAnimationFrame` 回调频率可能更高。不同硬件和浏览器的表现会有差异，冷启动后立即冲刺进村、首次切换画质时仍可能短暂停顿。

### 复现测试

```sh
npm test
npm run build
npm run test:performance -- --foreground
```

单元测试使用 Node.js 内置测试运行器。浏览器测试通过 Playwright 启动本机安装的桌面版 Chrome，使用独立的浏览器会话。

| 命令 | 用途与前置条件 |
| --- | --- |
| `npm run typecheck` | 仅执行类型检查 |
| `npm test` | 检查移动、地形、动作、几何、发现条件和存档 |
| `npm run test:browser` | 先启动开发服务器，再在另一个终端执行。验证 18 项发现、菜单、画质和续玩，可用 `GAME_URL` 指定地址 |
| `node tests/traversal-camera.mjs` | 连接已启动的服务，逐帧检查翻越、攀爬和滑翔落地时的角色可见性 |
| `npm run test:focus` | 构建后自动启动预览，测试 13 个片段。追加 `-- --stairs` 只跑楼梯和转身 |
| `npm run test:performance` | 构建后自动启动预览，运行四轮无头回放。追加 `-- --foreground` 单独跑一轮前台回放 |
| `npm run record` | 构建后单独录制 1080p 游戏画布，输出 `tour.webm`，仅含三维画面 |
| `npm run format` | 用 Prettier 格式化代码、测试和页面 |

浏览器测试结果默认写入 `plans/checks/` 下的相应目录，可用 `CHECK_DIR` 更改输出位置。`plans/`、`dist/` 和 `node_modules/` 均由 Git 忽略。
