# Working with the source tree

```sh
git clone --recurse-submodules https://github.com/Ceytrain/ViewKiln.git
cd ViewKiln
```

For an existing checkout, run `git submodule sync --recursive` and
`git submodule update --init --recursive` after updating the parent.
Use the pinned revisions for reproducibility. You can build the Runtime
and run the included example without installing development tools from npm.

## Source map

| Repository | Path | Purpose |
| --- | --- | --- |
| [Runtime](https://github.com/Ceytrain/ViewKiln-Runtime/tree/main) | `runtime/` | SDK and rendering |
| [Ports](https://github.com/Ceytrain/ViewKiln-Ports/tree/main) | `ports/` | CMake, ESP-IDF and NuttX projects |
| [Demos](https://github.com/Ceytrain/ViewKiln-Demos/tree/main) | `demos/` | Web application sources |
| [Skills](https://github.com/Ceytrain/ViewKiln-Skills/tree/main) | `skills/` | Developer and agent guides |

See [application formats](protocol/README.md), [schemas](../protocol/schemas/README.md),
[templates](templates.md) and [CLI installation](start.md#install-the-cli).

## Runtime and Ports

From the parent checkout, use CMake 3.19+ and a C99 toolchain. Choose new build and staging directories.

```sh
cmake -S runtime -B build/runtime
cmake --build build/runtime
cmake -DOUTPUT=build/sdk -P runtime/tools/package-runtime.cmake
cmake -S ports/generic/example -B build/check "-DVK_ROOT:PATH=$PWD/build/sdk"
cmake --build build/check --config Release
```

Run the example, then test with a newly exported header. Verify UI output and input on a suitable target before making hardware claims. The CPU, display, driver and application determine memory, throughput and pixel rounding.

## Checks

Run `node tools/check-standards.mjs` from the parent checkout with GCC or
Clang on PATH. The optional workspace ABI utility reads the C layout using
native and Arm compilers. Review changes to `protocol/schemas` and generated
headers together. See the [licensing guide](licensing.md) for redistribution.

## Updating a pinned revision

Create a branch in the affected child repository before editing it. Test that project independently. Commit and make the child revision available to consumers first. Then stage the child path in the parent, check `git diff --cached --submodule=log` and commit the version update. Verify a fresh recursive checkout. Keep hardware backups, local instructions, acceptance logs and private integrations outside this tree.

[Architecture](ARCHITECTURE.md) · [Design principles](TOOLCHAIN.md)
