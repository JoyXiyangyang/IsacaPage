<div align="center">
  <a href="https://isaca.run/"><img src="https://github.com/user-attachments/assets/4753acf3-bf21-4be1-9faa-3fbdb22a6a7b" width="80" height="80" alt="云上海志标志，北辰下的鲸尾与海浪"></a>
  <h1>云上海志 · Skybound Atlas</h1>
  <p>用 Three.js 探索 3D 网页的可能，让访客走进一片倒悬在天空的海。</p>
  <p>
    <a href="./package.json"><img src="https://github.com/user-attachments/assets/a8375930-c0e5-4e57-acde-656269d3f4f9" alt="版本 0.1.0"></a>
    <a href="./package-lock.json"><img src="https://github.com/user-attachments/assets/2cc80e99-429e-4834-b840-76b46d2945df" alt="Three.js r180"></a>
    <a href="./tsconfig.json"><img src="https://github.com/user-attachments/assets/3fa52d10-6528-4859-a076-bb2271c6074e" alt="TypeScript 5.9"></a>
    <a href="./vite.config.ts"><img src="https://github.com/user-attachments/assets/70c5aaa2-e958-4678-a8b0-e12368f230cc" alt="Vite 7"></a>
    <a href="./src/view.ts"><img src="https://github.com/user-attachments/assets/8dc3f67a-44ed-423e-b727-df0ebbe6ebba" alt="WebGL 2"></a>
  </p>
  <p>
    <strong><a href="https://isaca.run/">在线演示 · isaca.run</a></strong> ·
    <a href="#探索指南">探索指南</a> ·
    <a href="#操作说明">操作说明</a> ·
    <a href="#本地运行与部署">本地部署</a> ·
    <a href="#技术实现">技术实现</a> ·
    <a href="#性能与测试">性能与测试</a> ·
    <a href="#常见问题">常见问题</a> ·
    <a href="https://github.com/JoyXiyangyang/IsacaPage/issues">问题反馈</a>
  </p>
</div>

**云上海志** 是一个面向桌面浏览器的交互式 3D 网页项目。在首个世界 **《倒悬鲸海》（Ocean Above）** 中，你可以循着钟声走进村庄，跟随鲸影来到观鲸台，再乘着向上飘的雨飞往灯塔。沿途的发现会按相遇顺序写进一本手绘冒险手记。

