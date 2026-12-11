---
title: commitlint
description: How mm finds a project's commitlint configuration and applies its rules.
---

A project's commitlint configuration constrains commit messages that a person
writes, and `mm` respects the same rules when it generates one. Only the rules
that shape a single-line header are applied, because `mm` writes only a header.

## Finding the configuration

Without `--config`, the file is searched for from the current directory upwards,
stopping at `$HOME`, in the same order as commitlint's cosmiconfig:

- `package.json` or `package.yaml` containing a `commitlint` field
- `.commitlintrc`, `.commitlintrc.json`, `.commitlintrc.yaml`, `.commitlintrc.yml`
- `.commitlintrc.js`, `.commitlintrc.cjs`, `.commitlintrc.mjs`
- `.commitlintrc.ts`, `.commitlintrc.cts`, `.commitlintrc.mts`
- `commitlint.config.js`, `commitlint.config.cjs`, `commitlint.config.mjs`
- `commitlint.config.ts`, `commitlint.config.cts`, `commitlint.config.mts`

A `package.json` or `package.yaml` without a `commitlint` field is skipped.

`--config <FILE>` uses an explicit file instead of searching and is an error when
the path does not exist:

```sh
mm --config path/to/commitlint.config.js --print
```

## Loading the configuration

```mermaid
flowchart TD
    run(["mm"]) --> explicitq{"--config FILE?"}
    explicitq -- yes --> existsq{"the file exists?"}
    existsq -- no --> err["Error: commitlint config not found: path"]
    existsq -- yes --> kindq
    explicitq -- no --> search["walk up from the current directory,<br/>stopping at $HOME:<br/>package.json or package.yaml with a commitlint field,<br/>.commitlintrc*, commitlint.config.*"]
    search -- "nothing found" --> nopolicy["no policy:<br/>the message is used as generated"]
    search -- found --> kindq{"file kind"}
    kindq -- "JSON, YAML, package.json, package.yaml" --> native["parsed natively, no Node.js needed"]
    kindq -- "JavaScript or TypeScript" --> node["evaluated with node"]
    native --> extq{"extends present?"}
    extq -- no --> rules["policy_from_rules"]
    extq -- yes --> node
    node -- "@commitlint/load installed" --> loaded["rules resolved with the presets<br/>via = commitlint"]
    node -- "not installed" --> direct["the file is imported directly<br/>via = direct"]
    direct --> presetq{"extends a conventional preset?"}
    presetq -- yes --> base["merge the built-in base policy"]
    presetq -- no --> warning["warning on stderr,<br/>only the local rules are used"]
    loaded --> rules
    direct --> rules
    base --> rules
    warning --> rules
    rules --> shape["the header is shaped as it is generated"]
```

- JSON, YAML and the `commitlint` field of `package.json`/`package.yaml` are
  parsed natively, with no Node.js requirement.
- JavaScript and TypeScript files are evaluated with `node` through
  `@commitlint/load`, which also resolves `extends` presets.
- If `@commitlint/load` is not installed, the file is imported directly and a
  warning is printed, because presets cannot be resolved.
- A config that `extends` a conventional preset
  (`@commitlint/config-conventional` or `@commitlint/config-angular`) without
  `@commitlint/load` still gets that preset's rules from a built-in base policy:
  the types `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`,
  `revert`, `style` and `test`, lower-case types, a required type,
  `header-max-length: 100`, and trailing full stops stripped.

Warnings are printed to stderr. With `--verbose`, `mm` also reports which file
was used and how it was loaded — via `commitlint` (through `@commitlint/load`),
`direct` (imported directly), or `file` (parsed natively):

```text
[mm] commitlint config: /Users/you/repo/.commitlintrc.yml (loaded via file)
```

## Rules that are applied

| Rule | Effect on the generated message |
| --- | --- |
| `type-enum` | Restricts the type; picks a fallback from the allowed list when the inferred one is not allowed |
| `type-case` | Changes the type case, so `upper-case` gives `FEAT` |
| `type-empty` | Requires a type, or removes it when the type must be empty |
| `type-max-length` | Chooses a shorter type, or truncates |
| `scope-enum`, `scope-empty` | Keeps or drops a scope such as `deps`, or supplies one when a scope is required |
| `scope-case` | Changes the scope case |
| `header-max-length` | Falls back to a counted description, then truncates |
| `subject-max-length` | Truncates the subject |
| `header-full-stop`, `subject-full-stop` | Removes a forbidden trailing full stop |

Length limits are applied last, so the generated header always fits the
configured maximum. When a named-file message is too long, `mm` regenerates the
description as a count (`update 5 files`) before truncating anything.

```mermaid
flowchart TD
    gen["generated type and description"] --> type["type-enum, type-case,<br/>type-empty, type-max-length"]
    type --> scope["scope-enum, scope-empty, scope-case"]
    scope --> merge["-m: an existing prefix wins,<br/>the generated description is kept"]
    merge --> fitsq{"header-max-length and<br/>subject-max-length satisfied?"}
    fitsq -- yes --> fit["strip a forbidden trailing full stop,<br/>then truncate"]
    fitsq -- "no, and 2 or more files" --> recount["regenerate the description as counts"]
    recount --> fit
```

Rules about bodies, footers and commit trailers are not applied, and the
`subject-case` rule is not used to re-case free-form descriptions, since `mm`
generates the description itself.

## Example

With this `.commitlintrc.yml`:

```yaml
rules:
  type-enum: [2, always, [feat, fix, chore]]
  header-max-length: [2, always, 72]
```

`mm` never emits a `docs`, `test` or `build(deps)` type — the inferred type is
replaced with an allowed one — and keeps every header within 72 characters.

## In chat modes

Chat modes apply the same header shaping to the copied subject: a missing prefix
is inferred, casing and trailing punctuation are normalised, and length limits are
enforced, while the assistant body is copied unchanged. See
[Chat modes](/guides/chat-modes/#commitlint-shaping-of-the-subject).
