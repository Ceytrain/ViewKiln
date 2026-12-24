# ViewKiln Unified Asset Architecture (`UNIFIED_ASSETS`)

## 1. Core Principles
1. **UI/UX/Logic vs. Assets Decoupling**:
   - Layout, styles, and TypeScript behavior live in a lightweight `.vkp` bundle for millisecond-level Hot Module Reload (HMR).
   - Project assets (images, fonts, icons, short motions) are managed independently with content-hash (SHA-256) diffing and local persistence; a single-file `--inline-assets` mode remains supported for ultra-minimal firmware.
2. **Three Explicit Resource Sources** (no implicit size-threshold guessing):
   - **APP Assets (`./assets/...` or ES `import`)**: Managed by the VK App project; compiled/transcoded per target hardware, updated incrementally via HMR and persisted on device.
   - **Local Assets (`local://...`)**: Pre-existing device filesystem resources (SD card FATFS, LittleFS, external SPI Flash), never bundled by the compiler.
   - **Network Assets (`https://...` / `net://...`)**: Asynchronously fetched on network-capable targets (e.g., ESP32-S3 Wi-Fi) with optional local caching; compiled out to zero bytes on offline MCUs.
3. **Unified Runtime Abstraction (Strict 4-Port Model)**:
   - `core/runtime/` stays zero-heap, zero-OS, zero-FS, and zero-network.
   - All three sources route through a unified `vk_resource_provider_t` under **Port 3 (Startup / Storage)**; dynamic frame updates (gallery photos, MJPEG/camera video frames) share `vk_app_set_image()`, while business file/media commands use **Port 4 (Capabilities)**.

## 2. Four Orthogonal Dimensions
1. **Project Categories (7)**: `image`, `vector`, `motion`, `font`, `audio`, `video`, `data`.
2. **Resource Sources (3)**: `app`, `local`, `net`.
3. **Engine Binary ABI (`vk_gui_asset_t`, 36 bytes, 100% backward compatible)**:
   - `type`: `0=MASK`, `1=IMAGE`, `2=FONT`, `3=NINEPATCH`, `4=NINEPATCH_RING`, `5=GRADIENT`, `6=SPRITE_SEQ`.
   - `flags & 0x0F` (`VK_GUI_ASSET_FMT_MASK`):
     - `IMAGE`: `0=BGRA8888` (legacy default), `1=RGB565`, `2=RGB565A8`, `3=INDEXED8`, `4=INDEXED4`, `5=JPEG` (reserved), `6=PNG` (reserved), `7=QOI` (reserved).
     - `MASK` / `FONT`: `0=A8` (legacy default), `1=A4`, `2=A1`.
   - `flags & (1<<4)` (`VK_GUI_ASSET_FLAG_EXTERNAL`): `0=inline in .vkp`, `1=external storage reference`.
   - `flags & (1<<5)` (`VK_GUI_ASSET_FLAG_PREMULTIPLIED`): premultiplied alpha hint.
4. **Deterministic Asset Identity**:
   - Every managed asset receives a deterministic 32-bit **FNV-1a** ID from its normalized relative path, listed in `assets.manifest.json` when built with external resources.

## 3. Target Hardware Encoding Defaults (`format="auto"`)
- Monochrome image / monochrome SVG → `MASK` (`A8`).
- Opaque color image on `rgb565` targets (ESP32-S3, MH22D3, CCM4211) → `IMAGE` + `RGB565` (50% smaller than `BGRA8888`, zero conversion on blit).
- Alpha color image on `rgb565` targets → `IMAGE` + `RGB565A8` (25% smaller than `BGRA8888`, native 565+A8 blend; `aux_off` points to contiguous `w*h` A8 plane inside payload).
- Non-`rgb565` targets (`xrgb8888` / `rgb888`) → `IMAGE` + `BGRA8888`.
- Explicit override supported via `format="rgb565|rgb565a8|bgra8888|a8"`.