[![《倒悬鲸海》实机画面，旅人站在风铃岬的岔路口，巨鲸从倒悬的海面下游过](https://github.com/user-attachments/assets/a10afb30-82e9-4399-a542-ea7892984431)](https://isaca.run/)

<details>
<summary>查看钟楼村、观鲸台、白帆栈道和潮洞的实机画面</summary>

| 钟楼村 · 窗下的柔影 | 观鲸台 · 巨鲸掠过栈桥 |
| :---: | :---: |
| [![钟楼村的木窗、花箱与石板路](https://github.com/user-attachments/assets/30d51f71-41d5-4201-879a-a02a38d3a6fd)](./docs/images/village.jpg) | [![观鲸台上方的巨鲸和黄铜望远镜](https://github.com/user-attachments/assets/c96b7410-3d6e-4934-9f61-eb5d6774872e)](./docs/images/pier.jpg) |
| **白帆栈道 · 木作与帆影** | **潮洞 · 沿岩壁上升的气泡** |
| [![白帆下的栈道、木桩与栏绳](https://github.com/user-attachments/assets/067b8093-2a0e-4e76-8d0c-25fd1b194ed8)](./docs/images/boardwalk.jpg) | [![潮洞中的湿石、水面和气泡](https://github.com/user-attachments/assets/115c5466-23f6-46c8-b76e-ad245adee95f)](./docs/images/cave.jpg) |

</details>

## 探索指南

用支持 WebGL 2 的桌面浏览器打开 **[isaca.run](https://isaca.run/)**，等「海风正在抵达」变成「开始探索」后点击进入。从风铃岬出发，三条路都可以作为第一站。

| 方向 | 目的地 | 可以尝试的事 |
| --- | --- | --- |
| 正前方 | 观鲸台 | 沿石路走上栈桥，抬头等巨鲸破海。靠近望远镜，观察它从头顶掠过的细节 |
| 左侧石阶 | 钟楼村 | 放慢脚步走过花拱，拉响钟绳，留意掠过屋顶和石路的鲸影 |
| 右侧木桥 | 白帆栈道与潮洞 | 从不同高度观察三面帆上的线条，再沿着上浮的气泡寻找潮洞里的鱼群 |

> [!TIP]
> 留意桥头向上飘的雨。走进雨幕，等风把你托到高处，离开气流后按住空格滑翔。岛上共有 **18 项隐藏发现**，手记只展示你已经遇见的内容。

## 操作说明

| 动作 | 按键 | 说明 |
| --- | --- | --- |
| 移动 | <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> | 按镜头朝向移动 |
| 环顾 | 鼠标 / 方向键 | 鼠标未锁定时，按住左键拖动 |
| 调整步速 | <kbd>Shift</kbd> / <kbd>X</kbd> | 按住 Shift 冲刺，按 X 切换步行与慢跑 |
| 跳跃与攀爬 | <kbd>Space</kbd> | 按下跳跃。朝低墙或可攀爬的石沿移动时按下可翻越或爬上 |
| 滑翔 | <kbd>Space</kbd> | 起跳后先松开空格，在空中再次按住展开斗篷，松开收拢 |
| 互动 | <kbd>E</kbd> | 靠近钟绳、望远镜等物件，出现提示后按下 |
| 冒险手记 | <kbd>J</kbd> | 打开或收起，方向键翻页，<kbd>Home</kbd> / <kbd>End</kbd> 跳到首尾 |
| 视听设置 | <kbd>F</kbd> / <kbd>M</kbd> / <kbd>C</kbd> | 切换全屏、静音或风铃岬附近的全景与近景 |
| 暂停与返回 | <kbd>Esc</kbd> | 暂停菜单可切换画质，也可保留手记回到风铃岬 |

## 本地运行与部署

推荐使用 **Node.js 24** 和 npm。仓库包含全部场景资源，本地运行无需配置 API 密钥或数据库。

```sh
git clone https://github.com/JoyXiyangyang/IsacaPage.git
cd IsacaPage
npm ci
npm run dev
```

打开终端显示的地址，通常是 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。

### 构建静态站点

```sh
npm run build
npm run preview
```

构建会先执行 TypeScript 类型检查，再由 Vite 生成 `dist/`。预览通常位于 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。将 `dist/` **里面的文件**部署到静态站点根路径即可。

> [!NOTE]
> 贴图使用 `/sky.png` 等绝对路径。部署到子目录时，需要同时调整 [Vite 的 `base`](./vite.config.ts)、[资源加载路径](./src/surfaces.ts) 和 [页面引用](./index.html)。

## 技术实现

在可以自由走动的网页里，如何让访客知道往哪里走、哪里可以互动，以及刚才发生了什么？

### 空间导航与事件触发

钟楼、帆面和灯塔在远处提供方向，走近后才显示交互提示。以观鲸台为例，桥面与桥下可以拥有相同的水平坐标。[近遇逻辑](./src/passage.ts) 还会比较旅人与桥面的高度，避免在桥下探索时意外触发巨鲸近遇。

### 角色动作与第三人称镜头

[角色模拟](./src/simulation.ts) 以 60 Hz 固定步长更新。走上台阶时，[足部落点](./src/footing.ts) 贴合踏面，身体起伏和相机高度分别处理。翻越时，[镜头](./src/traversal-camera.ts) 会为石沿和角色的手脚留出空间。

### 手绘风格与实时光照

程序化几何、手绘风格贴图和 GLSL 着色器共同构成岛屿。窗台下的柔影写入模型顶点颜色，鲸影随时间扫过村庄。近处的屋瓦和花瓣保留曲面，远处的建筑切换为面数更少的模型。

<details>
<summary>按功能查阅源码</summary>

| 模块 | 源码入口 |
| --- | --- |
| 浏览器事件、游戏时钟、画质切换 | [main.ts](./src/main.ts) · [view.ts](./src/view.ts) |
| 地形、道路、植被与建筑批量绘制 | [terrain.ts](./src/terrain.ts) · [cove.ts](./src/cove.ts) · [batch.ts](./src/landmarks/batch.ts) |
| 天海、云层、逆流瀑布与光照 | [atmosphere.ts](./src/atmosphere.ts) · [waterfall.ts](./src/waterfall.ts) · [sunlight.ts](./src/sunlight.ts) |
| 地表材质、建筑着色与模型细节 | [surfaces.ts](./src/surfaces.ts) · [paint.ts](./src/landmarks/paint.ts) · [village.ts](./src/landmarks/village.ts) |
| 旅人的动作与鲸群游动 | [traveler.ts](./src/actors/traveler.ts) · [gait.ts](./src/gait.ts) · [whale.ts](./src/actors/whale.ts) |
| Web Audio 声场、手记插图与存档兼容 | [audio.ts](./src/audio.ts) · [plates.ts](./src/journal/plates.ts) · [save.ts](./src/save.ts) |

</details>

## 性能与测试

精细档的目标是桌面端原生 **1920 × 1080、60 FPS**。轻盈档将内部渲染宽高缩至精细档的 80%，并关闭动态阴影。

以下数据来自同一台 Windows 电脑，使用 Core Ultra 7 155H、Intel Arc Graphics 和 Chrome 159。生产构建以精细档、设备像素比 1 在前台回放同一条约 90 秒的路线，录屏单独运行。

| 回放 | 平均每秒提交画面 | 最慢整秒 | P95 间隔 | P99 间隔 | 最长间隔 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 第一轮 | 60.00 | 59 | 17.4 ms | 17.9 ms | 32.9 ms |
| 第二轮 | 60.00 | 59 | 17.6 ms | 17.9 ms | 32.8 ms |

这里统计的是游戏提交绘制的频率 `drawsPerSecond`。高刷新率屏幕上的 `requestAnimationFrame` 回调频率可能更高。不同硬件和浏览器的表现会有差异，冷启动后立即冲刺进村、首次切换画质时仍可能短暂停顿。

### 运行测试

使用 Node.js 22.13 或更高版本执行单元测试。浏览器测试通过 Playwright 启动本机安装的桌面版 Chrome，使用独立会话。

```sh
npm test
npm run build
npm run test:performance -- --foreground
```

<details>
<summary>查看完整测试命令、录屏方式和输出目录</summary>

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

</details>

## 常见问题

### 为什么一直显示「海风正在抵达」？

首屏需要加载约 26 MB 的本地 PNG。确认浏览器已开启硬件加速，再到开发者工具的网络面板检查贴图请求。若请求返回 404，请核对站点根路径和部署目录。修复后点击「重新加载」。

### 换了浏览器或端口，为什么手记是空的？

手记、安全落点和静音状态保存在当前浏览器的 `localStorage`，继续使用原来的浏览器配置和站点地址即可续玩。协议、域名或端口不同会得到独立存档。清除站点数据会移除进度，旧版存档仍使用 `ocean-above:fieldbook:v1`。

### 怎样反馈画面或操作问题？

请在 [GitHub Issues](https://github.com/JoyXiyangyang/IsacaPage/issues) 说明浏览器版本、显卡、画质档位、所在位置和复现步骤。若问题与视角有关，附上角色朝向和截图会更方便定位。
