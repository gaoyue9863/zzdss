# ZZDSS · Mesh Viewer + server-side STEP

浏览器端 **MIT** 网格预览（`.stl` / `.gltf` / `.glb`）。  
**STEP（`.step` / `.stp`）** 在可选的 **Node 转换服务**中解析（`occt-import-js`，LGPL-2.1），返回 STL 后再由前端加载。

> 路径 B：闭源主项目可嵌入 MIT 前端；STEP 的 LGPL 义务留在转换服务侧。详见 `THIRD_PARTY_NOTICES.md`。

## Quick start

### 前端 + 转换服务（推荐）

```bash
npm install
npm --prefix server install
npm run dev:all
```

- Web UI: http://localhost:5174  
- Converter: http://localhost:8787 （Vite 已将 `/api` 代理到此）

仅前端（只能直接打开 STL/glTF）：

```bash
npm install
npm run dev
```

仅转换服务：

```bash
npm --prefix server install
npm run dev:server
# POST http://localhost:8787/api/convert/step  multipart field: file
```

生产构建前端：

```bash
npm run build && npm run preview
```

自检：

```bash
npm run verify:loaders    # 前端 STL
npm run verify:convert    # 服务端 STEP→STL（需 server 依赖）
```

### curl 转换示例

```bash
curl -fsS -F "file=@public/samples/cube.step" \
  -o /tmp/out.stl \
  http://127.0.0.1:8787/api/convert/step
```

## Supported formats

| 场景 | 格式 | 哪里处理 | 许可 |
| --- | --- | --- | --- |
| 浏览器直开 | `.stl` ASCII/binary | three.js STLLoader | MIT |
| 浏览器直开 | `.gltf` / `.glb` | three.js GLTFLoader | MIT |
| 上传 STEP | `.step` / `.stp` | `server/` → STL → 前端 | 服务端 LGPL-2.1 |

## License summary

| Layer | License |
| --- | --- |
| 本仓库前端应用代码 | MIT |
| three / R3F / Drei / React / Vite | MIT |
| `server/` 应用胶水代码 | MIT |
| STEP 引擎 `occt-import-js` + OCCT（仅 server） | **LGPL-2.1** |

### 闭源主项目集成建议

1. **嵌入前端**：作为 npm 包 / iframe；前端依赖保持 MIT。  
2. **STEP**：调用你方部署的转换 API（可基于本仓库 `server/`），或自建同等接口；在服务端 NOTICE 中声明 LGPL。  
3. **不要**把 `occt-import-js` 打进浏览器 bundle。  
4. 更细的合规说明见项目 Agent Store 文档 `docs/license-closed-source-integration.md`（路径 B）。

## Layout

```
src/                 # MIT browser viewer
server/              # STEP→STL service (LGPL engine)
public/samples/      # cube.stl / cube.step / as1.stp
```
