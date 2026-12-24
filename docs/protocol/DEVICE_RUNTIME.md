# ViewKiln Device Runtime & Host Protocol Specification (`VKDP1`)

> **Status**: Normative Architecture Spec (v1.0)
> **Scope**: Cross-OS Embedded Runtime Contract (`ESP-IDF` / `Apache NuttX` / `Rust Embassy` / Bare-Metal)
> **Constraint Source**: Strictly adheres to Design principles (`ViewKiln/docs/TOOLCHAIN.md`) — zero `malloc` in frozen engine, zero mutable globals in `runtime/`, `{ ops, self }` polymorphic ports, fail-closed validation.

---

## 1. Design Philosophy: Firmware-First Runtime ↔ Decoupled UI

ViewKiln inverts the traditional embedded GUI workflow (where UI tools emit C code that must be compiled into firmware):

```mermaid
flowchart LR
  subgraph FW["1. Firmware Project (ESP-IDF / NuttX / Rust Embassy)"]
    BSP["Board BSP<br/>display + touch"] --> HOST["ViewKiln OS Host Runtime<br/>4 Pluggable Ports"]
    CAPS["Hardware Capabilities<br/>motor.move / wifi.enable"] --> HOST
    STORE["Persistence Port<br/>Partition / FS / None"] --> HOST
    TRANS["Transport Port<br/>USB / UART / Wi-Fi / Custom"] --> HOST
  end

  subgraph TOOL["2. UI Project (vk / Vue 3 / React + Studio / Agent)"]
    CLI["vk device info / push / export"]
    COMP["vk-compiler<br/>Budget Gate + Capability Check"]
    UI["App.vk / .tsx / .vue<br/>Zero Magic Numbers"]
  end

  HOST <-->|"VKDP1 over Active Transport<br/>INFO / PUSH_RAM / PUSH_PERSIST / LOG"| CLI
  CLI -->|"vk.device.json + vk-env.d.ts"| UI
  UI --> COMP -->|"app.vkp"| CLI
```

### The 3-Step Developer Workflow
1. **Firmware Boot & Capability Exposure**:
   - The embedded engineer boots the ViewKiln Runtime in ~20 lines of host code, registering board display/touch, startup/persistence policy, transport channel, and **named hardware capabilities** (e.g. `"motor.move"`, `"wifi.enable"`).
   - On first boot (even with no UI installed yet), the screen displays a built-in **Boot Splash / Status Screen** (or user-provided custom splash `.vkp`) showing resolution, transport readiness, and RAM budget — instant hardware verification.
2. **UI Authoring, Live Device Sync & Debugging**:
   - The UI engineer (or Studio / AI Agent) runs `vk device info --out <dir>` over the board's active transport (`USB-JTAG` / `UART` / `Wi-Fi`) to save the portable **Device Manifest** (`vk.device.json` + `vk-env.d.ts`).
   - `vk-compiler` enforces real hardware Flash/RAM budget gates at compile time and resolves all screen names, node IDs, slots, and capability names into strongly-typed symbols (**zero magic numbers**).
   - During iteration, `vk device push` streams `.vkp` frames into RAM (`< 300 ms`) while receiving real-time FPS and event logs over the same transport.
3. **One-Command Solidification or Artifact Export**:
   - If the Runtime configured a persistence backend (`PARTITION` or `FILESYSTEM`), `vk device push --persist` performs a **two-phase fail-closed commit** (verify in RAM first → write to Flash/FS with CRC32 header).
   - For fixed firmware, use `vk build --format c` and the Runtime SDK. Board and storage settings belong to the Host.

---

## 2. Three-Layer Hardware Boundary

| Layer | Responsibility | Dependency Rule | Location |
|---|---|---|---|
| **1. Acceleration Backend** | Pixel rasterization (`vk_draw_ops_t`: `fill`, `blit_a8`, `blit_rgba`) | **OS-independent, board-independent** (CPU ISA / SIMD / GFX lib only) | `runtime/backends/{software, arm2d, esp32s3_pie, wasm}/` |
| **2. OS Host Runtime** | Task/thread loop, monotonic clock, DMA flush (`esp_async_memcpy`), `VKDP1` control plane, partition/FS storage | **Board-independent, OS-specific** | `runtime/hosts/{esp32, nuttx, native, wasm}/` |
| **3. Board BSP** | GPIO pins, LCD timing, backlight IC, touch IC, `sdkconfig` / pinmux | **PCB-specific**, zero UI/graphics logic | `runtime/hosts/<os>/boards/<board>/` |

---

## 3. The 4 Pluggable Runtime Ports

Every OS Host Runtime (`vk_esp32_host`, NuttX `vk_runtime`, future Rust `vk-embassy-host`) exposes the same 4 orthogonal ports using `{ ops, self }` handles:

