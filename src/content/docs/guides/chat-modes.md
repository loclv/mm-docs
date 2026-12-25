---
title: Chat modes
description: Copy the subject and last assistant message from OpenCode, Antigravity, Claude Code, Codex, Devin / Codeium, or Freebuff / Codebuff.
---

Instead of deriving a message from file paths, `mm` can copy the current chat's
subject and the assistant's last message from a local AI coding session. This is
useful when the work in the commit is better described by what you asked for
than by which files changed.

```sh
mm --chat --print   # preview, auto-detecting the assistant
mm --codex          # commit using the latest Codex log
mm --devin --print  # preview the message copied from Devin / Codeium
mm --freebuff --print # preview the message copied from Freebuff / Codebuff
```

## Flags and environment variables

| Assistant | Flag | Session selector | Environment variables | Transcript location |
| --- | --- | --- | --- | --- |
| OpenCode | `-o`, `--opencode`, `--oc` | `--chat-session <ID>` | `OPENCODE_SESSION_ID` | `opencode session export <id>` |
| Antigravity | `--agy`, `--antigravity` | `--agy-session <ID>` | `ANTIGRAVITY_CONVERSATION_ID`, `GEMINI_CONVERSATION_ID`, `ANTIGRAVITY_BRAIN_DIR` | `~/.gemini/antigravity-ide/brain/<id>/.system_generated/logs/transcript.jsonl` |
| Claude Code | `--claude`, `--claudecode`, `--cc` | `--claude-session <ID>` | `CLAUDE_SESSION_ID`, `CLAUDE_CONFIG_DIR` | `~/.claude/projects/<encoded-project-path>/<session-id>.jsonl` |
| Codex | `--codex` | `--codex-session <ID>` | `CODEX_SESSION_ID`, `CODEX_HOME` | `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl.zst` |
| Devin / Codeium | `--devin`, `--codeium` | `--devin-session <ID>`, `--codeium-session <ID>` | `DEVIN_SESSION_ID`, `DEVIN_HOME`, `DEVIN_SESSIONS_DB`, `DEVIN_DB_PATH` | `~/.local/share/devin/cli/sessions.db`, plus transcripts under `~/.local/share/devin/cli/transcripts` |
| Freebuff / Codebuff | `--freebuff`, `--codebuff` | `--freebuff-session <ID>`, `--codebuff-session <ID>` | `FREEBUFF_SESSION_ID`, `CODEBUFF_SESSION_ID`, `FREEBUFF_CONFIG_DIR`, `CODEBUFF_CONFIG_DIR`, `FREEBUFF_HOME`, `CODEBUFF_HOME` | `~/.config/manicode/projects/<project>/chats/<chat-id>/chat-messages.json` |
| Custom harness | `--hn` | `--hn-input <FILE>` | none | the file you pass |

- Bare assistant names work too: `mm opencode`, `mm oc`, `mm agy`, `mm claude`,
  `mm claudecode`, `mm cc`, `mm codex`, `mm devin`, `mm codeium`, `mm freebuff`
  and `mm codebuff` are the same as their flags.
- `-os`, `-as` and `-cs` show the five most recent OpenCode, Antigravity or
  Codex sessions and ask you to pick one. Add `--print` to preview the message.
- Devin / Codeium sessions come from the Devin CLI SQLite database, read with
  the `sqlite3` command, or from ATIF JSON, JSONL, or exported Markdown
  trajectories. When `DEVIN_HOME` points at a folder, `mm` looks there first.
  It also checks `~/.config/devin`, `~/.devin/transcripts`, `~/.devin/sessions`
  and `~/.codeium/windsurf/cascade`.
- Freebuff / Codebuff sessions are `chat-messages.json` files. When you run
  `mm --freebuff` inside a repository, `mm` prefers a chat whose project folder
  is the repository folder, and also checks repository-local
  `.freebuff/chats/` and `.codebuff/chats/` folders.
- `mm hn` copies from a custom harness and needs `--hn-input <FILE>`. Plain text:
  the first line is the subject; the rest is the body. A JSON or JSONL chat file
  works too: the last assistant message is copied, with its first line as the
  subject (for example a graff `.session.json` or `.transcript.jsonl` file).
  Without the option, `mm hn` stops
  with an error and does not fall back.
