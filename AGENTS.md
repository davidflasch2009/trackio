# AGENTS.md

Trackio. Team project, public repo on GitHub.
If a rule here fights the task, say so and get sign-off before breaking it.

## Layout

One pnpm workspace, 3 surfaces, shared logic.

- `apps/web`: React + Vite + Tailwind. The browser app.
- `apps/desktop`: Electron around the `apps/web` build. Native-only things (files, tray, updates) live here.
- `apps/mobile`: Expo / React Native for iOS and Android. Its own UI; it does not reuse web components.
- `packages/core`: pure logic both UIs import as `@trackio/core/<file>`. Anything that decides lives here, with its test.

A feature is done when it works on web, desktop and mobile, or the issue says why one is left out.
Add mobile dependencies with `pnpm exec expo install <pkg>` in `apps/mobile`, so they match the Expo SDK.

## Checks

`nix develop` (or direnv) provides Node, pnpm and an Electron that runs on NixOS.
Vite+ (`vp`) runs everything: `vp check` formats, lints and type-checks, `vp test run` runs the tests, `vp run -r build` builds.
CI runs these 3 on every PR. The pre-commit hook runs `vp staged`.
Start with `pnpm dev` (web), `pnpm dev:desktop` (needs `pnpm dev` running) and `pnpm dev:mobile` (Expo Go).

## Taste

- Find the real constraint first, then the simplest model that makes the right behaviour unsurprising.
- Most result with least code. Prefer deletion over addition. Fix the root cause.
- Flat call hierarchy. No one-caller wrappers, no layers for hypothetical needs.
- One decision in one place.
- Complexity sits at the edges (adapters, I/O); the core stays pure and the UI dumb.
- Every way in has a way out and a way to see it. A feature is done when every way to reach it works.
- Let types be inferred; annotate only boundaries. No `any`.
- React effects only sync with something outside React. Derive in render, act in handlers.
- Weigh runtime cost: data over the wire, long lists, animations that repaint all the time.
- Check library APIs against the installed version, not from memory.
- No comments unless the code cannot say it. No dead or commented-out code.
- Code, identifiers, commits, comments and docs in English. Numbers as digits.
- Docs stay short and hold only what the code cannot show.

## Tests

- Test what can break: logic, parsing, state, persistence, races. Not what types guarantee, copy text or wiring.
- Once, at the lowest layer that sees the fault. Extend an existing test before writing a new one.
- A logic bug gets a failing test first. A purely visual bug gets before/after screenshots in the PR.
- No sleeps, timeouts or retries in tests; wait for the state. A flaky test is fixed, not retried.

## Workflow

- Work is a GitHub issue. Plans, reports and todos become issues, not files.
- Work that can only happen later gets the label `later` and names its condition; work waiting on something outside the repo gets `blocked`.
- Each change in its own branch and git worktree off `origin/main`; commit after each step, stage files by name.
- Code reaches `main` through a PR: `.github/pull_request_template.md` filled in, `Closes #<n>` per issue, squash merge. Only docs may go to `main` directly.
- Commit subject: lowercase `area: what it does`.
- Toolchain and dependencies come from `flake.nix`.
- `.claude/skills/` has `review`, `ship`, `auto-ship` and `grilling` (`grill-me` calls it); they follow this file.
