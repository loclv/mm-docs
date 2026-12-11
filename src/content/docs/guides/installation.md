---
title: Installation
description: Build and install the mm binary from source with Cargo.
---

`mm` is a single Rust crate, so it is installed with Cargo. The commands below
are written for macOS with zsh, but Cargo behaves the same way on Linux and
Windows.

## Requirements

- Git on `PATH` — `mm` shells out to it for every change it reports.
- Rust 1.85 or newer. The crate uses the 2024 edition.
- Node.js, optional. It is only needed when the project's commitlint
  configuration is a JavaScript or TypeScript file, or uses `extends` presets.

## Install

From the repository root:

```sh
cargo install --path . --force
```

Cargo installs the binary as `~/.cargo/bin/mm`. Confirm that Cargo's bin
directory is on your `PATH`:

```sh
echo "$PATH" | tr ':' '\n' | grep -F "$HOME/.cargo/bin"
command -v mm
mm --version
```

If `mm` is not found, add this to `~/.zshrc` and start a new shell:

```sh
export PATH="$HOME/.cargo/bin:$PATH"
```

After reinstalling or replacing the binary, run `rehash` so zsh refreshes its
command cache.

## Build without installing

```sh
cargo build --release
./target/release/mm --help
```

The release profile strips symbols, enables link-time optimization, and compiles
a single codegen unit, so the binary is small and optimized.

## Update and uninstall

Reinstall after changing the source:

```sh
cargo install --path . --force
```

Remove the installed command:

```sh
cargo uninstall mm
```

## Verify the install

Run `mm --print` inside a Git repository with a tracked, modified file — it
prints the message it would use without committing anything:

```sh
mm --print
```

`Error: Unable to generate message as no changes files can be seen.` on the
stderr means Git reported no changes; see
[Usage](/guides/usage/#troubleshooting) for the other messages.

:::note
The tool was previously published as `ac`. Any `ac` binary already on your
machine is separate and has to be removed by hand.
:::