- `--chat` auto-detects the session: an explicit session flag wins, then the
  environment variable, then the latest log. Claude Code and Codex copy only a
  transcript whose project path matches the repository, and Freebuff copies only
  a chat for the repository, so a chat from another project is never copied.
  Antigravity and Devin prefer a transcript whose recorded working directory or
  project matches, then fall back to the latest one.
- The `--...-session` flags accept a session ID or a path to a transcript file,
  and imply their mode.
- If you use a session selector together with a `--chat` mode elsewhere, the
  explicit flag decides which assistant is read. When several assistant flags
  are given, the last one wins.
- `--message` replaces the copied subject; the copied body is kept.

Which transcript is read follows the same order every time:

```mermaid
flowchart TD
    chat(["mm --chat"]) --> forced{"an assistant flag?"}
    forced -- "--codex" --> codex["Codex"]
    forced -- "--claude, --claudecode, --cc" --> claude["Claude Code"]
    forced -- "--opencode, --oc" --> opencode["opencode session export"]
    forced -- "--agy, --antigravity" --> antigravity["Antigravity"]
    forced -- "--devin, --codeium" --> devin["Devin / Codeium"]
    forced -- "--freebuff, --codebuff" --> freebuff["Freebuff / Codebuff"]
    forced -- no --> sessionq{"--chat-session given?"}
    sessionq -- yes --> resolve["resolve against Freebuff, then Devin, then<br/>Claude Code, Antigravity and Codex, else opencode session export"]
    sessionq -- no --> ocenv{"OPENCODE_SESSION_ID set?"}
    ocenv -- yes --> opencode["opencode session export"]
    ocenv -- no --> otherenv{"FREEBUFF_SESSION_ID, CODEBUFF_SESSION_ID,<br/>DEVIN_SESSION_ID, CLAUDE_SESSION_ID,<br/>ANTIGRAVITY_CONVERSATION_ID or CODEX_SESSION_ID resolvable?"}
    otherenv -- yes --> picked["that assistant's log"]
    otherenv -- no --> latestq{"a matching log for this repository<br/>from Antigravity, Claude Code, Codex,<br/>Devin or Freebuff?"}
    latestq -- yes --> newest["the most recently modified one"]
    latestq -- no --> fail["Error: no session found"]
    codex --> read["read the transcript"]
    claude --> read
    antigravity --> read
    devin --> read
    freebuff --> read
    opencode --> read
    resolve --> read
    picked --> read
    newest --> read
```

## What gets copied

| Assistant | Subject | Body |
| --- | --- | --- |
| OpenCode | Session title, else the first line of the latest user prompt (max 72 characters) | Last assistant text message, or a completed compaction summary |
| Antigravity | First line of the latest user request from `<USER_REQUEST>`, with `@` file mentions stripped (max 72 characters), else the first line of the assistant message | Text from the whole last assistant turn: every non-empty `PLANNER_RESPONSE`, joined by blank lines |
| Claude Code | First line of the latest user prompt, skipping tool results (max 72 characters), else the first line of the assistant message | Text from the last assistant turn: every text block, joined by newlines |
| Codex | Thread name from `session_index.jsonl`, else the first line of the latest user prompt (max 72 characters), else the first line of the assistant message | Text of the last assistant message or task completion |
| Devin / Codeium | Session title, else the first line of the latest user prompt, else the first line of the assistant message | Text of the last assistant message, without thinking blocks or tool calls |
| Freebuff / Codebuff | `title` in the chat file, else the first line of the first user prompt, else the first line of the assistant message | Text of the last assistant message, without reasoning blocks or `<think>` tags |

Tool calls, reasoning, thinking and metadata are never copied. OpenCode's text
parts are joined with newlines, matching its own `/copy` command. Codex `.zst`
transcripts are decompressed with `zstd` or `zstdcat`.

## Cleaning the body

The copied assistant text is cleaned in a fixed order before it becomes the
commit body:

```mermaid
flowchart TD
    raw["the copied assistant text"] --> ansi["strip ANSI escapes<br/>and carriage-return artifacts"]
    ansi --> tools["strip tool-call and thought residue<br/>and CLI output blocks"]
    tools --> filler["strip greetings, lead-ins<br/>and sign-offs"]
    filler --> urls["file:///Users/you/... becomes ~/..."]
    urls --> repo["the current repository directory becomes ./"]
    repo --> body["the commit body"]
```

A body that is left empty after cleaning counts as no copyable text, so the
path-based message is used instead.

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
