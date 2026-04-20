# MCP-APP-1 (monorepo)

- **`frontend/`** — Vite + React UI (Tauri scaffold under `frontend/src-tauri/`).
- **`backend/`** — Node + Express API (default port **3849**, see `backend/.env`; `npm run dev:backend` from repo root).

From the repo root you need **both** processes: `npm run dev:frontend` (or `npm run dev`) **and** `npm run dev:backend`. In dev, Vite proxies `/api` to the backend (default **http://localhost:3849**). If uploads fail with `{"error":"Route not found"}`, something else is still bound to that port — change `PORT` in `backend/.env` and the `target` in `frontend/vite.config.ts` to the same value.

The Vite dev server uses a **fixed port `1420`** (see `frontend/vite.config.ts` and Tauri `devUrl`). Open **http://localhost:1420/** in the browser. If port `1420` is already in use, stop the other process or change the port in both places.

## GitHub (create repo and push)

This project is git-initialized on `main` with `origin` set to `https://github.com/imfromthefiye/mcp-app-1.git`. Secrets stay out of git (see root `.gitignore`).

1. Install and log in: `brew install gh` (if needed), then `gh auth login`.
2. Create the remote repo and push: from the repo root run  
   `gh repo create mcp-app-1 --public --source=. --remote=origin --push`

If you prefer the website: create an empty repo **mcp-app-1** under `imfromthefiye` (no README), then run `git push -u origin main`.

---

## React + TypeScript + Vite (frontend)

The frontend template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
