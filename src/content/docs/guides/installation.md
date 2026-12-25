---
title: Installation
description: Install the pre-built mm binary with Homebrew or Cargo, or build it from source.
---

`mm` runs on macOS, Linux and Windows. The Homebrew and cargo-binstall commands
below install a pre-built binary, so they need no Rust toolchain. The source
build needs Cargo.

## Requirements

- Git on `PATH` — `mm` shells out to it for every change it reports.
- Rust 1.85 or newer, only when you build from source. The crate uses the 2024
  edition.
- Node.js, optional. It is only needed when the project's commitlint
  configuration is a JavaScript or TypeScript file, or uses `extends` presets.

## Install with Homebrew

On macOS or Linux:

```sh
brew tap loclv/tap
brew install mm
```

With [nanobrew](https://github.com/justrach/nanobrew):

```sh
nb install loclv/tap/mm
```

To update later:

```sh
brew upgrade mm
```

## Install with cargo-binstall

`cargo-binstall` downloads the pre-built binary from GitHub Releases without
compiling it:

```sh
cargo binstall --git https://github.com/loclv/mm mm
```

## Download a pre-built archive

The [GitHub Releases](https://github.com/loclv/mm/releases) page has archives for
Linux (x86_64, aarch64), macOS (Intel, Apple Silicon) and Windows. Each release
also publishes `SHA256SUMS.txt`.

## Install from source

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

With Homebrew:

```sh
brew upgrade mm
brew uninstall mm
```

After changing the source, reinstall:

```sh
cargo install --path . --force
```

Remove the installed Cargo binary:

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
