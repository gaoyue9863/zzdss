# Third-party notices / 第三方声明

## Architecture note / 架构说明（路径 B）

- **Browser frontend（浏览器前端）**：仅使用 **MIT / Apache-2.0** 依赖预览网格（STL / glTF）。**不**在浏览器加载 `occt-import-js`。
- **STEP conversion service（`server/`）**：可选本地/部署服务，使用 **occt-import-js（LGPL-2.1）** 将 STEP 转为 STL。LGPL 义务落在**服务端分发**，不进入前端 bundle。

闭源主项目若只嵌入前端、自建或采购转换服务，前端 SBOM 可保持纯 MIT 友好；若你自行分发本仓库的 `server/`，仍须履行 occt/OCCT 的 LGPL 义务。

---

## Frontend runtime

| Package | License | Role |
| --- | --- | --- |
| react / react-dom | MIT | UI |
| three | MIT | WebGL + STLLoader + GLTFLoader |
| @react-three/fiber | MIT | React bindings |
| @react-three/drei | MIT | Controls / shadows |

Build tools (`vite`, `@vitejs/plugin-react`, `typescript`) are MIT / Apache-2.0 and are not required at runtime in production static hosts.

---

## Server: occt-import-js（仅 `server/`）

- Project: https://github.com/kovacsv/occt-import-js
- Version: 0.0.23
- License: **LGPL-2.1**
- Used by: `server/src/index.mjs` only
- License texts (from npm package): `server/node_modules/occt-import-js/dist/license.occt-import-js.txt`, `license.occt.txt`

Corresponding source: https://github.com/kovacsv/occt-import-js/tree/0.0.23 (with pinned OCCT submodule).

---

## Open CASCADE Technology (OCCT)

- License: **LGPL-2.1** with the Open CASCADE Exception
- Used only through the server-side `occt-import-js` WASM build
