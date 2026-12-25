---
title: Architecture
description: Modules, pipelines and the development workflow of the mm crate.
---

`mm` is a single crate with a binary and a library, both named `mm`. The modules
mirror the files of the original TypeScript implementation.

## Modules

| Module | Responsibility |
| --- | --- |
| `main.rs` | Entry point: runs `cli::run` and maps its result to an exit code, printing errors as `Error: ...` |
| `cli.rs` | Argument parsing, help text, and the run/commit orchestration |
| `git.rs` | Runs Git and parses `diff-index --name-status -z` output |
| `paths.rs` | Splits paths, formats friendly names, quotes paths with spaces, and describes moves and renames |
| `conventional.rs` | Picks the Conventional Commit type for a path |
| `message.rs` | Describes one change, a few named changes, or a set of counted changes |
| `generate.rs` | Assembles the final message and shapes chat subjects |
| `config.rs` | Reads the optional `mm.json` project settings |
| `commitlint.rs` | Finds and loads the project's commitlint configuration |
| `policy.rs` | Translates commitlint rules into generation constraints |
| `chat.rs` | Reads OpenCode, Antigravity, Claude Code, Codex, Devin / Codeium, Freebuff / Codebuff, and custom harness transcripts |
| `completions.rs` | Prints bash, zsh and fish completion scripts |

Constants in `lib.rs`: `AGGREGATE_MIN` (5) is the point where descriptions switch
from file names to counts, `ROOT` (`repo root`) labels files at the top level, and
`NO_LINES_MSG` is the error shown when Git reports no changes.

## Module flow

`main.rs` delegates to `cli.rs`, which owns the run. The message builders read
from Git and policy, and every description flows through the path helpers:

```mermaid
flowchart LR
    main["main.rs<br/>map the result to an exit code"] --> cli["cli.rs<br/>parse arguments, orchestrate"]
    cli --> completions["completions.rs<br/>bash, zsh and fish scripts"]
    cli --> config["config.rs<br/>read mm.json"]
    cli --> git["git.rs<br/>discover, changes, commit"]
    cli --> commitlint["commitlint.rs<br/>find and load the config"]
    cli --> chat["chat.rs<br/>read a transcript"]
    cli --> generate["generate.rs<br/>assemble the header"]
    commitlint --> policy["policy.rs<br/>rules as constraints"]
    generate --> policy
    generate --> conventional["conventional.rs<br/>type from a path"]
    generate --> message["message.rs<br/>describe the changes"]
    conventional --> paths["paths.rs<br/>split, quote, describe moves"]
    message --> paths
    git --> generate
    generate --> git
```

`git.rs` both feeds `generate.rs` with `FileChange` values and performs the final
commit, so the edge runs in both directions.

## Pipelines

The whole run lives in `cli::execute`. Both the path-based and the chat pipeline
share the change selection at the top and the commit at the bottom:

```mermaid
flowchart TD
    argv(["mm [options]"]) --> parse["parse_args<br/>hand written: bare long names are accepted;<br/>unknown options are errors"]
    parse -- "-h / --help, -v / --version" --> info["print help or version"]
    parse --> discover["Git::discover<br/>git rev-parse --show-toplevel"]
    discover -- "fails" --> err1["Error: not a git repository"]
    discover --> config["config::load<br/>nearest mm.json; defaults on failure in chat mode"]
    config --> addq{"--add and not --print?"}
    addq -- yes --> stage["git add -A"]
    addq -- no --> changes
    stage --> changes["Git::changes"]
    changes --> stagedq{"index has changes?"}
    stagedq -- yes --> index["staged = true, files from the index"]
    stagedq -- no --> stagedflag{"--staged?"}
    stagedflag -- yes --> nothing["no files"]
    stagedflag -- no --> autoq{"autoAdd, no --add,<br/>no --print?"}
    autoq -- yes --> restage["git add -A, then Git::changes again"]
    autoq -- no --> worktree["staged = false, files from the worktree"]
    restage --> worktree
    index --> emptyq{"files empty?"}
    worktree --> emptyq
    nothing --> emptyq
    emptyq -- yes --> err2["Error: Unable to generate message<br/>as no changes files can be seen."]
    emptyq -- no --> chatq{"--chat?"}
    chatq -- no --> policy["commitlint::load into a Policy"]
    policy --> generate["generate_msg_with_policy"]
    chatq -- yes --> copied["chat::load"]
    copied -- "copied" --> header["format_chat_header when<br/>Conventional Commits are enabled"]
    copied -- "failed or empty" --> policy
    header --> printq{"--print?"}
    generate --> printq
    printq -- yes --> stdout["write the message to stdout"]
    printq -- no --> commit["Git::commit<br/>pathspec . when nothing is staged"]
```

