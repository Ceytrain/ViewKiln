# How ViewKiln works

[Quick start](../../README.md#quick-start) · [中文架构](../ARCHITECTURE.md)

## Architecture and support

> **UI is Data. Everything Could Be Data.**
>
> **Web Standards First.** Keep standard Web APIs where the target can preserve their behavior. Use Device Capabilities for operations specific to the platform or product.
>
> **Compile Time First.** Resolve styles, layout dependencies, glyphs and memory requirements while the project is on the development machine.
>
> The application describes the interaction. Firmware declares the inputs, data, actions and feedback it can provide. The compiler connects them ahead of time. The device handles live events, timing, permissions and actual results.

[![ViewKiln architecture. Web sources compile to a portable bundle. The C99 runtime exchanges commands and readings with firmware and sends drawing operations to the display backend.](../architecture/ViewKiln.png)](../architecture/ViewKiln.pdf)

**[Full diagram · PDF](../architecture/ViewKiln.pdf)** · [Editable draw.io source](../architecture/ViewKiln.drawio) · [Device modules and bindings](../DEVICE-DATA.md)

Solid green shows existing paths. Dashed purple marks proposals. The eight pages cover the platform, Web APIs and device operations, optional host capabilities, interaction, input, device modules, the NuttX monitor and the proposed Fetch test.

| Layer | What works today | Limits and integration work |
|---|---|---|
| Project tools | CLI and Studio share the Web build path. Local Web builds use Node.js. Studio can preview builds and inspect a connected device. | Studio is separate from Core. Offline checks use the saved command and property lists. |
| [Web sources and components](../WEB-FRONTEND.md) | Multi-file React and Vue 3 projects can use local components, JS/TS imports, CSS and images. Web projects need no `.vk` file. | The build reads the component entry and skips Vite plugins. Check library and browser API coverage. |
| [Compiler and bundle](../ARCHITECTURE.md) | Rust computes [fixed or viewport-dependent layout](../architecture/viewport.md), prepares glyphs and images, compiles actions and motion, and checks configured budgets. | Dynamic text needs the right glyphs. New bundle features may require a firmware rebuild. |
| [Device data and control](#device-data-and-control) | Firmware modules export commands, typed properties and input sources. The compiler binds named reads to display slots. | Explicit action mappings and confirmed output feedback are [planned](../DEVICE-DATA.md#一次交互的四种角色). |
| Interaction and runtime | C99 handles touch, keys, encoder events, focus, state, navigation and redraws. Tested Web cases include checkboxes and disabled buttons. | Each host supplies its input devices. Dynamic layout, text editing and input methods have limited coverage. |
| Rendering and acceleration | Software rendering, Arm-2D and selected hardware operations can draw full frames or tiles. | Hardware coverage varies by board, pixel format and operation. Three.js capture is experimental and limited to sampled views. |
| [Board integration](host-convergence.md) | NuttX and ESP-IDF hosts demonstrate display, input, storage and transport. The compiler can plan display buffers. | Each port provides drivers, chooses where buffers live and signals when transfers finish. |

### Web Standards First

A settings screen may need to read a server's status and scan for nearby Wi-Fi networks. The first task fits `fetch()`. The second needs a device operation that firmware explicitly exposes. A port should supply one HTTP service for the supported request patterns, with no C callback per URL.

**Optional host capabilities** · An ESP-IDF build can include system readings and touch independently. The engine derives hover, press and focus from native events. [Network and MQTT](../WEB-PLATFORM.md#viewkiln-预置能力目录) remain proposals. Portability on NuttX, RT-Thread and Zephyr requires separate verification.

**Current boundary** · Controlled [async operations](../architecture/async-execution.md) and [bounded JSON extraction](../architecture/json-stream.md) use an injected Host service. Live HTTP is still outside this verification. A browser running the original page, Studio loading a preview and Wi-Fi deployment each exercise different paths. None establishes that a deployed bundle can make HTTP requests.

[Web API and device paths](../architecture/Web-Standards.png) · [Platform options](../architecture/Capabilities.png) · Coverage and gaps

### Device data and control

Consider a panel with a voltage readout and a relay button. The command and the actual relay state travel separately.

| When | What happens |
|---|---|
| During development | Firmware registers commands with [`vk_host_cap_t`](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/workspace/vk_device.h). Studio or `vk device info --port COM3 --out .` can save `vk.device.json`. The compiler checks named calls against it. Refresh the file when firmware commands change. |
| On a button press | A call such as `emit("relay.set", 1)` reaches the local C callback if the firmware registered that command. Commands take no argument, a boolean or a signed 32-bit integer. A deployed panel can operate without a PC. |
| On a new reading or confirmed state change | Firmware samples the ADC or reads the relay state. It updates a matching `DeviceMetric` through [`vk_app_set_value_by_name` or `vk_app_set_text_by_name`](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/workspace/vk_app.h). A rejected request should leave the displayed state at the last confirmed value. |

**Verified on CCM4211** · In the React and Vue tests, each of 12 simulated taps triggered one C callback. Separate firmware updates changed a reading from 21 to 23 and a label from `--` to `OK`. Physical relay switching, ADC acquisition and write rejection remain unverified.

### Input, State, Action and Output

These are four roles within the existing layers. A host delivers pointer, key, text and encoder events through [shared input interfaces](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/backend/vk_backend_events.h). The UI handles hit testing, focus and editing. Adding another local button requires no new firmware command. Consider changing the sampling interval in the proposed NuttX system monitor.

| Role | What it means for the panel |
|---|---|
| **Input** | A tap, mouse click or keyboard activation can confirm the same edit. Native controls keep their direct input path. |
| **State** | The edited interval, pending request and last confirmed interval have distinct values. |
| **Action** | One confirmation submits one change. Firmware decides whether to accept it. |
| **Output** | The screen can show progress immediately. Success follows confirmation. Redrawing the screen must never repeat a physical effect. |

[Interaction diagram](../architecture/Interaction.png) · [Shared input path](../architecture/Input.png) · [Device modules and node types](../DEVICE-DATA.md)

**Available today** · [React](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/examples/system_monitor/ui/App.tsx) and Vue 3 can use `useDeviceValue("system.uptime", 0)` for read-only integers and booleans. The compiler connects these values to integer calculations, labels, color classes and disabled controls. Use `DeviceMetric` for direct display. The host samples each bound property once per update, even when both paths use it. An explicit empty property list rejects reads. A missing list leaves them unchecked. [Scope and examples](../DEVICE-DATA.md#让读数参与计算)

**Planned** · Confirmed writes, asynchronous actions, event subscriptions, live task lists and Studio node browsing. The NuttX illustration in the design document shows a future port.

## Design philosophy

Our [design principles](../TOOLCHAIN.md#最高设计信条) guide tradeoffs among performance, flexibility, portability and ease of integration. A button illustrates the split. The compiler can bake its shape and compile the transition curve. The device still decides when a press starts, whether the user cancels it and which pixels need updating.

Developers and AI agents should be able to edit the same source, reproduce a build from the CLI, trace diagnostics to source and verify the result on a device. Core builds independently of Studio and cloud services. A port can start with software rendering and add acceleration one operation at a time.

Stop refining a layer when it supports the promised behavior, respects architectural boundaries and meets real resource limits. Accept a local tradeoff when further optimization would add complexity without a demonstrable benefit for developers or devices.

**Measure fidelity and speed separately.** A device can reproduce every compiled pixel and still miss an interaction from the source. The experimental Three.js case demonstrates this distinction with three sampled camera views. It also measures how often the image changes separately from how fast the board can redraw it.

See the [toolchain design and review guide](../TOOLCHAIN.md), [architecture](../ARCHITECTURE.md) and [Design principles](../../docs/TOOLCHAIN.md).