### 3.1 Display Port (`display`)
Minimal contract provided by the Board BSP:
- `width`, `height`, `color_format` (default `RGB565`)
- `fb` (framebuffer pointer or tile present callback)
- `wait_vsync()` (optional; `NULL` = immediate)
- `touch_read(&x, &y)` (optional; `NULL` = non-touch)

### 3.2 Transport Port (`transport`)
Selects how the host communicates with `vk` CLI / Studio (feeds ViewKiln's transport-agnostic `vk_hmr_t`):
- `NONE`: Production disabled — zero RX task, zero RX buffer RAM.
- `USB_JTAG`: Native USB-Serial-JTAG / USB CDC-ACM (default on ESP32-S3 & CCM4211).
- `UART`: Configurable `uart_port` + `baud_rate`.
- `CUSTOM`: User-supplied `{ read(self, buf, max, timeout_ms), write(self, buf, len) }` for Wi-Fi TCP, BLE GATT, CAN-FD, SPI, etc.

### 3.3 Startup & Persistence Port (`startup`)
Defines where the initial UI bundle comes from and how `PUSH_PERSIST` solidifies new bundles:
- `EMBEDDED` (default): Zero-copy mount of compiled-in `fallback_bundle` (`.rodata`).
- `PARTITION`: Mount from named Flash data partition (e.g. `"ui_a"`).
  - On-flash envelope format **`VKPF`** (16-byte header, little-endian):
    ```c
    typedef struct {
        uint32_t magic;      /* 0x46504B56u = "VKPF" */
        uint32_t version;    /* 1u */
        uint32_t payload_sz; /* bytes of raw .vkp / .uib */
        uint32_t crc32;      /* IEEE CRC32 over payload[0..payload_sz) */
    } vk_persist_header_t;
    ```
  - When the partition cannot be read or mounted the ESP32 Host tries the embedded fallback, then the splash. A single partition cannot guarantee offline rollback after an interrupted erase.
  - A persistent push checks binding and first presentation in RAM before calling the storage port. Saving and boot-time selection are platform responsibilities.
- `WAIT_TRANSPORT`: Boots with built-in splash (or blank screen) and waits for the first `PUSH_RAM` / `PUSH_PERSIST` bundle.
- `CUSTOM`: User-supplied `{ load(self, dst, cap, &out_size), save(self, src, size) }` for LittleFS, SPIFFS, SD card, or external NOR Flash.
- The ESP32 Host accepts application bytes. Product authentication and recovery are the responsibility of the installer.

### 3.4 Declarative Hardware Capability Port (`caps`)
Replaces magic signal numbers with self-describing named capabilities:
```c
typedef enum {
    VK_CAP_ARG_NONE = 0,
    VK_CAP_ARG_BOOL = 1,
    VK_CAP_ARG_I32  = 2,
} vk_cap_arg_t;

typedef struct {
    const char  *name;        /* e.g. "motor.move", "wifi.enable", "theme.toggle" */
    vk_cap_arg_t arg_type;
    const char  *description; /* Optional human/Agent-readable hint */
    void       (*handler)(vk_app_t *app, int32_t value, void *user);
} vk_host_cap_t;
```
- **Signal ID Derivation**: Every capability name hashes deterministically via **FNV-1a 32-bit** (`offset=2166136261u, prime=16777619u`).
- At runtime, `on_signal(signal_id, value)` matches `signal_id` against the hashed capability table in O(K) with **zero string comparisons on the hot path**!
- In `VK_DEV_MODE=1`, the `INFO` command serializes `caps[]` directly into the Device Manifest JSON so `vk-cli`, Studio, and AI Agents discover all firmware hardware APIs automatically.

---

## 4. Bidirectional Control Protocol (`VKDP1`)

The portable Host accepts split and coalesced control lines. Send `VK_INFO\n` for each query. A bare seven-byte query remains valid on the portable Host. Send one HMR frame at a time and wait for its acknowledgement before starting another. Every payload byte, including `0x04`, is data until the declared length has been consumed. Send exit only to an idle foreground Host you own.

On disconnect, serialize `vk_host_cancel_rx` with input, service and presentation. It discards partial input and keeps a pending presentation or live application. It cannot undo writes into the only receive slot. Partial input also expires after more than 2,000 ms of inactivity in the portable Host. The ESP-IDF receiver uses its own 600 ms idle limit. Neither timer releases a console, grants access to a business channel or authorizes a new connection. Firmware controls those operations.

`VKDP1` is strictly backward-compatible with `HMR1` (`0x48 0x4D 0x52 0x31`):

| Direction | Wire Frame | Semantics | Response |
|---|---|---|---|
| PC → MCU | `VK_INFO\n` | Query live Device Manifest (only in `VK_DEV_MODE=1`) | Single-line JSON `{...}\n` |
| PC → MCU | HMR1, kind 0 | Replace RAM preview | ESP32 replies with VK_HMR_OK or VK_HMR_ERR_* and a newline. Portable Host uses two binary words described below. |
| PC → MCU | HMR1, kind 1 | Present, then save | VK_PERSIST_OK, VK_PERSIST_UNSUPPORTED or an explicit error. A mount or binding rejection can also use an HMR error. |
| PC → MCU | `VK_TELEM_ON\n` / `VK_TELEM_OFF\n` | Toggle live FPS & event log stream over transport | `VK_OK\n` |

### Replacement and buffer ownership

Use the [16-byte frame definition](VERSIONING.md) for both operations. Legacy HMR2 is accepted on input. Send one frame at a time and wait for its final reply. The optional VKDP1 field `rxSlots` counts independent package buffers, each sized by `maxBundleBytes`. It does not count workspaces, framebuffers or Flash partitions. Omission means unknown.

1. Runtime borrows the mounted package. Keep it readable and unchanged until the session and its data bindings are closed. The Host owns transport, memory selection and recovery.
2. For a single buffer, a partial header does not stop the app. Retire bindings and the app before the first payload write. A failed transfer after this point leaves a responsive loader. Resend a known-good package to restart. Unsupported persist requests are drained without overwriting the current package.
3. A second buffer is optional. Supply a disjoint `spare_buf` in `vk_host_config_t`. A failed transfer leaves the live image untouched. Validate the received bytes and measure the workspace before replacing the live session. Reuse the arena, releasing it before growth. Only commit the new buffer after successful binding, first presentation and any requested save. If activation fails after teardown, attempt to mount the previous bytes again. This restarts transient state. If recovery also fails, the Host remains available for another upload.
4. The portable Host reports a little-endian 32-bit bind result for a RAM push. Zero means bound. A subsequent `0x5a000000` confirms first presentation. A nonzero bind status or failed diagnostic rejects the push. Call `vk_host_account_frame` on the first submission, including a nonzero status on failure. An unconfirmed upload blocks another replacement. A successful persistent push returns one text confirmation after the storage callback succeeds.
5. The ESP32 UI task owns activation. The receiver hands off one completed frame and waits for the UI task before writing again. First presentation means a completed Host submission, without an optical panel check. External assets are updated independently of the package. Cross-asset rollback, application state migration and power-loss recovery are outside this contract.

### Native development client

The Rust `vk_cli::device::DeviceSession` owns one transport and routes ordinary
lines (including logs, telemetry and setting feedback) to a caller-supplied
`on_line` callback. Use `poll` while idle. Its synchronous receive loop also
dispatches lines during query, upload and the two RAM acknowledgement words.
Poll can block for one underlying read interval beyond its requested duration.
The configured read slice is 20 ms on Windows serial and TCP, and 200 ms on
POSIX serial. Query and delivery deadlines are independent of that slice.
Keep these calls off the UI thread. The existing native limit is
4096 bytes per text line. Overlong or incomplete replies cannot confirm a push.

`preview` takes an inline RAM package. An explicit rejection permits one
restore attempt if `rxSlots` is 1 and this connection has a confirmed preview.
`push` performs one deliberate transfer, optionally including external assets
and persistence. A mismatched success, incomplete ACK, timeout or lost stream
invalidates the connection and backup. Reconnection is a single attempt per
call. Scheduling retries, cancelling work and choosing the project belong to
the caller. Call `reset_preview` when switching projects. The CLI retries a
current preview once after an unconfirmed transfer, never a persistent write.

`console` accepts one nonempty text command ending in CR, LF or CRLF.
Embedded controls and commands beginning with `VK_` or `HMR1` are rejected.
Use the typed control and delivery methods for protocol operations. A successful
console write only records transmission. There is no generic device receipt.

The host catalog travels intact as the live build input. Hardware tags can be
derived from declared inputs, properties, commands, collections and events.
An absent catalog is unknown. An explicit empty array exports no entries.
A listed input or operation does not establish that a peripheral is attached,
that a network link is up, or that an action succeeded. No new protocol fields
or MCU allocation are required by the native session.

### Device Manifest JSON (`VK_INFO` response)

A development Host may set `vk_host_device_info_t.boot_id` to a nonzero 32-bit
token that is stable for its lifetime and changes on restart. Zero omits `bootId`.
A token change invalidates preview deduplication even if a USB bridge stays open.
The token provides neither a durable board identity nor authentication. Rebuild C
consumers together with the Host header. The HMR frame and application format are unchanged.

For a fixed arena, set `vk_host_device_info_t.fixed_arena_abi` to the matching
workspace ABI. Both exports then include `workspaceAbi` and `arenaLimitBytes`.
An unqualified `arenaBytes` can be an allocation minimum or a live measurement.
Only the explicit ABI and limit pair supports a hard workspace check.
`maxBundleBytes` describes the configured receive limit (zero means unspecified).

The SDK exporter (`ViewKiln/runtime/hosts/describe`) uses the same C catalog and
formatter without running drivers. `vk device info --out <dir>` saves static
display, catalog and budget fields and retains the project's sampling policy.
The full live reply is printed separately. Keep secrets out of public strings
such as command descriptions. Presence in the catalog grants no authorization.

The CLI queries `VK_INFO` during idle periods (about three seconds), outside the
transfer and acknowledgement window. On reconnect it checks the selected endpoint
and profile and rebuilds current source. Without a token, a silent restart on a
continuously open link can go undetected.
```json
{
  "protocol": "VKDP1",
  "chip": "esp32s3",
  "width": 800,
  "height": 480,
  "colorFormat": "rgb565",
  "arenaBytes": 49152,
  "maxBundleBytes": 262144,
  "rxSlots": 2,
  "startup": "partition",
  "partition": "ui_a",
  "canPersist": true,
  "transport": "usb_jtag",
  "devMode": true,
  "fps": 34,
  "capabilities": [
    {"name": "theme.toggle", "id": 1234567890, "arg": "none", "desc": "Toggle Light/Dark theme"}
  ]
}
```

---

## 5. ESP32 development transport and diagnostics

With HMR enabled the following settings control discovery and telemetry.
For a transport-free build set `CONFIG_VK_ENABLE_HMR=n`. This also disables
the Host log output. Bootloader, SDK and BSP logging are separate.

| Feature | `VK_DEV_MODE=1` | `VK_DEV_MODE=0` |
|---|---|---|
| `VK_INFO` Device Manifest query | Enabled | Stripped at compile time |
| `HMR1` RAM live preview | Controlled by HMR | Controlled by HMR |
| `VK_TELEM_ON` FPS/event stream | Enabled | Stripped |
| `PARTITION` boot + fallback | Enabled | Enabled |

---

## 6. Zero-Magic-Number Codegen Contract

Fixed firmware receives these symbols in `ui_bundle.h`. The normal VKP build also provides `<project>_ids.h` for tooling.

- `UI_WIDTH`, `UI_HEIGHT`
- `UI_SCREEN_<NAME>` (`0u .. N-1u` screen index)
- `UI_NODE_<NAME>` (node UID)
- `UI_SLOT_<NAME>` (dynamic text slot index)
- `UI_SIG_<NAME>` (signal/capability ID)

And `vk device info --out <dir>` generates `vk.device.json` + `vk-env.d.ts` so VK App code, Studio, and AI Agents reference hardware capabilities by name with full compile-time checking.

---

## 7. Production Stripping, Concurrency & Universal Auto-Discovery

1. **Development transport** — Set `CONFIG_VK_ENABLE_HMR=n` on ESP32 to disable the development receiver. The application can still use local device data and commands. Partition boot, trusted installation and power-loss recovery require separate validation. Application build flags do not reconfigure firmware.
2. **Thread & Process Concurrency Model**:
   - The frozen C99 engine is **single-owner** (owned exclusively by the UI task/thread, zero internal OS mutexes, zero globals).
   - Producers publish through the caller-owned device inbox. Properties are sampled on the UI thread. Only development builds can inject simulated touch.
3. **Universal Auto-Discovery (OS / Chip / Transport Agnostic)**:
   - `vk device scan` enumerates serial ports across Windows/Linux/macOS and identifies ViewKiln devices purely via protocol handshake (no hardcoded USB VID/PID lock-in).
   - `vk device info`, `push` and `monitor` accept an explicit serial or TCP endpoint via `--port`. Omit it to scan serial devices. A project file cannot select a connection.
   - Studio Web Serial remembers authorized devices and auto-reconnects silently on hot-plug.

---

## 8. Roadmap & Priority

1. **Multi-OS / Multi-Language Hosts (High)**: NuttX 4-Port Runtime parity (`core/runtime/ports/nuttx/vk_runtime/`) and thin `no_std` Rust Embassy bindings (`viewkiln-sys` + `viewkiln-rt`).
2. **Commercial Features (Medium)**: Compile-time i18n (`locales/*.json` + `t("key")` multi-locale bundle reload) and ESP32 Wi-Fi TCP + mDNS wireless discovery.
3. **Editor Language Server (Optional / Low Priority)**: Single-binary `vk lsp` + lightweight editor extension for `.vk` syntax highlighting and inline diagnostics (deferred until core host & i18n milestones are complete).
