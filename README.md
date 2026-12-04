# ZZDSS · STEP / STL Viewer

可商用开源的浏览器端 **STEP（`.step` / `.stp`）** 与 **STL（`.stl`）** 三维预览前端。

A commercially usable open-source browser frontend for previewing **STEP** and **STL** CAD/mesh files.

## Features / 功能

- 本地上传或拖放打开文件
- 轨道旋转 / 平移 / 缩放，一键「适应视图」
- 基础光照与阴影；损坏或空文件有清晰错误提示
- STEP：`occt-import-js`（OCCT WASM，浏览器内解析）
- STL：`three.js` `STLLoader`
- 桌面与移动端可用

## Quick start / 本地运行

```bash
npm install
npm run dev
```

浏览器打开终端提示的地址（默认 `http://localhost:5174`）。

生产构建：

```bash
npm run build
npm run preview
```

示例文件：`public/samples/cube.stl`、`public/samples/cube.step`（界面内也可一键加载）。

## Supported formats / 支持格式

| Format | Extensions | Loader |
| --- | --- | --- |
| STEP | `.step` / `.STEP` / `.stp` / `.STP` | occt-import-js (`ReadStepFile`) |
| STL | `.stl` / `.STL` (ASCII / binary) | three.js `STLLoader` |

若系统文件选择器看不到 `.STEP`，可直接把文件拖进页面；也会根据 `ISO-10303-21` 文件头识别 STEP。

## License stack / 许可摘要

| Layer | Package | License | Notes |
| --- | --- | --- | --- |
| 本项目应用代码 | zzdss | **MIT** | 见 `LICENSE` |
| 渲染 | `three` | MIT | 含 STLLoader |
| React 三维 | `@react-three/fiber`, `@react-three/drei` | MIT | |
| UI 框架 / 构建 | `react`, `vite` | MIT | |
| STEP 导入 | `occt-import-js` (+ OCCT) | **LGPL-2.1** | 可商用；WASM 作为独立可替换模块加载 |

**为何选用 LGPL 的 STEP 方案：** Open CASCADE Technology（OCCT）本身为 LGPL-2.1（含 Open CASCADE Exception）。纯 MIT/Apache 的完整 STEP 内核并不现实；需求亦允许 `occt-import-js` 一类可商用绑定。本仓库将 `occt-import-js.js` / `.wasm` **原样、单独** 放在 `/occt/`，便于按 LGPL 替换；许可证全文见 `public/licenses/` 与 `THIRD_PARTY_NOTICES.md`。

本仓库应用代码以 **MIT** 发布；使用 STEP 功能时请遵守 LGPL-2.1 对 `occt-import-js` / OCCT 的义务（保留声明、提供对应源码获取方式、保持库可替换等）。

## Stack

- Vite + React + TypeScript
- three.js + React Three Fiber + Drei
- occt-import-js 0.0.23（浏览器 WASM）

## Project layout

```
src/
  components/   # Canvas & mesh rendering
  lib/          # STEP/STL loaders, types
public/
  occt/         # Replaceable LGPL WASM assets
  licenses/     # occt / occt-import-js license texts
  samples/      # Demo STEP & STL
```
