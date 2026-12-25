# AGENTS.md

Trackio. Team project, public repo on GitHub.
If a rule here fights the task, say so and get sign-off before breaking it.

## Layout

One pnpm workspace, 2 surfaces and a server, shared logic.

- `apps/web`: React + Vite + Tailwind. The browser app.
- `apps/mobile`: Expo / React Native for iOS and Android. Its own UI; it does not reuse web components.
- `apps/server`: Hono + better-auth for accounts, `POST /api/sync` for docs. Postgres via `DATABASE_URL`, else an embedded PGlite in `apps/server/.pglite`. Production needs `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`. The apps show the account section only when `VITE_SERVER_URL` or `EXPO_PUBLIC_SERVER_URL` names the server; it accepts bearer tokens from any origin, so it sets no cookies to protect.
- `packages/core`: pure logic both UIs import as `@trackio/core/<file>`. Anything that decides lives here, with its test.

There is no desktop app; the web app covers the desktop.

`nix/trackio.nix` is the whole production host (`nixosConfigurations.trackio`, lakape's laptop (ASUS X540NA, VLAN 22, 192.168.22.10)). It is public at `trackio.anien.me` with open sign-up, so every server route checks the session and limits each user; the model behind `/api/ai` serves everyone one request at a time. Every green CI run on `main` deploys it (`.github/workflows/deploy.yml`, over Tailscale as `deploy`); by hand: `nixos-rebuild switch --flake .#trackio --target-host leonhard@100.109.166.104 --sudo`, rollback with `--rollback`. Never edit the host by hand. `.github/workflows/health.yml` calls `/api/health` from outside every 15 min and keeps an issue titled `trackio.anien.me is down` open while it fails. The only state outside git is `/etc/trackio.env` (`BETTER_AUTH_SECRET`, root-only), `/etc/ki-api-key`, `/etc/restic-env`, `/etc/restic-password` (all root-only) and the Postgres data. lakape's local model (Gemma 4 E4B, llama.cpp) answers at `https://ki.anien.me:8443/v1` (OpenAI API, `Authorization: Bearer` with the key in `/etc/ki-api-key`, root-only); requests queue one at a time, so give clients a long timeout. After a dependency change, `nix build .#nixosConfigurations.trackio.config.system.build.toplevel` prints the new `pnpmDeps` hash for `nix/package.nix`.

Every UI follows `docs/styleguide.md`. Every UI string is a key in `@trackio/core/i18n`, in English and German. Everything a user records is a doc in `@trackio/core/store`: saved on the device first, never hard-deleted (a tombstone without its content, for sync), newest `updatedAt` wins; an edit always stamps later than the doc it replaces. Logging in to an existing account lets the account's version win for every doc the device also has. Only the server sets `seq`; a doc without it still has to be pushed.

A feature is done when it works on web and mobile, or the issue says why one is left out.
Every UI change is checked in the web app with touch emulation at 390 px and at 1280 px. A PR does not wait for a native check: from time to time one session walks through `main` on the emulator and files what it finds as issues. Only one session uses the emulator at a time.
Add mobile dependencies with `pnpm exec expo install <pkg>` in `apps/mobile`, so they match the Expo SDK.

## Checks

`nix develop` (or direnv) provides Node and pnpm.
Vite+ (`vp`) runs everything: `vp check` formats, lints and type-checks, `vp test run` runs the tests, `vp run -r build` builds.
CI runs these 3 on every PR. The pre-commit hook runs `vp staged`.
Start with `pnpm dev` (web), `pnpm dev:mobile` (Metro for the debug build) and `pnpm dev:server` (port 3000).
`nix develop .#android` adds the Android SDK and creates the emulator `trackio`: run `emulator -avd trackio`, then `pnpm dev:mobile` and press `a`. `CI=1` turns off Metro's file watching, so edits stop reaching the app. Expo Go lacks the native modules since #272, so a phone needs a debug build from the same shell: `expo prebuild -p android`, then in `apps/mobile/android` `./gradlew assembleDebug -Pandroid.aapt2FromMavenOverride=$ANDROID_HOME/build-tools/37.0.0/aapt2` and `adb install`; on a machine with little free memory add `--max-workers=2` and run it under `taskset -c 0-2`.

## Taste

- Find the real constraint first, then the simplest model that makes the right behaviour unsurprising.
- Most result with least code. Prefer deletion over addition. Fix the root cause.
- Flat call hierarchy. No one-caller wrappers, no layers for hypothetical needs.
- One decision in one place. A new control reuses the existing ones (segmented control, sheet, caption) instead of a style of its own.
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
- A logic bug gets a failing test first.
- No sleeps, timeouts or retries in tests; wait for the state. A flaky test is fixed, not retried.

## Workflow

- Work is a GitHub issue. Plans, reports and todos become issues, not files.
- Work that can only happen later gets the label `later` and names its condition; work waiting on something outside the repo gets `blocked`.
- Each change in its own branch and git worktree off `origin/main`, never stacked on another open PR; commit after each step, stage files by name. Before opening a PR, `git diff --stat origin/main...HEAD` lists only files the issue needs.
- Everything reaches `main` through a PR (a ruleset requires it and a green `check`): `.github/pull_request_template.md` filled in, `Closes #<n>` per issue, squash merge.
- Every PR has screenshots in its Screenshots section: before/after for a changed screen, otherwise the new state. Commit them to the `pr-assets` branch, never the PR branch, and embed them as `https://github.com/davidflasch2009/trackio/blob/<sha>/<path>?raw=true`. Without a visible effect, write `No screenshot: <reason>`.
- Commit subject: lowercase `area: what it does`.
- Toolchain and dependencies come from `flake.nix`.
- `.claude/skills/` has `review`, `ship`, `auto-ship`, `grilling` (`grill-me` calls it) and `frontend-design` (Anthropic, for every new screen); they follow this file.
