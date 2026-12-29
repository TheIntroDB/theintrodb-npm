# Contributing

Thanks for contributing to `theintrodb`. This file is for human contributors;
AI coding agents should read `AGENTS.md` for consumer-facing guidance.

## Development Environment

- Node >= 18
- pnpm (this repo uses a pnpm workspace; do not use `npm install` or `yarn`)

## Setup

```bash
pnpm install
```

## Commands

```bash
pnpm build       # compile TypeScript into lib/
pnpm test        # run the Jest suite with coverage
pnpm test:watch  # run Jest in watch mode
pnpm lint        # Biome check with --write over src/ and test/
pnpm typecheck   # tsc --noEmit
pnpm clean       # remove the lib/ build output
```

Run `pnpm lint`, `pnpm typecheck`, and `pnpm test` before pushing. CI runs the
suite on pull requests, and coverage is reported to Codecov.

## What To Change

- Public API surface and runtime validation live in `src/funcs.ts`.
- Types and schemas live in `src/types.ts`.
- Add or update Jest unit tests under `test/` for any behavior change,
  especially payload validation, transport, and response parsing.
- The `docs/` folder is the published documentation site (GitHub Pages). Keep
  it in sync when public behavior or types change.

## Releasing

Nothing bumps a version by hand, and merging does not publish. The pipeline is
two workflows and one decision:

1. `📝 Update Release Draft` keeps a draft GitHub Release current from the pull
   requests merged into `main`, per `.github/release-drafter.yml`. The draft's
   tag is the version it proposes, and the proposed number is what ships — edit
   the tag on the draft first if it is not the increment you want.
2. Publishing that draft creates the tag and starts `Release`, which checks out
   the tag, runs the suite, publishes that exact version to npm with a provenance
   statement, and records the version in `package.json` on `main`.

The pull request title is therefore load-bearing: it decides both the notes and
the version the draft proposes. Use the Conventional Commits spec:

- `feat(scope): ...` for features (minor release)
- `fix(scope): ...` for bug fixes (patch release)
- `build(deps): ...` for dependency updates (patch release)
- Breaking changes: `feat(api)!: ...` in the pull request title, or the `breaking` label (major release). The drafter reads the pull request, never a commit body's `BREAKING CHANGE:` footer.

There is a commitizen setup for guided commits:

```bash
pnpm cz
```

## Pull Requests

Fill out the pull request template and confirm:

- `pnpm lint` passes
- `pnpm test` passes
- New or updated tests cover the change
- Docs are updated when public behavior changes
- Commits follow Conventional Commits
