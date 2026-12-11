---
title: Configuration
description: Project settings read from mm.json.
---

`mm` reads an optional `mm.json` file from the current directory or a parent
directory. The search walks upwards and stops at `$HOME` (or `USERPROFILE`),
just like the commitlint search, so a setting at the repository root applies to
every command run below it.

A missing `mm.json` is not an error; the defaults below apply.

```mermaid
flowchart TD
    run(["mm"]) --> look{"mm.json in this directory?"}
    look -- yes --> read["read the file and parse the JSON"]
    look -- no --> homeq{"is this directory $HOME<br/>or USERPROFILE?"}
    homeq -- no --> parent["move to the parent directory"]
    parent --> look
    homeq -- yes --> defaults["defaults<br/>conventionalCommits = true, autoAdd = false"]
    read -- "unreadable or invalid JSON" --> err["Error: could not read the file,<br/>or invalid JSON in it"]
    read --> boolq{"conventionalCommits or conventional<br/>a JSON boolean?"}
    boolq -- no --> err2["Error: path: conventionalCommits must be a boolean"]
    boolq -- yes --> boolq2{"autoAdd or an alias<br/>a JSON boolean?"}
    boolq2 -- no --> err3["Error: path: autoAdd must be a boolean"]
    boolq2 -- yes --> settings["the settings apply"]
    defaults --> settings
```

| Key | Aliases | Default | Effect |
| --- | --- | --- | --- |
| `conventionalCommits` | `conventional` | `true` | Whether generated messages carry a Conventional Commit type prefix |
| `autoAdd` | `auto_add`, `autoCommit`, `auto_commit`, `autoStage`, `auto_stage`, `add` | `false` | Stage all changes (including untracked files) when nothing is staged |

## Conventional Commits

Messages follow the [Conventional Commits specification](https://www.conventionalcommits.org/en/v1.0.0/#specification)
by default, so a `chore` type is added when no type can be inferred. Turn it off
to generate plain descriptions instead:

```json
{
  "conventionalCommits": false
}
```

Messages then read `update README.md` rather than `docs: update README.md`. There
is no generated type prefix at all — not even a fallback. An explicit `--message`
prefix is still preserved, and [commitlint](/guides/commitlint/) rules still
apply.

## Automatic staging

When nothing is staged, `autoAdd` stages everything, including untracked files,
and commits it:

```json
{
  "autoAdd": true
}
```

The setting means "just run `mm`". It is skipped when `--add` was passed (the
same work already happens), when `--staged` was passed (the empty index is an
error), and in `--print` mode, which never changes the repository.

If files are already staged, `mm` commits only the staged changes and leaves
unstaged and untracked files untouched.

## Validation

Both settings must be JSON booleans. Anything else is an error and `mm` exits
before staging or committing:

```text
Error: /path/to/mm.json: `conventionalCommits` must be a boolean
```

An unreadable file or invalid JSON is reported the same way. In chat modes the
configuration is optional, so an unreadable `mm.json` falls back to the defaults
instead of failing the command.

:::note
`--config <FILE>` is unrelated to `mm.json`: it overrides the **commitlint**
configuration file.
:::

## Where the settings are logged

With `--verbose`, `mm` reports the configuration it used:

```text
[mm] config: /Users/you/repo/mm.json (conventional commits: disabled)
[mm] config: none (conventional commits: enabled)
```
