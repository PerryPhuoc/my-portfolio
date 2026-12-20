# Copilot instructions

## Commands

- `npm run dev` — start the Next.js development server.
- `npm run build` — create a production build.
- `npm run start` — serve the production build.
- `npm run lint` — run ESLint.

There is no test script or configured test runner, so there is currently no single-test command. For a focused lint check, run `npx eslint <file>`.

## Architecture

- This is a Next.js App Router application. Routes and route handlers live under `src/app`; shared UI components are in `src/components`.
- The public portfolio page reads profile content from `src/data/profile.ts` and project content through `src/data/projects.ts`, which imports `src/data/projects.json`. Project detail routes resolve the slug against that shared project data.
- Admin sign-in verifies a TOTP code in `src/app/api/auth/verify/route.ts` and issues a signed, one-day JWT cookie using `src/lib/auth.ts`. The admin landing page verifies that session server-side.
- `src/app/api/admin/projects/route.ts` currently implements a session-protected `PUT` that reads and updates `src/data/projects.json` through the GitHub Contents API. It requires `GITHUB_TOKEN`, `GITHUB_OWNER`, and `GITHUB_REPO`. The current project editor does not call this endpoint; its save action is not persistent. Do not treat the admin CRUD flow as complete.
- The session-protected CV regenerator lives in `src/app/admin/cv` and `src/app/api/admin/cv-generate/route.ts`. It uses `OPENAI_API_KEY` or `GEMINI_API_KEY` with standard `fetch`, and falls back to a client-side keyword-matched preview when neither is configured. CV facts come from `src/data/profile.ts` and `src/data/projects.json`; keep generated experience and project claims grounded in those sources.
- No database integration is currently present. `next.config.ts` has no custom options and there is no `vercel.json`.

## Repository-specific conventions

- Use the `@/*` alias for imports from `src/*`.
- Keep route/component styles in colocated CSS Modules (`*.module.css`).
- Keep portfolio profile and project content in `src/data`; preserve the `Project` type in `src/data/projects.ts` when changing project fields so public pages and admin code share the same shape.
- API handlers are colocated with routes using Next.js App Router `route.ts` files. Keep session checks on admin write operations; GitHub-backed writes update the repository JSON rather than a database.
