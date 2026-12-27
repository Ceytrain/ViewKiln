# Work with projects

[Home](../README.md) · [SDK build](CONTRIBUTING.md) · [Templates](templates.md)

## Install the command

**0.4.5 RC1 · unpublished.** Registry commands below apply after release. For offline checks, install both matching tarballs in an empty project with `npm install --offline --ignore-scripts --no-audit --no-fund --no-save <entry.tgz> <native.tgz>`. Run the local `node_modules/.bin/vk` (`vk.cmd` on Windows) and check for `vk 0.4.5`.

Use Node.js 22.13 or newer. The npm entry is `@viewkiln/cli` and its command is `vk`. The [official tools](licensing.md) are free for commercial development. Keep the installed package and dependencies for offline builds.

| Installation | Command |
| --- | --- |
| Use `vk` across projects | `npm install -g @viewkiln/cli` |
| Try it once in an empty directory | `npm exec -- @viewkiln/cli@0.4.5 new brew --demo bloom` |
| Pin a team project | `npm install -DE @viewkiln/cli@0.4.5` |
| Pin a pnpm project | `pnpm add -DE @viewkiln/cli@0.4.5` |

In a project, commit the lockfile. Run `pnpm exec vk doctor` or add `"vk": "vk"` to the npm `scripts` object and use `npm run vk -- doctor`. Use the same prefix for `dev` and `build`. This keeps CI and teammates on the project version even if a different global command is installed.

If an existing `vk` belongs to another tool, avoid forcing a global install. Use the project or one-off command. The unscoped package `vk` is unrelated. Avoid `npx vk`.

Keep optional dependencies enabled. The package manager selects the native command for the host. The Web compiler, preview Runtime, fonts, templates, Demos and firmware SDK travel with the entry package. No install script downloads or builds tools. Use `vk --version` and `vk doctor` to verify your installation. A missing host build requires a supported package or a source build.

## Start with a guide

Run `vk` from your working directory to open the interactive guide. Use Up and Down to select, Enter to accept, Esc or q to leave a menu and `:q` to cancel a text field. Exiting the next-step menu keeps a project you already created.

- **`vk`** offers actions for this directory. From a paired root or either linked project, preview the interface, build a package or export the generated header. Other folders keep their own choices.
- **`vk new`** guides you through an interface, a firmware starter, both, or a Demo. Only installed variants appear. Review the equivalent command before creation. Preview locally without choosing a board or supply an offline profile for one session.
- **`vk init`** shows proposed changes before attaching an existing project. Start in a Web or native project, at the common parent of two projects, or inside standalone firmware to link a sibling interface. Check the suggested platform. Detection reads filenames and a CMake excerpt without running CMake.

Opening the menu never installs packages, starts device discovery or flashes firmware. Use `vk dev` for a local browser preview of the compiled UI. It needs no board. Use `vk dev --device` with a compatible development Host to replace the running UI in device RAM.

In the published 0.4.4 release, help also lists `studio` and `mcp`. Both require a companion missing from that npm package. See [Preview 1 limitations](frontend-support.md).

## Automation

Commands with arguments, including `vk new panel`, run directly. The guide requires terminal input and output, including stderr. Redirection, `CI`, `TERM=dumb` and `--no-interactive` disable prompts. Use `vk --help` for the command reference.

```sh
vk --json
vk new --list --json
vk new coffee --ui vue --firmware cmake --json
vk init --dir app --entry src/Panel.vue --json
vk --no-interactive build --project coffee
```

`vk --json` inspects the current folder without writing. It reports `project.directory`, `project.root`, `kind`, optional UI and firmware paths, platform and entry candidates. JSON is available for inspection, creation, listing and attachment. Each invocation writes one object on stdout. Check `ok` and the process exit code (0 for success, 1 for failure with an `error` string). `new` and `init` still write their requested files in JSON mode. Explicit build and device commands retain their normal output.

## Quick start

With the CLI installed, you can start without a board.

```text
vk new panel
vk dev --project panel
```

Open the local URL printed by `vk`. Edit [App.tsx](../templates/web-react/src/App.tsx) in `panel/src` and save. The preview reloads automatically. Stop it with Ctrl+C.

**DevTools** shows the target, package size and workspace separately. Local updates per second measure WASM paints, not the refresh rate of a connected board. Select the runtime panel to highlight redraws and inspect input. Device debugging appears for projects with declared data or commands. Zoom scales the canvas. Only a viewport change inside the declared range reflows the UI. The last good preview stays interactive during build errors. Reset discards the current interaction state.

