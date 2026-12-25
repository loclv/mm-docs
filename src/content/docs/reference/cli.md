---
title: CLI reference
description: Every option, alias and flag accepted by mm.
---

```text
mm [options]
```

Arguments are parsed by hand rather than with a parser crate, so only the forms
below are accepted: unknown options and other positional arguments are errors.
Long option names may be written without the leading `--`, so `mm codex --print`
equals `mm --codex --print`. Assistant names (`opencode`, `oc`, `agy`,
`antigravity`, `claude`, `claudecode`, `cc`, `codex`, `devin`, `codeium`,
`freebuff`, `codebuff`, `hn`) select that assistant the same way
as their flags. Options that take a value accept it either as the next argument or
after `=`.

## How arguments are parsed

```mermaid
flowchart TD
    argv(["mm [arguments]"]) --> next["take the next argument"]
    next --> bareq{"a bare word?<br/>codex, print, message=..."}
    bareq -- yes --> bare["rewrite it as --name"]
    bareq -- no --> match
    bare --> match{"which option?"}
    match -- "-h, --help" --> help["print help, exit 0"]
    match -- "-v, -V, --version" --> version["print mm VERSION, exit 0"]
    match -- "--completions SHELL" --> completions["print a bash, zsh or fish script, exit 0"]
    match -- "a flag" --> set["set the matching Options field"]
    match -- "a value option" --> valueq{"a value follows,<br/>or is given after =?"}
    valueq -- no --> missing["Error: `--x` requires a value"]
    valueq -- yes --> store["store the value"]
    match -- "an assistant flag or name" --> agent["enable chat and select the assistant;<br/>the last assistant given wins"]
    match -- "-os, -as, -cs" --> picker["select the assistant,<br/>then prompt for a recent session"]
    match -- "an unknown -x" --> unknown["Error: unknown option"]
    match -- "any other word" --> positional["Error: unexpected argument"]
    set --> moreq{"more arguments?"}
    store --> moreq
    agent --> moreq
    picker --> moreq
    moreq -- yes --> next
    moreq -- no --> run["execute with the collected options"]
```

A value option can appear in two forms, so `--message fix: tidy` and
`--message=fix: tidy` are equivalent. Because the parser is hand-written, an
unknown option prints the help text after the error.

## Options

| Option | Meaning |
| --- | --- |
| `--completions <SHELL>` | Print a completion script for bash, zsh, or fish, then exit |
| `-a`, `--add`, `--all` | Stage all changes, including untracked files, then commit |
| `-e`, `--edit` | Open the generated message in Git's editor before committing |
| `-n`, `--no-edit` | Accepted for compatibility; editing is already off by default |
| `-p`, `--print`, `-d`, `--dry-run`, `--no-commit` | Print the message and exit without committing |
| `--json` | Print the message as JSON (`type`, `scope`, `subject`, `body`, `files`); implies `--print` |
| `-m`, `--message <MSG>` | Merge the generated description with an existing message, or override a chat subject |
| `-s`, `--staged`, `--staged-only` | Only use staged changes; never fall back to unstaged changes |
| `-c`, `--config <FILE>` | Use this commitlint configuration instead of searching |
| `--chat`, `--from-chat` | Copy the chat subject and last assistant message (OpenCode, Antigravity, Claude Code, Codex, Devin, Freebuff or a custom harness) |
| `--chat-session <ID>` | Use a specific session ID or transcript path; implies `--chat` |
| `-os` | Choose from the five most recent OpenCode sessions; implies `--opencode` |
| `-o`, `--opencode`, `--oc` | Copy from the current OpenCode session; implies `--chat` |
| `--agy`, `--antigravity` | Copy from the latest Antigravity log; implies `--chat` |
| `-as` | Choose from the five most recent Antigravity sessions; implies `--agy` |
| `--agy-session <ID>` | Use a specific Antigravity conversation or transcript; implies `--agy` |
| `--claude`, `--claudecode`, `--cc` | Copy from the latest Claude Code log; implies `--chat` |
| `--claude-session <ID>` | Use a specific Claude Code session or transcript; implies `--claude` |
| `--codex` | Copy from the latest Codex log; implies `--chat` |
| `-cs` | Choose from the five most recent Codex sessions; implies `--codex` |
| `--codex-session <ID>` | Use a specific Codex session or transcript; implies `--codex` |
| `--devin`, `--codeium` | Copy from the latest Devin / Codeium log; implies `--chat` |
| `--devin-session <ID>`, `--codeium-session <ID>` | Use a specific Devin / Codeium session or transcript; implies `--devin` |
| `--freebuff`, `--codebuff` | Copy from the latest Freebuff / Codebuff log; implies `--chat` |
| `--freebuff-session <ID>`, `--codebuff-session <ID>` | Use a specific Freebuff / Codebuff session or transcript; implies `--freebuff` |
| `--hn` | Copy a message from a custom harness file; implies `--chat` |
| `--hn-input <FILE>` | Read a plain-text, JSON, or JSONL message file; implies `--hn` |
| `--no-verify` | Bypass Git commit hooks |
| `--verbose` | Show what the tool is doing on stderr |
| `-h`, `--help` | Show help and exit |
| `-v`, `-V`, `--version` | Show the version and exit |

Options taking a value: `--completions`, `--message`, `--config`,
`--chat-session`, `--agy-session`, `--claude-session`, `--codex-session`,
`--devin-session`, `--codeium-session`, `--freebuff-session`,
`--codebuff-session` and `--hn-input`. Omitting the value is an error:

```text
Error: `--config` requires a value
```

## Behaviour notes

- With no arguments, `mm` commits with a generated message. Staged changes are
  used when present; otherwise tracked working-tree changes are committed with `.`
  as a pathspec.
- `--print` is the only mode that never modifies the repository, and it skips
  `--add`.
- `-m` keeps an existing type prefix and appends the generated description; see
  [Keeping an existing message](/guides/usage/#keeping-an-existing-message).
- `--config` configures commitlint only. Project settings such as
  `conventionalCommits` and `autoAdd` live in
  [mm.json](/guides/configuration/).
- `--json` writes one JSON object with `type`, `scope`, `subject`, `body` and
  `files` to stdout, and never commits.
- Claude Code and Codex auto-detection copy only a session whose project path
  matches the current repository, and Freebuff copies only a chat for the
  current repository. Antigravity and Devin prefer a matching session, then
  fall back to the latest one.
- `--version` prints `mm <version>`.

## Streams and exit status

| Stream | Content |
| --- | --- |
| stdout | The generated message, the help text, or the version |
| stderr | Errors as `Error: ...`, warnings, and `--verbose` diagnostics prefixed with `[mm]` |

The exit status is `0` on success — including `--help`, `--version` and
`--print` — and `1` on failure.

## Errors

| Error | Cause |
| --- | --- |
| ``unknown option `--nope` `` | The option is not recognised; the help text follows the error |
| ``unexpected argument `commit` `` | Positional arguments are not accepted |
| `` `--message` requires a value `` | A value-taking option was given no value |
| `not a git repository` | `mm` was run outside a Git work tree |
| `commitlint config not found: <path>` | `--config` points at a file that does not exist |
| `Unable to generate message as no changes files can be seen.` | Git reported no changes to commit |
