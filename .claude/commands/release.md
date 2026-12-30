---
description: Release a new j-kompact version per semver (adjust tests, update CHANGELOG & README, bump package.json + jsr.json, tag, release)
argument-hint: "[patch|minor|major]"
---

Run the release procedure for `jund-fauz/j-kompact`. Bump: `$ARGUMENTS` (default: determine it yourself from the changes since the last release).

## 1. Check the state

- Follow `CLAUDE.md` and read `notes/gotchas.md` first. Re-read all involved files directly from disk (not from a previous turn's memory).
- `git status -sb` and `git log --oneline -10` — understand the unreleased changes. Uncommitted changes belong to the user: do not overwrite, discard or restore them. If they are part of the release, ask before committing them.
- `git fetch origin`, then `git pull --ff-only` if `main` is behind: the `push-gas` workflow commits the Google Apps Script badge (`docs: Google Apps Script badge vN [skip ci]`) to `main` after every tag.
- `git log v<last-version>..HEAD --oneline` to see changes since the last tag (read the last tag from `git tag --sort=-v:refname | head` or `gh release list --repo jund-fauz/j-kompact`).
- Determine the proposed semver bump from the changes (see step 3). If it would be a **major** release (including `0.x` → `1.0.0`), stop here and ask for the user's explicit approval **naming the version number** before preparing tests, edits, documentation, or other release materials. Do not infer approval from the `/release` request itself, nor from a generic "ok" / "bump" / "rilis".

## 2. Checks and tests

- Run `bun run typecheck` and `bun run test`.
- Run `bun run build:gas` in the background (it takes about half a minute, more when little memory is free) and wait for its notification; never run two at once (`dist/gas.tmp` is shared). The JSDoc of `dist/gas` must stay readable by OpenIDEA with the Apps Script plugin ([0020](../../notes/decisions/0020-jsdoc-gas-terbaca-openidea.md)).
- If any test fails or needs adjusting (new behavior, new cases), fix the tests in `tests/` and re-run until green.
- Make sure every new behavior has a test.
- For new functions/methods in `src/` that lack a JSDoc, add one with a short description of what it does (on the first overload for overloaded ones; `@internal` for internal helpers). Do this without confirmation.
- **JSDoc for every parameter** of every function/method in `src/`, old ones included (internal helpers too). Do this without confirmation, comments only:
  - One `@param name - explanation` per parameter: what it is for, its default and the effect of its values. On the first overload for overloaded ones.
  - One `@param options.key - explanation` per `options` key (and per key of any other object parameter). Keys of a named options type are described on the type instead.
  - The explanation only, **never the type**: no `@param {string} name`. The type is already in the TypeScript signature.
  - Follow what the code really does, and correct a description that no longer matches it.
- **Adjust the types to the run-time behavior** of every function/method changed since the last release ([0017](../../notes/decisions/0017-tanpa-any.md)). Do this without confirmation, types only (no run-time change):
  - Parameters accept every value the code handles on purpose (e.g. `null` / `undefined` when it uses `?? 0`, nested or readonly arrays when it flattens) and reject what gives a wrong result (`NaN`, an error).
  - The return type covers every value that can be returned, and depends on the input (generic / overload) when the result does. No cast that hides a possible value.
  - A function and the `KArray` / `KObject` / ... method with the same name accept the same values.
  - Test it without casts: a call that must compile, and `// @ts-expect-error` for one that must not.
  - A narrower type that rejects code that compiles today is **breaking (types)**: see step 3.
- No `any` in `src/`, `tests/`, `scripts/`, `global.d.ts` (including `as any` and `KArray<any>`), and no private field `#x` in `src/`.

> **STOP on a critical bug.** If you find a critical bug (e.g. a crash, data corruption, fundamentally wrong behavior, a regression that breaks a core feature, a broken Apps Script build), STOP the release procedure here. Do not continue to version bump, CHANGELOG edit, tag, or release. Report the bug to the user and wait for a decision — the release may continue only after the bug is fixed (or the user explicitly decides to proceed).

## 3. Determine the new version (semver)

- Take the largest change since the last release, not always a patch.
- While the version is `0.x`: a breaking change **and** a new feature → minor (`0.16.0` → `0.17.0`); only bug fixes / internal changes → patch. Never go to `1.0.0` on your own.
- From `1.0.0` on: breaking change → major; new feature → minor; fix only → patch.
- Breaking changes for TypeScript users only (types) are breaking too: mark them `**Breaking (types):**` in CHANGELOG.
- Write the version without the `v` prefix for CHANGELOG, `package.json` and `jsr.json` (e.g. `0.17.0`), and with the `v` prefix for the git tag (`v0.17.0`).

## 4. Bump the version (REQUIRED)

- Set `"version"` to the new version in **both** `package.json` and `jsr.json`. They must be equal to each other and to the tag: `publish.yml` fails the JSR publish on any mismatch.
- Check: `node -p "require('./package.json').version + ' ' + require('./jsr.json').version"` prints the new version twice.

## 5. Update CHANGELOG.md

- Move the contents of `## [Unreleased]` (near the top, below the intro) to a new heading `## [X.Y.Z] - YYYY-MM-DD` (today's date). If `[Unreleased]` is empty or incomplete, write the entries from the commits since the last tag.
- Sections, in this order: `Added` / `Changed` / `Deprecated` / `Removed` / `Fixed` / `Documentation`, then `Tests`. A short paragraph under the heading may explain the release (and link the decision in `notes/decisions/`).
- Leave `## [Unreleased]` in place (empty) above the new version heading.

**Compare links in the footer** (bottom of CHANGELOG, pattern `[version]: https://github.com/jund-fauz/j-kompact/compare/...`):

- Update `[Unreleased]` to point from the new version: `compare/v0.16.0...HEAD` → `compare/v0.17.0...HEAD`.
- Add a new link line for the release, right below `[Unreleased]`: `[0.17.0]: https://github.com/jund-fauz/j-kompact/compare/v0.16.0...v0.17.0`.
- Leave the older version links in place.

## 6. Update README and notes

- `README.md` (EN) **and** `README.id.md` (ID) must describe **every** function/method and **every** parameter and `options` key one by one (purpose, default, effect of each value), with no hidden feature. If a feature/API changed behavior, sync both files. If nothing needs changing, skip.
- Do not edit the Google Apps Script badge by hand: `push-gas.yml` updates it after the tag.
- Write the release in today's `notes/journal/YYYY-MM-DD.md` (what was released, test results, problems) and update the index in `notes/README.md` if a file was added. New gotchas go to `notes/gotchas.md`.

## 7. Commit, tag, push

Use [Conventional Commits](https://www.conventionalcommits.org/), one commit per change, not a single `Release` commit. Order: commit code/feature/fix first, then docs, then the version bump, and commit CHANGELOG **last** — the tag points to that CHANGELOG commit.

Commit message patterns:

- `feat(<scope>): <description>` — new feature (e.g. `feat(array): unique(retriever) returns a new KArray`); add `!` for a breaking change (`feat(object)!: …`)
- `fix(<scope>): <description>` — bug fix
- `refactor(<scope>): …` / `chore: …` — non-functional change
- `docs(readme): <description>` — change to README.md / README.id.md
- `docs(notes): <description>` — change to `notes/`
- `chore(version): bump version to 0.17.0` — `package.json` + `jsr.json`
- `docs(changelog): add 0.17.0 entry` — the last commit that adds the new version entry in CHANGELOG.md

Example commit order for a `v0.17.0` release:

```
…       feat(array): …
…       docs(readme): …
…       docs(notes): journal 2026-12-29
…       chore(version): bump version to 0.17.0
…       docs(changelog): add 0.17.0 entry   ← tag v0.17.0 points here
```

Steps:

- Commit each change separately with the messages above (`git add <file>` then `git commit -m "…"`), not a single `git add -A`. Do not add attribution lines.
- After the last CHANGELOG commit: `git tag v0.17.0` on that HEAD.
- Push the branch first, then the tag, separately: `git push origin main && git push origin v0.17.0` (not `--tags` in one go).

## 8. Release on GitHub

- Extract the new version's section from CHANGELOG (from `## [0.17.0]` up to, but not including, `## [0.16.0]`, without its heading) as the release notes, into the scratchpad (not the repo), e.g.:

  ```bash
  awk '/^## \[0.17.0\]/{f=1;next} /^## \[0.16.0\]/{f=0} f' CHANGELOG.md | sed '1{/^$/d}' > "<scratchpad>/notes.md"
  ```

- `gh release create v0.17.0 --title v0.17.0 --notes-file "<scratchpad>/notes.md"` (use the CHANGELOG notes, not `--generate-notes`).

## 9. Verify the publish (from the tag)

The tag starts two workflows; watch them with `gh run list --repo jund-fauz/j-kompact --limit 5` and `gh run watch <id>`:

- **`Publish to JSR`** (`publish.yml`): checks tag = `package.json` = `jsr.json`, typecheck, test, then `bunx jsr publish`. Check the version is on JSR: `Invoke-RestMethod https://jsr.io/@jund-fauz/j-kompact/meta.json` (the new version is in `versions`, and `latest` is it).
- **`Push to Google Apps Script`** (`push-gas.yml`): builds `dist/gas`, pushes it with clasp, creates an Apps Script version and commits the new badge to `main`. Afterwards `git pull --ff-only` so the local `main` has the badge commit.
- If a workflow fails, read its log (`gh run view <id> --log-failed`), report it to the user, and do not re-tag without asking.
