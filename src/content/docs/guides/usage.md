---
title: Usage
description: Run mm, select changes, and understand the message it generates.
---

`mm` generates a commit message from the changes Git reports and commits them.
Preview the message first whenever you are unsure, because a plain `mm` commits
immediately.

```sh
mm --print   # generate and print the message only
mm           # generate and commit
```

## Common options

| Option | Meaning |
| --- | --- |
| `-a`, `--add` | Stage all changes, including untracked files, then commit |
| `-e`, `--edit` | Open the generated message in Git's editor before committing |
| `-p`, `--print` | Print the message and exit; never commit (`-d`, `--dry-run` are aliases) |
| `--json` | Print the message as JSON (`type`, `scope`, `subject`, `body`, `files`); implies `--print` |
| `-m`, `--message <MSG>` | Merge the generated description with an existing message, or override a chat subject |
| `-s`, `--staged` | Only use staged changes; never fall back to unstaged changes |
| `-c`, `--config <FILE>` | Use this commitlint configuration instead of searching |
| `--chat` | Copy the chat subject and last message (see [Chat modes](/guides/chat-modes/)) |
| `--no-verify` | Bypass Git commit hooks |
| `--verbose` | Print diagnostics to stderr with an `[mm]` prefix |

[CLI reference](/reference/cli/) lists every option, alias and flag.

## How changes are selected

```mermaid
flowchart TD
    run(["mm [options]"]) --> config["read mm.json"]
    config --> addq{"--add and not --print?"}
    addq -- yes --> stage["git add -A<br/>untracked files included"]
    addq -- no --> changes
    stage --> changes["ask Git for the changes"]
    changes --> stagedq{"is anything staged?"}
    stagedq -- yes --> index["use the index only"]
    stagedq -- no --> stagedonly{"--staged?"}
    stagedonly -- yes --> empty["no changes<br/>Error: no changes files can be seen"]
    stagedonly -- no --> autoq{"autoAdd set,<br/>no --add, no --print?"}
    autoq -- yes --> restage["git add -A,<br/>then ask Git again"]
    autoq -- no --> worktree["use tracked worktree changes,<br/>committed with . as a pathspec"]
    restage --> worktree
    index --> msg["generate the message from these files"]
    worktree --> msg
```

1. If anything is staged, only the staged changes are used.
2. If nothing is staged, `mm` stages all changes, including untracked files, and
   commits them. This is the default (`autoAdd: true`).
3. With `"autoAdd": false` in `mm.json`, tracked working-tree changes are
   committed with `.` as a pathspec, like `git commit -m MSG .`, and untracked
   files are ignored unless `--add` is passed.

`--staged` disables the fallback, so an empty index becomes an error instead of
using the worktree.

`--print` never changes the repository. `--add` stages only for a real commit, so
`mm --print --add` still excludes untracked files from the preview; if only
untracked files exist, it reports that it cannot find changes.

`autoAdd` defaults to `true`. Set `"autoAdd": false` in
[mm.json](/guides/configuration/) to commit only tracked worktree changes when
nothing is staged.

## How the message is built

The description comes from the changed paths:

```mermaid
flowchart TD
    files["changed files"] --> countq{"how many?"}
    countq -- "1" --> one["update src/main.rs, create foo.rs,<br/>delete old.txt, move a.rs to lib"]
    countq -- "2 to 4" --> sameq{"every action the same?"}
    sameq -- yes --> list["update src/main.rs and src/lib.rs"]
    sameq -- no --> counts["update 1 file and create 1 file"]
    countq -- "5 or more" --> counts2["update 5 files,<br/>path: src/main.rs..."]
```

- One file: `chore: update src/main.rs`, `feat: create foo.rs`,
  `docs: update README.md`, `chore: delete old.txt`,
  `chore: rename a.rs to b.rs`.
- Two to four files: the names are listed, grouped by action. For example
  `chore: update src/main.rs and src/lib.rs`, or
  `docs: update guide.md and create api.md`.
- Five or more files: counts are used with a hint to the first changed path,
  for example `chore: update 5 files, path: src/main.rs...`.
- Renames are described as `move foo.rs to lib`, `rename foo.rs to bar.rs`, or
  `move and rename foo.rs to lib/bar.rs`, depending on what changed.
- Paths keep their relative form. A path containing a space is wrapped in single
  quotes, so `a/foo bar.txt` appears as `'a/foo bar.txt'`.

### Message body

When `mm` generates the message, it also builds a body from the diff. Each part
is limited to 256 characters and ends in `...` when it is cut:

- README text: when the root `README.md` is modified along with other files, the
  text added to it comes first. Heading markers, code fences and HTML comments
  are removed, and lines are wrapped at 100 characters.
- Code comments: added comment lines follow.

An init project message such as `feat: init rust project` has no body.

### Types

The type is inferred from the path. The categories are checked from the most
specific to the most general, and the first match wins:

