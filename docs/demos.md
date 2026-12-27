# Try a compiled interface

[Home](../README.md) · [Install the CLI](start.md#install-the-cli) · [中文指南](README.md)

Each screen below comes from an **800 × 480 RGB565 application package** running in the ViewKiln WebAssembly preview. The device frames in the cover image are illustrative. Click a screenshot to see the original capture.

To reproduce one, use [the CLI](start.md#install-the-cli), Node.js and npm. Pick a project from `vk new --list` and replace `bloom` with its ID.

```sh
vk new brew --demo bloom
cd brew
npm ci
vk dev
```

## Choose a demo

| [![BLOOM coffee timer showing one cup](assets/bloom.png)](assets/bloom.png) | [![KUMO fan with speed 02 selected](assets/kumo.png)](assets/kumo.png) |
| --- | --- |
| **BLOOM** · `bloom` · React | **KUMO** · `kumo` · React |
| Switch cup sizes. Start brewing, pause and scrub through the four pours. | Change fan speed, then stop the blades. The motor is simulated locally. |
| [![LUMEN light at 72 percent brightness](assets/lumen-vue.png)](assets/lumen-vue.png) | [![HAVEN lighthouse and tide chart](assets/haven.png)](assets/haven.png) |
| **LUMEN** · `lumen-vue` or `lumen-react` | **HAVEN** · `haven` · React |
| Adjust the brightness and color temperature. Compare the Vue and React projects. | Drag through the day and watch the tide chart and sky change. |
| [![UMBRA eclipse alignment](assets/umbra.png)](assets/umbra.png) | [![SWITCHBACK route to Cedar Pass](assets/switchback.png)](assets/switchback.png) |
| **UMBRA** · `umbra` · React | **SWITCHBACK** · `switchback` · React |
| Drag the alignment control and toggle the reticle. | Step through turns and switch between the map and elevation profile. |
| [![Tempo fan timer](assets/tempo.png)](assets/tempo.png) | **Tempo** · `tempo` · HTML device entry and C timer service. The React browser prototype is a separate design reference. See `tempo/README.md` in the Demos checkout for the device setup. |

## Compare the two previews

In the project, `npm run dev` runs the browser entry. `vk dev` compiles the device entry and displays its package. The two can differ. For example, BLOOM reports approximate animation timings, skips an unsupported SVG stroke animation and requires a target audio capability for sound. In 0.4.4, a long delay between updates can also make the timer lag. See [known limitations and workarounds](frontend-support.md).

Run `vk build` to write the application to `dist-vk/`. A successful build still leaves display timing, hardware input and any unchecked device capabilities to verify. [Check a target](start.md#check-a-target).

These projects are independent of the starter templates. For the source of a screenshot, see `demos/<id>` in a recursive clone. Keep the corresponding project's `public/THIRD_PARTY_NOTICES.txt` with any redistributed assets.