- **Vue** · Create a project with `vk new panel-vue --template vue` and edit [App.vue](../templates/web-vue/src/App.vue).
- **Demo applications** · Run `vk new --list`. Use `vk new brew --demo bloom` or `vk new light --demo lumen --template vue` to copy a complete [project](https://github.com/Ceytrain/ViewKiln-Demos/tree/main). LUMEN defaults to React and also offers Vue. Selecting a stack never translates a component. Install the locked dependencies with `npm ci` in the new project before building. Tempo uses a separate browser prototype and a C timer service.
- **Build a package** · Run `vk build --project panel` and inspect the generated `.vkp` in `panel/dist-vk/`.
- **Connect a board** · Once its firmware runs a ViewKiln development Host, use `vk dev --project panel --device` for live updates. Only connect a device whose running application you intend to replace.

For firmware projects, [stage the SDK](CONTRIBUTING.md#firmware-assets) before creating a workspace.

## Combine a UI and firmware

With vk on PATH, create a pair in one folder. Drop --ui for a firmware-only starter. Omit --firmware to keep a standalone frontend project.

```sh
vk new coffee --ui vue --firmware cmake
vk build --project coffee --format c
cmake -S coffee/firmware -B coffee/firmware/build
cmake --build coffee/firmware/build
```

Run the resulting panel executable to check RGB565 frames. For ESP-IDF use `--firmware esp-idf`, configure your chip, memory and display driver, then run `idf.py build` in `coffee/firmware`. The starter uses a RAM display and 4 MiB factory layout without OTA. Large UIs require sufficient PSRAM. A successful link does not check free heap at startup.

`vk build --project coffee` produces a VKP. Only `--format c` exports a header. A paired workspace directs it to the fixed firmware entry. An explicit `-o` takes precedence. Rebuild the firmware with its own tools after a fixed export. The starter includes a small test bundle until you export your UI.

## Connect existing projects

An ordinary `vk init --dir app` adds the UI config. To join two existing folders without changing native build files, start at their common parent.

```sh
vk init --ui app --firmware cmake --firmware-dir board
vk build --format c
```

If `board` was already created with `vk new board --firmware cmake`, the same command links it without replacing its SDK or native code.

For an unconfigured native project the SDK is copied to `board/viewkiln`. Set `VK_FIXED_IDS` to its absolute `ui_bundle.h` path before `add_subdirectory(viewkiln/runtime)` and link `viewkiln_generic`. For ESP-IDF include `viewkiln/ports/esp32/viewkiln.cmake` before IDF project.cmake. For NuttX run `vk init --firmware nuttx --dir apps`. This also adds `graphics/vk_runtime`. Enable `CONFIG_GRAPHICS_VK_RUNTIME=y` and pass absolute `VK_ROOT` and `VK_FIXED_IDS` paths to NuttX CMake. An existing SDK or Port is never replaced.

### Workspace contract

```json
{
  "version": 1,
  "ui": "app",
  "firmware": { "path": "board", "platform": "cmake", "header": "viewkiln" },
  "target": "board/vk.device.json"
}
```

`viewkiln.json` holds the association. Omit `ui` for firmware only. Paths are relative to the workspace, except the header **directory** relative to the firmware. Use forward slashes. The optional `target` selects an existing offline description, also accepted by `init --target`. Live devices and explicit CLI targets take priority. Missing configured files fail the build. Without this field, the local UI device file and project defaults still work. Restart an open session after relinking directories.

The UI owns `viewkiln.config.json` and frontend dependency locks. The native project owns its SDK snapshot and build settings. Commit these with the project. `vk doctor` checks the development environment. When an asset manifest is present, it also checks the version and hashes. Updating the CLI leaves existing projects untouched. Check device capabilities and actual board memory separately.

## Use an existing project

From your working directory, point `vk init` at your React or Vue app. It adds only `viewkiln.config.json`. It leaves your package manager, source files and Vite configuration alone.

```text
vk init --dir my-app
vk dev --project my-app
```

The CLI looks for a single `App.tsx`, `App.jsx` or `App.vue` in `src/` or the project root. To select a different component, use `vk init --dir my-app --entry src/Panel.vue` on first setup. Edit `entry` in the config later. The compiler follows supported imports from that component. Ordinary builds do not run browser bootstrap code or Vite plugins.

### Optional continuous SVG capture

For a supported local controller that schedules frames and updates SVG attributes, the native CLI uses the project's Vite build and Chromium. This runs project code and plugins with your account permissions. Inspect the project and its dependencies first. Set `VK_TRUST_PROJECT` to the absolute path of that one trusted project for the build process only. Install `esbuild@0.25` and `playwright-core@1.61.1` as project development dependencies if missing. Point `CHROME` at a locally installed Chromium executable. Run the usual `vk build --strict` command.

Capture requires a single statically identified controller and a fixed viewport. Unsupported effects and unresolved dependencies fail compilation. Devices need the optional continuous drawing kernels. Ordinary UI and bounded numeric bindings do not require capture or a browser. The workspace report lists the base arena and the threshold for an optional item index. Extra memory changes redraw strategy without changing the application.

Both starters are Vite projects. With your own Node.js and npm, run `npm install` inside a new project, then `npm run dev` or `npm run build`. Vite writes to `dist/`. ViewKiln writes to `dist-vk/` and works before npm install. If your Web build already uses `dist-vk/`, choose a separate `outDir` in `viewkiln.config.json`.

## Give a UI to a firmware developer

Use `vk build --project panel` for a device that loads VKP applications. For a fixed image, run `vk build --project panel --format c -o path/to/firmware/ui` and rebuild the firmware using `ui/ui_bundle.h`. The CLI writes a temporary file in the same directory and replaces the generated header after a successful flush and sync. Keep your driver and configuration outside this file.

Supply `--target vk.device.json` to check known device limits. Optional fields include `backdropBlur` (boolean), `backdropFramePixels`, `backdropScratchPixels`, `layerPixels` and `renderRows`. An omitted field leaves that budget unverified. The fixed RGB565 backdrop plan requires a full readable page. Its byte estimate excludes the application arena, task stack and any second display page. A dynamic nested group may need extra layer space at runtime.
