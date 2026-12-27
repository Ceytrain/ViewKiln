# Frontend support in Preview 1

## 0.4.5 RC1 migration

This candidate is unpublished. Use the [offline installation](start.md#install-the-cli). The table below records the previous release. It is not a blanket compatibility claim for the candidate.

- Rebuild firmware and C consumers with the matching headers and Runtime. The resident behavior layout changed. Retain the previous SDK with its application for rollback.
- The VKP container stays the same. Check the target's [behavior capabilities](protocol/behavior-vkb1.md) before loading a new package. Only applications emitting the new instructions need the respective capabilities. An older Runtime can reject a new BLOOM package.
- For supported elapsed-time expressions, the sample interval must stay strictly below 2³¹ ms. The Host supplies monotonic time. Periodic callbacks still coalesce. Recheck pause, resume and a multi-second gap.
- Recheck the inline SVG path, opacity and root sibling cases below when migrating. Public CLI builds omit Studio and MCP. Use `vk dev` for local preview.

## Published baseline

**Applies to [`@viewkiln/cli@0.4.4`](https://www.npmjs.com/package/@viewkiln/cli/v/0.4.4) and its bundled [C Runtime](https://github.com/Ceytrain/ViewKiln-Runtime/tree/0e3aa449c20c8a8170ee5db207bea7a02fd6390d).** [Quick start](start.md) · [Demos](demos.md) · [中文写法与限制](web-standards.md)

Start with the interaction your product needs. A volume slider is a good fit. A timer that must stay accurate across sleep needs a time source in firmware. An npm component that opens a portal needs a separate compatibility check.

`npm run dev` runs the original application in a browser. **`vk dev` runs the compiled package** in the preview Runtime. The compiler follows the entry in `viewkiln.config.json`. Import shared styles there too. Passing a Vite build alone tells you little about device behavior.

## Choose a starting point

| Grade | What you can rely on |
| --- | --- |
| **Verified** | The specific example below was exercised in the 0.4.4 desktop preview or C Runtime. Board performance and wiring still need a device check. |
| **Conditional** | Use the stated subset or supply the required firmware capability. Test your actual input and output. |
| **Approximate** | A build can succeed with a visual difference, omitted behavior or timing error. |
| **Unsupported** | The named case is rejected, can stall, or lacks an execution path. The table distinguishes these outcomes. |
| **Unverified** | No compatibility claim for this case. Try one complete interaction before adopting it. |

| Task | Grade | Example and limit |
| --- | --- | --- |
| Static HTML and CSS | Verified | A fixed 800 × 480 `main` with a 50% width child and solid backgrounds rendered in the preview. Use local stylesheets and assets. |
| React or Vue controls | Verified | The [React](../templates/web-react/src/components/LiquidSlider.tsx) and [Vue](../templates/web-vue/src/components/LiquidSlider.vue) starters use controlled `value` + `onChange` and `v-model.number`. Sunset toggles and Display changes from 78 to 16 to 80 in the same test. |
| Tap, pause and drag | Verified | In BLOOM, select two cups, start, pause, drag the progress bar and resume. This checks input and visual feedback. See the timing limit below. |
| State-driven display | Verified | In both LUMEN variants, change brightness, tap Sunset, then toggle power. The number responds to the slider. The light uses discrete layer thresholds. Compare the [React](https://github.com/Ceytrain/ViewKiln-Demos/blob/b7ae751a7932ddf98e05083312b1811ad408a60b/lumen-react/src/App.tsx) and [Vue](https://github.com/Ceytrain/ViewKiln-Demos/blob/b7ae751a7932ddf98e05083312b1811ad408a60b/lumen-vue/src/App.vue) versions. |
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

| Symptom | What to do |
| --- | --- |
| **Approximate timing.** On a four-second gap between updates, BLOOM can advance by only one second. Pausing can also discard a fraction of a second. | Keep elapsed time in firmware using a monotonic clock. Publish the measured value. Use callbacks to refresh the display. Test a long gap and a pause between ticks. |
| **Unsupported SVG shorthand.** An inline monochrome path containing a relative smooth quadratic `t` can stall compilation, even with one pair of coordinates. | Expand the reflected control point and use explicit `Q` segments. For example, use `M0 20 Q10 0 20 20 Q30 40 40 20`. This issue concerns the inline path parser. |
| **Rejected expression.** React and Vue reject `opacity: level / 100`. The error can mention width or display. | Use fixed opacity on a layer. Toggle its visibility with conditional `display` if a discrete effect is acceptable. |
| **Approximate opacity.** A conditional fractional opacity such as `level > 0 ? 0.58 : 0` can darken after a change, even when the condition stays true. | Give a fixed-opacity child a separate visibility wrapper. Check the same region before and after 72 → 73 → 72 with other motion stopped. |
| **Layout risk.** Multiple absolutely positioned siblings at the document root may disappear. | Use a single positioned parent with explicit bounds. Check every sibling and its hit area. |
| **Unavailable tools.** Help can list `studio` and `mcp`. The required companion is absent from this release. | Use `vk dev` and its preview tools. A successful `vk doctor` checks the packaged CLI assets. |

## Check your project

With Node.js 22.13 or newer, try the following in an empty directory.

```sh
npm install -DE @viewkiln/cli@0.4.4
npm exec -- vk new panel --template react
npm exec -- vk build --project panel --strict
npm exec -- vk dev --project panel
```

In the preview, tap **Sunset** twice to return to the original scene. Tap near each end of **Display** and verify the readout changes. Repeat with `--template vue` in a fresh directory.

For a complete example use `npm exec -- vk new lamp --demo lumen-vue` or `npm exec -- vk new brew --demo bloom`. Run `npm ci` in the demo directory first.

Read **approximate**, **omitted**, **degraded** and **unchecked** messages even on a successful strict build. [Build with a target description](start.md#check-a-target) from the actual firmware. Width and height alone leave memory and format support unchecked. A workspace estimate excludes display buffers, effects scratch space, stack and drivers. Test the exported header or loadable package on the target before shipping.
