# Asset Attribution

## Hero 3D Assets

| Asset | Local Path | Source | Author | License | Notes |
| --- | --- | --- | --- | --- | --- |
| Earth Day Map | `public/textures/hero/earth-day.jpg` | [NASA SVS Blue Marble / Topography Earth Map](https://svs.gsfc.nasa.gov/74418) | NASA Scientific Visualization Studio | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Official NASA Earth day map downloaded from official hosting and resized locally to 2K for the homepage hero. |
| Earth Cloud Map | `public/textures/hero/earth-clouds.jpg` | [NASA Visible Earth: Blue Marble Clouds](https://visibleearth.nasa.gov/images/57747/blue-marble-clouds) | NASA Visible Earth | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Official NASA cloud shell map used for the independent cloud layer on the hero Earth. |
| Earth Night Map | `public/textures/hero/earth-night.jpg` | [NASA Earth Observatory: Earth at Night Maps](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) | NASA Earth Observatory / NOAA NGDC | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Official NASA night lights map resized locally to 2K for hero emissive night-side detail. |
| Earth Normal Map | `public/textures/hero/earth-normal.png` | Derived locally from NASA Earth source textures | Project local derivative from NASA source | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Local normal map generated for the cinematic Earth surface material. |
| Earth Roughness Map | `public/textures/hero/earth-roughness.png` | Derived locally from NASA Earth source textures | Project local derivative from NASA source | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Local roughness map generated to separate land breakup from ocean highlight response on the hero Earth. |
| Gateway Lunar Space Station 3D Model | `public/models/hero/gateway-core.gltf` | [NASA 3D Resources](https://science.nasa.gov/3d-resources/gateway-lunar-space-station-3d-model/) | NASA Conceptual Image Lab | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Original NASA GLB converted locally into `gateway-core.gltf` + `gateway-core.bin`; runtime keeps the same geometry, node filtering, and material-repair path while dropping the single 66 MB container. |
| Gateway Lunar Space Station Texture Set | `public/models/hero/gateway-core/` | Derived locally from the same NASA GLB package | Local extraction from NASA source package | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Extracted PNG texture set referenced by `gateway-core.gltf`; each file remains under the 24 MB cap and preserves the original station material look without lossy recompression. |
| Station Hull Panel Texture | `public/textures/hero/station-hull.svg` | Repository local texture | Project local original work | Repository original work | Self-authored tiling panel texture used by retained hero support arms and as a fallback for missing-map station materials. |
| Deep Space Galaxy Backdrop | `public/textures/hero/space/galaxy-backdrop.svg` | Repository local texture | Project local original work | Repository original work | Legacy concept-sci-fi galaxy layer retained in-repo but no longer mounted in the shipped hero runtime. |
| Deep Space Nebula Layer A | `public/textures/hero/space/nebula-cyan.svg` | Repository local texture | Project local original work | Repository original work | Legacy cyan nebula layer retained in-repo but no longer mounted in the shipped hero runtime. |
| Deep Space Nebula Layer B | `public/textures/hero/space/nebula-indigo.svg` | Repository local texture | Project local original work | Repository original work | Legacy indigo nebula layer retained in-repo but no longer mounted in the shipped hero runtime. |
| Deep Space Dust Layer | `public/textures/hero/space/dust-amber.svg` | Repository local texture | Project local original work | Repository original work | Legacy warm dust layer retained in-repo but no longer mounted in the shipped hero runtime. |
| Star Sprite | `public/textures/hero/space/star-soft.svg` | Repository local texture | Project local original work | Repository original work | Self-authored feathered star sprite used to avoid square point highlights in the hero background. |
| Traffic Streak Sprite | `public/textures/hero/space/traffic-streak.svg` | Repository local texture | Project local original work | Repository original work | Self-authored soft streak sprite used for distant traffic highlights without visible quad edges. |
| Soft Nebula Main Backdrop | `public/textures/hero/space/nebula-soft-main.svg` | Repository local texture | Project local original work | Repository original work | Self-authored low-contrast purple/teal mist backdrop used as the current shipped hero nebula base. |
| Soft Nebula Right Haze | `public/textures/hero/space/nebula-soft-haze.svg` | Repository local texture | Project local original work | Repository original work | Self-authored warm gray-brown haze overlay used to keep the right side of the hero background softly populated without reverting to the older sci-fi layer stack. |
| Extravehicular Mobility Unit 3D Model | `public/models/hero/astronaut-eva-realistic.glb` | [NASA 3D Resources: Extravehicular Mobility Unit](https://science.nasa.gov/3d-resources/extravehicular-mobility-unit/) | NASA Johnson Space Center / NASA 3D Resources | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Official NASA EMU GLB downloaded directly from NASA 3D Resources and retuned as the small right-side EVA detail with programmatic drift and tether. |
| Escort Shuttle Kitbash | generated in `components/three/escort-shuttle-rig.tsx` | Repository local geometry | Project local original work | Repository original work | Built from primitive geometry for easier iteration and lighter runtime cost; preserved in-repo but no longer mounted in the shipped hero runtime. |

## Narrative Keyart Assets

| Asset | Local Path | Source | Author | License | Notes |
| --- | --- | --- | --- | --- | --- |
| Firewatch Parallax Layer 0 | `public/png/parallax0.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original backmost PNG layer provided by the user and used directly at runtime. |
| Firewatch Parallax Layer 1 | `public/png/parallax1.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original PNG layer provided by the user and used directly at runtime. |
| Firewatch Parallax Layer 2 | `public/png/parallax2.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original PNG layer provided by the user; contains the original `FIREWATCH` wordmark and shield in the source file. |
| Firewatch Parallax Layer 2 Clean | `public/png/parallax2-clean.png` | Derived locally from `public/png/parallax2.png` | Local derivative from user-provided official PNG | User-confirmed reuse rights | Local runtime derivative used as the clean base for layer 2 while the replacement identity is rendered separately at runtime. |
| Firewatch Parallax Layer 3 | `public/png/parallax3.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original PNG layer provided by the user and used directly at runtime. |
| Firewatch Parallax Layer 4 | `public/png/parallax4.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original PNG layer provided by the user and used directly at runtime. |
| Firewatch Parallax Layer 5 | `public/png/parallax5.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original PNG layer provided by the user and used directly at runtime. |
| Firewatch Parallax Layer 6 | `public/png/parallax6.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original PNG layer provided by the user and used directly at runtime. |
| Firewatch Parallax Layer 7 | `public/png/parallax7.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original PNG layer provided by the user and used directly at runtime. |
| Firewatch Parallax Layer 8 | `public/png/parallax8.png` | User-provided Firewatch official website parallax PNG layer | Campo Santo / user-provided asset | User-confirmed reuse rights | Original frontmost PNG layer provided by the user and used directly at runtime. |
| Ishimura Identity Overlay | `public/graphics/ishimura-identity.svg` | Repository local vector | Project local original work | Repository original work | Local replacement identity used as an independent overlay above `parallax2-clean.png`, so the replacement wordmark is not baked back into the Firewatch PNG source. |

## Notes

- Hero runtime uses a cinematic Earth material stack; the visible blue proxy shell is no longer part of the shipped scene.
- Earth surface shading was split into independent normal / roughness / emissive maps; the former `earth-detail.jpg` is no longer a runtime texture.
- The homepage no longer exposes a user-visible `StationProxy`; station assets now switch with a prepared -> visible handoff to avoid reveal-frame spikes.
- Local station augmentation has been reduced to a small number of shared-material support arms, while broken nodes such as `NG_HALO` variants are hidden by the normalization layer.
- The original `public/models/hero/gateway-core.glb` runtime container was replaced by `gateway-core.gltf` + `gateway-core.bin` + external PNG textures generated by `scripts/hero/convert-gateway-core-to-gltf.mjs`, keeping every shipped asset under 24 MB.
- The Hero EVA uses the official NASA EMU model and remains anchored to the station root without inheriting the old `spinRef` Z-roll.
- The second screen now uses the user-provided official Firewatch PNG stack directly at runtime, one local clean derivative for layer 2, one local Ishimura SVG overlay, and a runtime cleanup patch / black-rock handoff matte.
- The third screen no longer depends on external cover art; runtime visuals are generated from config-driven surface palettes, procedural code rows, CSS gradients, scan-line particles, and burn effects.
- The second screen no longer applies the old dusk-blue runtime grading; desktop full mode now treats the original PNG colors as the source of truth.
- User confirmed they have the right to reuse and modify the provided Firewatch PNG layers for this project.
- If additional third-party models or textures are added later, continue documenting the source URL, author, license, and local processing notes in this file.




