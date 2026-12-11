---
title: Chat modes
description: Copy the subject and last assistant message from OpenCode, Antigravity, Claude Code or Codex.
---

Instead of deriving a message from file paths, `mm` can copy the current chat's
subject and the assistant's last message from a local AI coding session. This is
useful when the work in the commit is better described by what you asked for
than by which files changed.

```sh
mm --chat --print   # preview, auto-detecting the assistant
mm --codex          # commit using the latest Codex log
```

## Flags and environment variables

| Assistant | Flag | Session selector | Environment variables | Transcript location |
| --- | --- | --- | --- | --- |
| OpenCode | `--chat` | `--chat-session <ID>` | `OPENCODE_SESSION_ID` | `opencode session export <id>` |
| Antigravity | `--agy`, `--antigravity` | `--agy-session <ID>` | `ANTIGRAVITY_CONVERSATION_ID`, `GEMINI_CONVERSATION_ID`, `ANTIGRAVITY_BRAIN_DIR` | `~/.gemini/antigravity-ide/brain/<id>/.system_generated/logs/transcript.jsonl` |
| Claude Code | `--claude` | `--claude-session <ID>` | `CLAUDE_SESSION_ID`, `CLAUDE_CONFIG_DIR` | `~/.claude/projects/<encoded-project-path>/<session-id>.jsonl` |
| Codex | `--codex` | `--codex-session <ID>` | `CODEX_SESSION_ID`, `CODEX_HOME` | `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl.zst` |

- `--chat` auto-detects the session: an explicit session flag wins, then the
  environment variable, then the latest log. Antigravity, Claude Code and Codex
  auto-detection prefers transcripts whose recorded working directory matches the
  repository.
- The `--...-session` flags accept a session ID or a path to a transcript file,
  and imply their mode.
- If you use a session selector together with a `--chat` mode elsewhere, the
  explicit flag decides which assistant is read. When several assistant flags
  are given, Codex is checked first, then Claude Code, then Antigravity.
- `--message` replaces the copied subject; the copied body is kept.

Which transcript is read follows the same order every time:

```mermaid
flowchart TD
    chat(["mm --chat"]) --> forced{"an assistant flag?"}
    forced -- "--codex" --> codex["Codex"]
    forced -- "--claude" --> claude["Claude Code"]
    forced -- "--agy, --antigravity" --> antigravity["Antigravity"]
    forced -- no --> sessionq{"--chat-session given?"}
    sessionq -- yes --> resolve["resolve against Claude Code, then Antigravity,<br/>then Codex, else opencode session export"]
    sessionq -- no --> ocenv{"OPENCODE_SESSION_ID set?"}
    ocenv -- yes --> opencode["opencode session export"]
    ocenv -- no --> otherenv{"CLAUDE_SESSION_ID, ANTIGRAVITY_CONVERSATION_ID<br/>or CODEX_SESSION_ID resolvable?"}
    otherenv -- yes --> picked["that assistant's log"]
    otherenv -- no --> latestq{"an Antigravity, Claude Code or Codex log<br/>for this repository?"}
    latestq -- yes --> newest["the most recently modified one"]
    latestq -- no --> fail["Error: no session found"]
    codex --> read["read the transcript"]
    claude --> read
    antigravity --> read
    opencode --> read
    resolve --> read
    picked --> read
    newest --> read
```

## What gets copied

| Assistant | Subject | Body |
| --- | --- | --- |
| OpenCode | Session title, else the first line of the latest user prompt (max 72 characters) | Last assistant text message, or a completed compaction summary |
| Antigravity | First line of the latest user request from `<USER_REQUEST>`, with `@` file mentions stripped (max 72 characters), else the first line of the assistant message | Text of the last assistant `PLANNER_RESPONSE` |
| Claude Code | First line of the latest user prompt, skipping tool results (max 72 characters), else the first line of the assistant message | Text of the last assistant message |
| Codex | Thread name from `session_index.jsonl`, else the first line of the latest user prompt (max 72 characters), else the first line of the assistant message | Text of the last assistant message or task completion |

Tool calls, reasoning, thinking and metadata are never copied. OpenCode's text
parts are joined with newlines, matching its own `/copy` command. Codex `.zst`
transcripts are decompressed with `zstd` or `zstdcat`.

## Privacy and path sanitisation

Local details are rewritten before the message is used:

- Absolute file URIs such as `file:///Users/you/...` or `file:///home/you/...`
  become `~/...`, so local user names are not committed.
- References to the current repository directory, such as
  `~/w/auto-commit/rust/`, become `./`.

## Commitlint shaping of the subject

When Conventional Commits are enabled and the project has a commitlint
configuration, the copied subject is shaped to satisfy it:

- A missing `type:` prefix is inferred — `feat` when the subject says "add",
  "create" or "implement", otherwise from the changed files.
- An initial capital is lowercased, so `Add chat import` becomes
  `add chat import`. Acronyms such as `CLI` are preserved.
- Forbidden trailing full stops and colons are removed.
- Length limits are enforced, truncating with `...` when necessary.

The body is copied intact. With no commitlint configuration there is no policy to
apply, so the subject is used verbatim.

## Falling back

```mermaid
flowchart TD
    load["chat::load"] -- "copied" --> subject["subject: the session title, else the first line<br/>of the latest user prompt, else the assistant message"]
    load -- "error" --> fallback["path-based message"]
    subject --> convq{"Conventional Commits enabled?"}
    convq -- yes --> shape["format_chat_header<br/>infer a missing type, lower-case the initial,<br/>strip trailing punctuation, enforce lengths"]
    convq -- no --> verbatim["the subject is used as written"]
    shape --> assemble["header, a blank line, then the body"]
    verbatim --> assemble
    assemble --> sanitize["sanitize_current_path<br/>file:///Users/you -> ~/,<br/>the repository directory -> ./"]
    sanitize --> emptyq{"message empty?"}
    emptyq -- yes --> fallback
    emptyq -- no --> commit["git commit"]
    fallback --> commit
```

Chat mode only triggers the path-based pipeline when it must. `mm` falls back to
the deterministic, path-based message when:

- the session, transcript or export cannot be found or read;
- the `opencode` CLI fails;
- the session has no copyable text.

The fallback is reported on stderr only with `--verbose`. In every case the usual
change selection, `--add`, `--staged`, `--edit`, `--no-verify` and `--print`
behaviour still applies, and `mm` still needs at least one changed file to
commit.

:::note
`opencode session export` truncates its output at 256 KiB when stdout is a pipe.
`mm` redirects the child process to a temporary file instead, so long sessions
are copied in full.
:::
