# From a project to a display

[Home](../README.md) · [Frontend support](frontend-support.md) · [Demos](demos.md) · [中文指南](README.md) · [Build the SDK](CONTRIBUTING.md)

## Install the CLI

**0.4.5 RC1 · unpublished.** Registry commands below apply after release. For offline checks, install both matching tarballs in an empty project with `npm install --offline --ignore-scripts --no-audit --no-fund --no-save <entry.tgz> <native.tgz>`. Run the local `node_modules/.bin/vk` (`vk.cmd` on Windows) and check for `vk 0.4.5`.

You can [try the playground](https://viewkiln.com/) without installing anything. For local development, use the `vk` command. If it is already on PATH, skip to the version check.

Install Node.js 22.13 or later. Read the [tools license](licensing.md) before installing. The official compiler is free for commercial product development and works offline once installed with project dependencies.

```sh
npm install -g @viewkiln/cli
vk --version
vk doctor
```

Expect `vk 0.4.5`. Keep optional dependencies enabled. The package manager selects the matching native program for Windows x64, macOS Intel or Apple Silicon, or Linux x64 or ARM64 with glibc. Use [project or one-off installation](usage.md#install-the-command) if another tool owns `vk`. Avoid `npx vk`, which can install an unrelated package.

To bring up a display without the CLI, [build the SDK and run the generic example](CONTRIBUTING.md#runtime-and-ports). It includes a precompiled interface.

## Start with a project

Run `vk` in an interactive terminal for a guided start. In a script use the explicit commands below. Choose one starting point.

| You have | Command | What changes |
| --- | --- | --- |
| A new React project to create | `vk new panel` | Creates a Vite project with `src/App.tsx` |
| A new Vue project to create | `vk new panel --template vue` | Creates a Vite project with `src/App.vue` |
| An existing project | `vk init --dir panel --entry src/Panel.tsx` | Adds `viewkiln.config.json` and retains your build tools |
| A UI and firmware to start together | `vk new coffee --ui vue --firmware cmake` | Creates a workspace with a UI, SDK snapshot and native firmware project |
| A complete example to explore | `vk new brew --demo bloom` | Creates the coffee timer. Run `npm ci` inside `brew` using your own Node.js installation |

Use `vk --json` to inspect a directory without writing, or `vk new --list --json` to discover the templates and demo variants shipped with this version.

## Make one visible change

From the parent of the React or Vue starter, run `vk dev --project panel`. Open the local URL, switch the backdrop with the sun button and change the **Focus** label in `panel/src/App.tsx` or `panel/src/App.vue`. Save and check the updated label.

The preview runs the compiled interface. For the original browser app, install dependencies in the project and start Vite using `npm run dev`. Compare at the same logical dimensions. If a rebuild fails the preview retains the last good package. Read the current diagnostic before judging the result.

## Check a target

If your firmware team provides `vk.device.json`, place it in the UI project or pass an existing file explicitly.

```sh
vk build --project panel --target board/vk.device.json
vk dev --project panel --target board/vk.device.json
```

The example assumes a sibling `board` directory. Review the target and resource checks. An unknown capability still needs verification. The workspace budget excludes some costs such as display buffers, driver memory and the stack.

With a development Host running, stop the offline preview. After confirming the endpoint and permission to replace the active application, run `vk dev --project panel --device COM8 --baud 921600`. Substitute the device's port and rate. The application must fit the target and its capabilities. Stop with Ctrl+C to release the port.

## Deliver an application

- **Loadable application.** Run `vk build --project panel`. The package is normally `panel/dist-vk/panel.vkp`. The adjacent reports describe the build. Your Host chooses how to transport, store and activate the package.
- **Fixed UI.** Run `vk build --project panel --format c -o ui`. Give `ui/ui_bundle.h` to the firmware project. Replace the complete header, keep driver code separate and rebuild the firmware.
- **Paired workspace.** Run `vk build --project coffee --format c` from the directory containing the workspace. The `viewkiln.json` mapping selects the header directory in the firmware project. The native build remains under your control.

## Bring up a display

From a recursive checkout of the parent repository, use CMake 3.19+ and a C99 compiler. The included 160 × 160 example already has a UI bundle.

```sh
cmake -S ports/generic/example -B build/panel
cmake --build build/panel --config Release
```

Run the `panel` executable in the build directory. Multi-configuration generators may place it under `Release/`. The sample prints `frame 160x160 bd6d4053` and `frame 160x160 e5921d23` for the first frame and a simulated tap.

In `ports/generic/example/main.c`, connect `vk_board_present` to your RGB565 display. Finish consuming each buffer before returning or copy it into storage owned by the driver. Replace the tap with touch events and a monotonic millisecond clock. Verify color, orientation, edge touches and the first complete frame on the panel. The [Ports repository](https://github.com/Ceytrain/ViewKiln-Ports/tree/main) also includes ESP-IDF and NuttX entry points.

## Preview scope

| Question | What to check |
| --- | --- |
| Can I use my complete Web app? | The compiler accepts supported HTML, CSS and UI behavior from React and Vue entries. Browser APIs, arbitrary JavaScript and third-party components need individual checks. Check [verified examples and known limitations](frontend-support.md) before migrating. |
| Can I display arbitrary incoming text? | Glyphs are prepared at build time. Plan the characters needed by dynamic fields and test missing glyphs with the actual font. |
| Does preview speed predict panel FPS? | The browser reports local paints. Measure the device's display transfers, frame intervals and input latency separately. |
| Can I update a UI without flashing firmware? | A compatible Host must accept replacement packages and expose the required capabilities. Embedded headers require a firmware rebuild. |

See [architecture and supported behavior](guides/overview.md) for the boundary between the Web project, compiler, Runtime and firmware.
