# ViewKiln Coding Standards

These conventions guide review. Automated checks cover a subset and do not establish certification.

Run the automated gate locally:

```bash
node tools/check-standards.mjs
```

---

## 1. Repository-Wide Conventions

- **Line Endings & Encoding**: UTF-8, LF (`\n`), trailing newline, no trailing whitespace (enforced via `.editorconfig`).
- **Restrained Comments (Why, Not What)**:
  - Document **invariants, binary wire layouts, overflow/bounds proofs, and platform/browser semantic constraints**.
  - Do **not** add comments that restate function or variable names, leave commented-out dead code, or leave temporary sprint/batch labels (e.g., `Step 5`, `Batch 38c`) in core source files.
- **No Demo / Component-Library Hacks**: Generic compiler passes and the C99 runtime must never branch on demo names, project class names, or third-party component library identifiers.
- **No Personal Data or Machine Paths**: Never commit personal emails, tokens, or absolute workstation paths.

---

## 2. C99 Runtime (`runtime/`)

Reference baselines: **BARR-C:2018**, **NASA JPL Power of 10**, and **MISRA C:2012 / CERT C** safety subset.

- **Compiler Gate**: Must compile cleanly under `-std=c99 -Wall -Wextra -Wstrict-prototypes` with zero warnings.
- **Zero Dynamic Allocation**: Never call `malloc`, `calloc`, `realloc`, or `free` inside `runtime/src/` or software/WASM backends. All mutable memory is sliced from caller-provided `vk_workspace` arenas.
- **Zero Standard I/O**: Never include `<stdio.h>` or call `printf` in the frozen runtime core.
- **Zero File-Scope Mutable Globals**: No mutable `static` file-scope variables; read-only lookup tables must be `static const`.
- **Fixed-Width Integer Safety**: Use `<stdint.h>` (`uint8_t`, `int32_t`, `uint32_t`, `size_t`) for all wire formats, counts, and coordinates. Guard multiplications/additions on untrusted blob fields using 64-bit intermediates (`uint64_t`/`int64_t`) before narrowing.
- **Naming**:
  - Public symbols: `vk_<module>_<action>` (snake_case), types `vk_<name>_t`, constants/enums `VK_<DOMAIN>_<NAME>`.
  - File-local helpers: `static` with `vk_<module>_...` or concise module-scoped `snake_case`.
- **Formatting**: 4 spaces, 100-column soft limit, function opening brace on new line, control-statement brace on same line (`.clang-format`).
- **Layering**: `runtime/transport` and `runtime/backends` never include higher layers (`core`, `scene`, `render`, `motion`, `vm`, `workspace`); `render` and `motion` never include `vk_behavior_abi.h`; external callers (`hosts/`) never include `*_internal.h`.
