# Frontend support in Preview 1

## Upgrading to 0.4.5

Install [@viewkiln/cli 0.4.5](https://www.npmjs.com/package/@viewkiln/cli/v/0.4.5) with its matching native package. Run `vk --version` and `vk doctor`. Keep the last working firmware, application and toolchain together.

1. Rebuild all C consumers with the matching [Runtime](https://github.com/Ceytrain/ViewKiln-Runtime/tree/89173bb3fcc335ce6b2d6a651374a9c4cf7d26ad) and headers. The in-memory behavior layout changed. Do not mix old objects and new headers.
2. Update the firmware first. Export a fresh description from the upgraded target and build with `vk build --project brew --target board/vk.device.json --strict` using your own paths. The VKP container is unchanged. Applications can require [VKB.mulDiv or VKB.clockMs](protocol/behavior-vkb1.md). Older targets can reject a newly compiled BLOOM or UMBRA. Keep using the previous tools and application if you cannot upgrade the target.
3. Deploy only the output of a successful build. A failed build can leave older files in place. To roll back, stop the new application and restore the matching firmware and application together. Changing the CLI alone does not change a device.

### Check the target before deploying

Read `appFormats` from the actual firmware. A new glass template can require `VKU1.shadowMasks`. BLOOM also needs `VKU1.scopedStates` for supported ancestor hover and focus-within styles. A compatible target must support every requirement of the package. Never add a capability to an old descriptor just to pass a build. Keep the previous package if the device cannot be upgraded.

- **Existing projects.** Restore locked dependencies with `npm ci` when the project uses npm. Run a strict build. Resolve errors at the reported source location before deploying. Some styles that previously disappeared silently can now stop a build.
- **Glass and opacity.** Test both the old package and a rebuild on the new Runtime. The blur sampling area and alpha handling changed. Glass interiors can look closer to the browser while the slider capsule and overlapping areas can differ more. Recompile to recover supported inset shadows missing from old packages.
- **Tempo.** Rebuild the PC Host with the matching SDK and timer service. Back up the old project description and regenerate it from that Host before building. The 0.4.4 description lacks `VKU1.shadowMasks` and will fail the build. From the project directory, run the newly built `./build/describe vk.device.json`, then `vk build --strict`. Adjust the executable path for your build directory (for example, `.\build\Release\describe.exe` on Windows). See the [native preview instructions](https://github.com/Ceytrain/ViewKiln-Demos/tree/cc498e7d8f75c55c441ce838696c2be8fdd770ad/tempo#native-preview). The old package ran on the new PC Host in our tests. Returning to the 0.4.4 Host can reproduce an existing failure when opening records.
- **Memory.** Check package storage, workspace, compositing layers and stack separately. The default 256 KiB ESP32 transfer slot is too small for the bundled example builds. An embedded package running successfully does not establish hot-reload support.

## Frontend support

[Quick start](start.md) · [Demos](demos.md) · [中文写法与限制](web-standards.md)

Start with the interaction your product needs. A volume slider is a good fit. A timer that must stay accurate across sleep needs a time source in firmware. An npm component that opens a portal needs a separate compatibility check.

`npm run dev` runs the original application in a browser. **`vk dev` runs the compiled package** in the preview Runtime. The compiler follows the entry in `viewkiln.config.json`. Import shared styles there too. Passing a Vite build alone tells you little about device behavior.

## Choose a starting point

| Grade | What you can rely on |
| --- | --- |
| **Verified** | The specific example below was exercised in the desktop preview or C Runtime. Board performance and wiring still need a device check. |
| **Conditional** | Use the stated subset or supply the required firmware capability. Test your actual input and output. |
| **Approximate** | A build can succeed with a visual difference, omitted behavior or timing error. |
| **Unsupported** | The named case is rejected, can stall, or lacks an execution path. The table distinguishes these outcomes. |
| **Unverified** | No compatibility claim for this case. Try one complete interaction before adopting it. |

| Task | Grade | Example and limit |
| --- | --- | --- |
| Static HTML and CSS | Verified | A fixed 800 × 480 `main` with a 50% width child and solid backgrounds rendered in the preview. Use local stylesheets and assets. |
| React or Vue controls | Verified | The [React](../templates/web-react/src/components/LiquidSlider.tsx) and [Vue](../templates/web-vue/src/components/LiquidSlider.vue) starters use controlled `value` + `onChange` and `v-model.number`. Sunset toggles and Display changes from 78 to 16 to 80 in the same test. |
| Tap, pause and drag | Verified | In BLOOM, select two cups, start, pause, drag the progress bar and resume. This checks input and visual feedback. See the timing limit below. |
| State-driven display | Verified | In both LUMEN variants, change brightness, tap Sunset, then toggle power. The number responds to the slider. The light uses discrete layer thresholds. Compare the [React](https://github.com/Ceytrain/ViewKiln-Demos/blob/cc498e7d8f75c55c441ce838696c2be8fdd770ad/lumen-react/src/App.tsx) and [Vue](https://github.com/Ceytrain/ViewKiln-Demos/blob/cc498e7d8f75c55c441ce838696c2be8fdd770ad/lumen-vue/src/App.vue) versions. |
| Flex, Grid and responsive sizing | Conditional | Use bounded tracks and dimensions. Test narrow and wide views, wrapping and hit targets. A fixed build targets one viewport. [Viewport rules](architecture/viewport.md) · [CSS subset](web-standards.md) |
| Forms and text | Conditional | Try a boolean checkbox, a short single-select list with static options or a bounded text field. Check disabled state, focus, reset, edited length and glyph coverage. IME composition and browser form navigation are unverified. |
| Live readings and commands | Conditional | Register a command such as `relay.set` in firmware. Render the confirmed reading from the device. Check the offline description and repeat on hardware. [Device data](DEVICE-DATA.md) |
| TS/JS behavior and async work | Conditional | Use local state, bounded expressions and supported handlers. [Timer cleanup](architecture/timer-effects.md) covers specific React effects and Vue watchers. [Async requests](architecture/async-execution.md) need a Host service and planned slots. Browser connectivity does not supply that service. |
| Tailwind and imported components | Conditional | Install project dependencies. Check the CSS emitted for the actual classes, state changes and icons. The device build does not run the full Vite plugin pipeline. [Compilation details](WEB-FRONTEND.md) |
| CSS motion and graphics | Conditional | Check transitions, cancellation and the final frame. Prefer static SVG artwork plus supported transforms. Check scratch space for blur and compositing. [Motion subset](protocol/css-motion.md) |
| BLOOM motion and sound | Approximate | The build reports preset timings and omits the SVG `stroke-dashoffset` animation. Without the audio capability, the optional `AudioContext` calls have no effect. |
| Devices and input | Conditional | Supply a compatible Host, enough memory and the required input drivers. The starter uses backdrop blur. Allow space for the effect as well as the display buffer. Check touch, orientation and response time on the panel. |
| General browser execution | Unsupported | Firmware has no general DOM or arbitrary JS environment. Move non-UI services to the Host and expose only the data and commands the UI needs. |
| Stock third-party packages | Unverified | A local component rendering successfully does not establish compatibility for stock shadcn/ui, Radix, Motion or Anime.js. Test the original component, including focus, dismissal, cleanup and repeated use. |

## Known 0.4.4 pitfalls

With 0.4.4, BLOOM can lose elapsed time after a long gap or a pause. An inline SVG path containing a relative smooth quadratic `t` can stall compilation. Opacity changes can darken a layer twice, and positioned siblings at the root can disappear. Older CLI help also lists companion commands that the public package cannot run. See the [0.4.4 support table](https://github.com/Ceytrain/ViewKiln/blob/a6da162d1b5ead95abd6a283613a28127dd93ccc/docs/frontend-support.md#known-044-pitfalls) for workarounds if you need to stay on that version.

## Changes from 0.4.4 and remaining limits

| Area | What to check in 0.4.5 |
| --- | --- |
| Elapsed time | Rebuild the app to use the new clock support. Supported elapsed-time expressions use monotonic Host time. Keep consecutive active readings less than 2³¹ ms apart. Ordinary overdue callbacks still coalesce. Test a pause, resume and a long gap. |
| SVG | Inline relative smooth quadratic `t` paths compile in the tested cases. Animated stroke offsets are still omitted. |
| Opacity | React and Vue support the tested bounded `level / 100` projection. Recheck fractional opacity after a round trip such as 72 → 73 → 72. Arbitrary JavaScript is outside the supported subset. |
| Root siblings | Positioned siblings can share a page. Check the hit areas of every control at the target viewport. |
| Motion | If a required motion observation fails, restore the project lockfile and run `npm ci` in the project. Correct the first reported import error, then rebuild. Explicit `--no-strict` can use approximate timing or geometry. Use `vk motion` for named tracks and `vk build` for page bindings and layout. |
| Preview | Use `vk dev` for package preview. Firmware services such as the Tempo timer need their Host implementation. The public CLI does not ship Studio or MCP. |

## Check your project

With Node.js 22.13 or newer, try the following in an empty directory.

```sh
npm install -DE @viewkiln/cli@0.4.5
npm exec -- vk new panel --template react
npm exec -- vk build --project panel --strict
npm exec -- vk dev --project panel
```

In the preview, tap **Sunset** twice to return to the original scene. Tap near each end of **Display** and verify the readout changes. Repeat with `--template vue` in a fresh directory.

For a complete example use `npm exec -- vk new lamp --demo lumen-vue` or `npm exec -- vk new brew --demo bloom`. Run `npm ci` in the demo directory first.

Read **approximate**, **omitted**, **degraded** and **unchecked** messages even on a successful strict build. [Build with a target description](start.md#check-a-target) from the actual firmware. Width and height alone leave memory and format support unchecked. A workspace estimate excludes display buffers, effects scratch space, stack and drivers. Test the exported header or loadable package on the target before shipping.