Chat mode falls back to the full path-based pipeline when copying from a chat
fails. Both pipelines refuse to run when there are no changed files.

## How the message is assembled

`generate.rs` builds the prefix, the description and the applied policy in a
fixed order, and only falls back to a counted description when a header would not
fit:

```mermaid
flowchart TD
    files["FileChange list"] --> countq{"how many changes?"}
    countq -- "1" --> one["msg_one -> one_change"]
    countq -- "2 to 4" --> named["msg_named -> named_files_desc<br/>falls back to counts when the actions differ"]
    countq -- "5 or more" --> counted["msg_count -> count_files_desc"]
    one --> formatq{"message format"}
    named --> formatq
    counted --> formatq
    formatq -- "Conventional" --> fallback["an empty type becomes chore"]
    formatq -- "Plain" --> plain["the generated type is dropped"]
    fallback --> policy["Policy::apply_to_type<br/>type-enum, type-case, scope-enum,<br/>scope-empty, scope-case"]
    plain --> policy
    policy --> merge["merge_message with -m, when one was given"]
    merge --> fitsq{"policy.fits, or only 1 file?"}
    fitsq -- yes --> fit["Policy::fit<br/>strip a forbidden trailing full stop, then truncate"]
    fitsq -- no --> recount["msg_count, format, policy and merge again"]
    recount --> fit
    fit --> done["header to commit"]
```

Type and scope rules run before the existing message is merged, and the length
limits run last, so a `--message` prefix can never push the header past the
commitlint maximum.

## Git commands used

| Command | Purpose |
| --- | --- |
| `git rev-parse --show-toplevel` | Locate the repository root and detect a non-repository |
| `git rev-parse --verify --quiet HEAD` | Find the base revision |
| `git hash-object -t tree --stdin` | Substitute the empty tree when the repository has no commits yet |
| `git -c core.quotePath=false diff-index --name-status --find-renames --find-copies --no-color -z [--cached] <base>` | List changes without escaping paths |
| `git add -A` | Stage everything for `--add` and `autoAdd` |
| `git commit -m <MSG> [--edit] [--no-verify] [.]` | Create the commit in the terminal, so hooks, signing and editor prompts behave as usual |

Because `-z` output is NUL separated, file names with spaces, quotes or non-ASCII
characters need no escaping. Status letters are `M`, `A`, `D`, `R` and `C`;
renames and copies carry a second path.

## Design constraints

- **No AI and no network calls.** Messages are deterministic functions of the
  changed paths, the project settings and any commitlint policy.
- **Two runtime dependencies only:** `serde_json` and `serde_norway`, used to read
  configuration files. New dependencies are treated as a design decision.
- **Messages on stdout, diagnostics on stderr.** Errors use the `Error: ` prefix
  and verbose notes use `[mm] `, so the generated message can be piped safely.
- **`Policy` covers header-shaping rules only** — type, scope, length and trailing
  punctuation — because `mm` writes a one-line header.

## Development

Run the full gate from the repository root:

```sh
./test.sh
```

It runs, in order:

```sh
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

Unit tests live in `#[cfg(test)]` modules beside the code. End-to-end tests in
`tests/cli.rs` run the real binary against temporary Git repositories and assert
the exact `--print` output.

Useful narrower commands:

```sh
cargo test --test cli commits_staged_changes   # one integration test
cargo test --lib config                        # one unit test
cargo build --release                          # binary at target/release/mm
```

### Environment gotchas

- Integration tests need `git` on `PATH` and a writable temporary directory.
- If the repository is moved, an existing `target/` can keep a compiled path to
  the old location, and the whole `tests/cli.rs` suite fails with
  `run mm: Os { code: 2, ... }`. Fix it with `cargo clean` (or
  `touch tests/cli.rs`) before rerunning.
- Node.js is optional. JavaScript and TypeScript commitlint configs need it, and
  tests for those paths silently return when Node is missing — a green suite does
  not prove they ran.
- `opencode session export` truncates stdout at 256 KiB when it is a pipe, so
  `chat::export_session` redirects the child process to a temporary file. Do not
  replace it with `Command::output()`.
- Chat integration tests use a fake Unix `opencode` script on `PATH` and are
  `#[cfg(unix)]`, so they do not need a live session.
