---
title: mm
description: Generate a Conventional Commit message from Git changes and commit it in one step.
template: splash
hero:
  tagline: A deterministic, path-based Conventional Commit message generator written in Rust.
  actions:
    - text: Installation
      link: /guides/installation/
      icon: right-arrow
    - text: CLI reference
      link: /reference/cli/
      icon: external
      variant: minimal
---

`mm` is a Linux, macOS and Windows command-line tool that looks at the changes
Git reports, writes a Conventional Commit message from their paths, and commits
them — all in one step:

```sh
mm
```

There is no AI and no network call. A path such as `docs/usage.md` always
produces the same message, so the output is predictable and reviewable. If the
project has a [commitlint](/guides/commitlint/) configuration, its type, scope
and length rules shape the generated message too.

Inside OpenCode, Antigravity, Claude Code, Codex, Devin / Codeium, or
Freebuff / Codebuff, `mm --chat` can instead copy
the session title and last assistant message — see
[Chat modes](/guides/chat-modes/).

## Problems this solves

Handing the commit step to an AI agent is expensive and usually unnecessary:

- **Committing is a waste of tokens.** Asking an assistant to stage files and
  write a message spends model tokens on work that needs no reasoning.
- **The commit message already exists.** An agent session is its own log, so the
  subject and the last answer are already the record of what changed — copying
  them costs nothing, which is what [Chat modes](/guides/chat-modes/) do.
- **Trivial changes do not deserve a model.** Creating, updating or deleting one
  file is mechanical; `mm` derives the message from the path itself, offline and
  in the time it takes Git to list the files.

`mm` keeps the assistant out of the commit step. It is a single binary that runs
from a terminal, a Git hook or a key binding, with any editor and any agent.

## How it works

```mermaid
flowchart TD
    run(["mm [options]"]) --> chatq{"--chat?"}
    chatq -- yes --> copied["copy the subject and last assistant message<br/>from the current AI session"]
    chatq -- no --> changed["read the changes Git reports"]
    changed --> stagedq{"is anything staged?"}
    stagedq -- yes --> paths["infer the type from the path of each change"]
    stagedq -- no --> worktree["use tracked worktree changes,<br/>committed with . as a pathspec"]
    worktree --> paths
    paths --> desc["describe the changes:<br/>file names for 1 to 4, counts for 5 or more"]
    desc --> header["docs: update README.md"]
    copied --> header
    header --> printq{"--print?"}
    printq -- yes --> stdout["print the message only"]
    printq -- no --> commit["git commit"]
```

- Staged changes are used when anything is staged. Otherwise all changes,
  including untracked files, are staged and committed (default
  `autoAdd: true`). Set `"autoAdd": false` in `mm.json` to commit only tracked
  worktree changes.
- The Conventional Commit type is inferred from the changed paths: `docs` for
  documentation, `test` for tests, `ci` for CI files, `build(deps)` for
  dependency manifests, `chore` for configuration, and `feat` for a new file that
  matches nothing else.
- The description names the files for up to four changes and switches to counts
  for larger sets, for example `chore: update 5 files`.
- `--print` shows the message without touching the repository.

## Examples

### Example 1: Basic usage, generate simple commit message for simple file changes

```diff
--- a/README.md
+++ b/README.md
```

```bash
mm
```

git commit message output: "docs: update README.md".

### Example 2: Copy AI chat session

```bash
mm --agy
```

git commit message output:

```md
docs: support ...

Support for ...

### Summary of Changes

...
```

## Next steps

- **[Install it](/guides/installation/):** Build the binary from source with Cargo and put it on your `PATH`.
- **[Day-to-day usage](/guides/usage/):** Preview, stage, edit and commit with `mm` and its options.
- **[Project settings](/guides/configuration/):** Turn Conventional Commits off or enable automatic staging with `mm.json`.
- **[Copy a chat message](/guides/chat-modes/):** Reuse the subject and last answer from an AI coding session.
- **[Follow commitlint](/guides/commitlint/):** Let the project's commitlint rules restrict types, scopes and length.
- **[Read the code](/reference/architecture/):** Modules, pipelines and the development workflow.
