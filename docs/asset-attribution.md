# Asset Attribution

## Hero 3D Assets

| Asset | Local Path | Source | Author | License | Notes |
| --- | --- | --- | --- | --- | --- |
| Earth Day Map | `public/textures/hero/earth-day.jpg` | [NASA SVS Blue Marble / Topography Earth Map](https://svs.gsfc.nasa.gov/74418) | NASA Scientific Visualization Studio | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Official NASA Earth day map downloaded from official hosting and resized locally to 2K for the homepage hero. |
| Earth Cloud Map | `public/textures/hero/earth-clouds.jpg` | [NASA Visible Earth: Blue Marble Clouds](https://visibleearth.nasa.gov/images/57747/blue-marble-clouds) | NASA Visible Earth | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Official NASA cloud shell map used for the independent cloud layer on the hero Earth. |
| Earth Night Map | `public/textures/hero/earth-night.jpg` | [NASA Earth Observatory: Earth at Night Maps](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) | NASA Earth Observatory / NOAA NGDC | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Official NASA night lights map resized locally to 2K for hero emissive night-side detail. |
| Earth Normal Map | `public/textures/hero/earth-normal.png` | Derived locally from NASA Earth source textures | Project local derivative from NASA source | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Local normal map generated for the cinematic Earth surface material. |
| Earth Roughness Map | `public/textures/hero/earth-roughness.png` | Derived locally from NASA Earth source textures | Project local derivative from NASA source | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Local roughness map generated to separate land breakup from ocean highlight response on the hero Earth. |
| Gateway Lunar Space Station 3D Model | `public/models/hero/gateway-core.glb` | [NASA 3D Resources](https://science.nasa.gov/3d-resources/gateway-lunar-space-station-3d-model/) | NASA Conceptual Image Lab | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Downloaded and renamed locally to `gateway-core.glb`; rendered with original material chains preserved where present, selective node hiding, and fallback repair for missing-map materials only. |
| Station Hull Panel Texture | `public/textures/hero/station-hull.svg` | Repository local texture | Project local original work | Repository original work | Self-authored tiling panel texture used by retained hero support arms and as a fallback for missing-map station materials. |
| Deep Space Galaxy Backdrop | `public/textures/hero/space/galaxy-backdrop.svg` | Repository local texture | Project local original work | Repository original work | Self-authored concept-sci-fi galaxy layer used as the large anchored backdrop behind the Earth and station. |
| Deep Space Nebula Layer A | `public/textures/hero/space/nebula-cyan.svg` | Repository local texture | Project local original work | Repository original work | Self-authored cyan nebula layer used for the hero's near-visible sci-fi space depth. |
| Deep Space Nebula Layer B | `public/textures/hero/space/nebula-indigo.svg` | Repository local texture | Project local original work | Repository original work | Self-authored indigo nebula layer used to keep the left/background side visually active without relying on particle dots. |
| Deep Space Dust Layer | `public/textures/hero/space/dust-amber.svg` | Repository local texture | Project local original work | Repository original work | Self-authored warm dust layer used as a subtle near-background accent. |
| Star Sprite | `public/textures/hero/space/star-soft.svg` | Repository local texture | Project local original work | Repository original work | Self-authored feathered star sprite used to avoid square point highlights in the hero background. |
| Traffic Streak Sprite | `public/textures/hero/space/traffic-streak.svg` | Repository local texture | Project local original work | Repository original work | Self-authored soft streak sprite used for distant traffic highlights without visible quad edges. |
| Extravehicular Mobility Unit 3D Model | `public/models/hero/astronaut-eva-realistic.glb` | [NASA 3D Resources: Extravehicular Mobility Unit](https://science.nasa.gov/3d-resources/extravehicular-mobility-unit/) | NASA Johnson Space Center / NASA 3D Resources | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Official NASA EMU GLB downloaded directly from NASA 3D Resources and retuned as the small right-side EVA detail with programmatic drift and tether. |
| Escort Shuttle Kitbash | generated in `components/three/escort-shuttle-rig.tsx` | Repository local geometry | Project local original work | Repository original work | Built from primitive geometry for easier iteration and lighter runtime cost. |

## Notes

- 当前 hero 运行时使用电影写实地球材质，不再显示蓝色纯色 stand-in 外壳；运行时只保留真实地表、云层和薄大气边缘。
- 地球表面材质已从单一 detail 语义切到独立的 normal / roughness / emissive 栈；旧 `earth-detail.jpg` 不再作为运行时资源保留。
- 首页不再显示用户可见的 `StationProxy`；站体与 EVA 现在采用 prepared→visible 两阶段接管：资源先在隐藏态完成初始化，再进入可见时间轴，减少 reveal 当帧的重处理。
- 空间站本地 augment 已收口为少量统一材质的双支臂；`NG_HALO` 与 `NG_HALO.001` 之类的坏节点通过规范化层隐藏。
- Hero 右侧 EVA 现在使用 NASA EMU 宇航服模型；宇航员与可复用的程序化缆绳几何锚定在空间站根节点上，不继承 `spinRef` 的 Z 轴卷动。
- 背景主视觉仍是本地纹理化深空层，但软边星点和 streak sprite 现在承担远景亮点，不再使用会暴露矩形边界的裸发光平面。
- 运行时 hero 配置已移除外部来源 URL；第一页只读取 `public/` 本地资源，来源外链仅保留在本文档。`r`n- NASA 内容通常不受版权保护，但仍应遵守 NASA 品牌与媒体使用指南，不得暗示 NASA 认可本站点。
- 如后续新增第三方模型或 HDRI，继续在本文件补充原始链接、作者、许可证和本地处理说明。


