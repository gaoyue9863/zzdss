# zzdss-step-converter

Minimal **STEP → binary STL** HTTP service.

- Engine: `occt-import-js` (**LGPL-2.1**) — runs **only on the server**
- This folder’s glue code: MIT

```bash
npm install
npm start
# POST /api/convert/step  field: file
# GET  /api/health
```

Default port: `8787` (`PORT` env overrides).