```mermaid
flowchart TD
    change["one changed path"] --> actionq{"renamed or deleted?"}
    actionq -- yes --> choreA["chore"]
    actionq -- no --> docsq{"docs-related?<br/>*.md, *.markdown, *.rst, docs/**,<br/>README, CHANGELOG, usage.md"}
    docsq -- yes --> docsA["docs"]
    docsq -- no --> ciq{"ci-related?<br/>.github/workflows/**, .circleci/**,<br/>vercel.json, Procfile, tox.ini, codecov.yml"}
    ciq -- yes --> ciA["ci"]
    ciq -- no --> pkgq{"dependency manifest?<br/>Cargo.toml, package-lock.json, yarn.lock,<br/>go.mod, requirements.txt, Gemfile"}
    pkgq -- yes --> pkgA["build(deps)"]
    pkgq -- no --> buildq{"build-related?<br/>Dockerfile, Makefile, package.json,<br/>gradlew, *.gradle, *.bat, *.gemspec"}
    buildq -- yes --> buildA["build"]
    buildq -- no --> confq{"configuration or LICENSE?<br/>.gitignore, .editorconfig, tsconfig.json,<br/>.env, .vscode/**, *.yml, *.json, *.toml"}
    confq -- yes --> choreB["chore"]
    confq -- no --> testq{"test-related?<br/>test/, tests/, spec/, unit/, __mocks__/,<br/>test_*, spec_*, *.test.*, *.spec.*"}
    testq -- yes --> testA["test"]
    testq -- no --> createq{"the file is new?"}
    createq -- yes --> featA["feat"]
    createq -- no --> unknownA["no type: chore once a type is filled in"]
```

| Order | Type | Matches |
| --- | --- | --- |
| 1 | `ci` | `.github/workflows/**`, `.circleci/**`, `vercel.json`, `Procfile`, `codecov.yml`, `tox.ini` |
| 2 | `build(deps)` | `Cargo.toml`/`Cargo.lock`, `package-lock.json`, `yarn.lock`, `go.mod`/`go.sum`, `requirements.txt`, `Gemfile`, `poetry.lock`, `composer.json` |
| 3 | `build` | `Dockerfile`, `Makefile`, `package.json`, `gradlew`, `*.gradle`, `*.bat`, `*.gemspec` |
| 4 | `chore` | `LICENSE`, `.gitignore`, `.editorconfig`, `tsconfig.json`, `.env`, `.vscode/**`, and the extensions `.yml`, `.yaml`, `.json`, `.toml`, `.ini`, `.cfg`, `.config.js` |
| 5 | `docs` | `docs/**`, `*.rst`, and names such as `README`, `CHANGELOG.md`, `CONTRIBUTING.md`, `usage.md` |
| 6 | `test` | `test/`, `tests/`, `spec/`, `unit/`, `__mocks__/` directories, `test_*`/`spec_*` names, and `*.test.*`/`*.spec.*` |

A few actions override the path lookup:

- Deleting or renaming a file is always `chore`.
- Creating a file that matches no other category is `feat`.
- When a group of files produces different types, the type is `chore` — except
  that `build(deps)` wins, so a lockfile change is not lost next to a
  `package.json` change.
- When the type cannot be determined, the fallback is `chore`.

This table is the default. Commitlint rules can restrict or reshape the type; see
[commitlint](/guides/commitlint/).

### Plain descriptions

Set `"conventionalCommits": false` in [mm.json](/guides/configuration/) to drop
the type prefix. Descriptions then read `update README.md` or
`update 5 files`, with no `chore` fallback and no `type:` prefix.

### Keeping an existing message

`-m` / `--message` merges an existing message with the generated description:

```sh
# with foo.txt modified:
mm -m 'fix: rebuild cache'    # fix: update foo.txt rebuild cache
mm -m 'JIRA-1 chore: tidy'    # JIRA-1 chore: update foo.txt tidy
```

An existing type prefix wins over the generated type, a custom prefix such as
`JIRA-1` is preserved, and an existing description is appended after the
generated one. In chat modes the value overrides the copied subject instead.

## Examples

```sh
mm -p                             # preview without committing
mm -a                             # include untracked files, then commit
mm -s                             # commit only what is already staged
mm -e                             # review the message in an editor
mm --no-verify                    # bypass Git hooks
mm --json                         # print the message as JSON, without committing
mm --chat --print                 # preview the message copied from the current chat
mm oc --print                     # preview the OpenCode message (`mm opencode` also works)
mm cc --print                     # preview the Claude Code message (`mm claude` also works)
mm --devin --print                # preview the Devin / Codeium message (`mm codeium` also works)
mm --freebuff --print             # preview the Freebuff / Codebuff message (`mm codebuff` also works)
mm hn --hn-input msg.txt --print  # preview a plain-text message from your own harness
mm hn --hn-input .graff/sessions/last.transcript.jsonl --print  # or a graff JSONL transcript
mm --verbose --print              # explain what mm is doing on stderr
```

## Output and exit status

- The generated message is written to stdout.
- Errors are written to stderr as `Error: ...` and exit with status `1`.
- Verbose diagnostics are written to stderr with an `[mm]` prefix.
- The exit status is `0` on success, including `--help`, `--version` and
  `--print`.

## Troubleshooting

| Message | Cause and fix |
| --- | --- |
| `Unable to generate message as no changes files can be seen.` | Nothing is staged and there are no tracked changes. Stage files with `git add`, or use `mm --add` to include untracked files. |
| `not a git repository` | Run `mm` inside a Git work tree. |
| `mm.json: conventionalCommits must be a boolean` | The setting must be `true` or `false`. An invalid config stops `mm` before it stages or commits anything. |
| A JavaScript or TypeScript config is ignored, or warns about `extends` | Install Node.js, and install `@commitlint/load` in the project that owns the config when you use presets. |
| `no OpenCode session selected` | `--chat` needs `OPENCODE_SESSION_ID` from a running OpenCode session, or `--chat-session <ID>`. |
| `could not run opencode session export` | Check that the `opencode` CLI is installed and on `PATH`, and that the session ID exists. |
| `has no assistant text or completed compaction summary to copy` | The session has no assistant reply yet; ask a question and rerun `mm --chat`. |
| `mm: command not found` | Add `$HOME/.cargo/bin` to `PATH`, then start a new zsh session or run `rehash`. |

A chat mode failure is not fatal: `mm` reports it only in verbose mode and falls
back to the path-based message.
