# Freebuff preview configuration (Nova)

The `freebuff-preview` CLI is not exposed inside this workspace, so these
commands could not be executed here. They are the exact commands to save in
Freebuff (or run in a workspace where the CLI is available):

```bash
freebuff-preview set-install "npm install"
freebuff-preview set-build  "npm run build"
freebuff-preview set        "npm run ui" 3000
```

Notes (verified against the code):

- `npm run ui` runs `node dist/server.js` (Nova UI, `nova-ui`).
- The server binds `0.0.0.0` and honors the injected `PORT` env var, so
  Freebuff's managed preview port is respected automatically (default 3000).
- Install must run first so `dist/` exists before the dev command starts
  (`npm run ui` is intentionally not a source watcher; edit-and-restart or run
  `npm run dev:ui` / `npm run dev` for hot reload via `tsx`).
- `.gitignore` already excludes `node_modules/`, `dist/`, `output/` and env
  files, so the preview build output never pollutes the repo.
