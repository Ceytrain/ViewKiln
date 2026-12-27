<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/viewkiln-white.svg">
    <img src="docs/assets/viewkiln-black.svg" width="236" alt="ViewKiln">
  </picture>
</p>

<p align="center"><strong>The Web, beyond the browser.</strong></p>

<p align="center">
  <a href="https://viewkiln.com/">Playground</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/demos.md">Demos</a> ·
  <a href="docs/frontend-support.md">Frontend support</a> ·
  <a href="docs/guides/overview.md">How it works</a> ·
  <a href="docs/CONTRIBUTING.md">Build the SDK</a> ·
  <a href="docs/README.md">中文文档</a>
</p>

[![Three 800 × 480 ViewKiln Runtime previews. Umbra tracks an eclipse, Bloom times a pour-over and Kumo controls a fan.](docs/assets/showcase.png)](docs/demos.md)

**ViewKiln is an embedded GUI framework and toolchain.** Design with React, Vue, or HTML. Run your interface directly on a microcontroller. The compiler turns supported layout, graphics, animation and interaction into a `.vkp` file. A C99 Runtime draws it on your display and handles input without a browser on the device.

The Runtime and examples are open source. The [official compiler and CLI](docs/licensing.md) are proprietary and free for commercial product development.

## Quick start

**Unpublished candidate.** See the [offline installation instructions](docs/start.md#install-the-cli). Registry commands below apply after release.

Try **BLOOM**, the coffee timer in the middle. [Explore it online](https://viewkiln.com/?demo=bloom) or run it locally with [the CLI](docs/start.md#install-the-cli) (`@viewkiln/cli`), Node.js and npm. No board required.

```sh
npm install -g @viewkiln/cli
vk new brew --demo bloom
cd brew
npm ci
vk dev
```

Open the printed URL. Select **2 cups** and watch the water target change from **240 g** to **480 g**. Start a brew, pause it and drag the timeline. You are interacting with the compiled package in the WebAssembly Runtime.

**Just want a starter?** Run `vk new panel` for React or `vk new panel --template vue` for Vue, then `vk dev --project panel`.

## What runs where?

| On your computer | On the device |
| --- | --- |
| The compiler resolves styles, plans layout and memory, and rasterizes the glyphs your UI needs. | The Runtime advances animations, processes input and redraws affected regions. |
| You bind the UI to readings and commands declared by the firmware. | Your firmware owns the sensors, business logic, permissions and display driver. |

## Ship the interface

From the UI project, choose the path that matches your firmware.

| Your target | Command | Deliverable |
| --- | --- | --- |
| A device that can load applications | `vk build` | The `.vkp` in `dist-vk/` |
| A fixed firmware image | `vk build --format c -o ui` | `ui/ui_bundle.h` to include when rebuilding firmware |

A compatible development Host can receive UI changes over its existing connection. For a new board, start with the [C99 display example](docs/start.md#bring-up-a-display).

**Preview 1 · CLI 0.4.5 RC1** supports a [subset of Web behavior](docs/start.md#preview-scope). Check your UI against the target device before shipping.

[Developer guide](docs/start.md) · [Source map](docs/CONTRIBUTING.md#source-map) · [MIT license](LICENSE) · [Tools and brand terms](docs/licensing.md)
