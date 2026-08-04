# Freebuff preview configuration (Nova)

The `freebuff-preview` CLI is not exposed inside this workspace, so the
settings must be saved from the Freebuff **Preview** UI (Environment tab →
gear icon). Use these values:

| Setting       | Value                   |
| ------------- | ----------------------- |
| Install       | `npm install`           |
| Build         | `npm run build`         |
| Dev command   | `node dist/server.js`   |
| Port          | `3000`                  |

If the platform still runs the dev command as `npm run ui`, the fallback
`ui---p` npm script alias in `package.json` makes `npm run ui---p 3000`
resolve and boot the server correctly.

Notes (verified against the code):

- `node dist/server.js` (Nova UI, `nova-ui`) is the recommended dev command:
  it ignores any trailing args the platform appends (e.g. `-p 3000`), binds
  `0.0.0.0`, and honors the injected `PORT` env var, so Freebuff's managed
  preview port is respected automatically (default 3000).
- `npm run ui` runs the same server (`node dist/server.js`). The `ui---p`
  alias exists only so the platform's port-concatenated form
  (`npm run ui---p 3000`) also boots instead of failing with
  `Missing script: "ui---p"`.
- Install must run first so `dist/` exists before the dev command starts
  (`node dist/server.js` is intentionally not a source watcher; edit-and-
  restart or run `npm run dev:ui` / `npm run dev` for hot reload via `tsx`).
- `.gitignore` already excludes `node_modules/`, `dist/`, `output/` and env
  files, so the preview build output never pollutes the repo.
