# ViewKiln Binary & Protocol Versioning Standard (`VERSIONING`)

Use logical names in code and guides. The [protocol registry](../../protocol/schemas/formats.json) maps each name to its wire identifier. Compatibility checks must also consider used operations and available memory.

## 1. Four-Way Separation Principle

Every ViewKiln artifact and protocol strictly separates four concerns:

1. **Public Concept Name (no version digits)**: `VKP`, `VKU`, `VKB`, `VKA`, `VKC`, `VKR`, `HMR`, `VKDP`.
2. **File Extension (no version digits)**:
   - `.vk` — ViewKiln unified UI source (or transpiled intermediate from `.tsx` / `.vue`).
   - `.vkp` — ViewKiln Package (unified app bundle: UI + behavior + motion + controls).
   - `.vkr` — ViewKiln Resource (compiled target-native external pixel/media blob).
   - `.json` — Structured manifests (`viewkiln.config.json`, `assets.manifest.json`, `vk.device.json`).
3. **Binary Magic (4-byte FourCC = Identity, frozen)**:
   - Identifies the container/record type only. Never encodes minor versions or command opcodes.
   - Existing frozen FourCC constants (`VKP1`, `VKU1`, `VKB1`, `VKA2`, `VKC1`, `HMR1`) remain permanent for 100% backward compatibility with deployed devices, WASM runtimes, and golden tests.
   - **Hard rule**: No new digit-incremented magics (`VKU2`, `VKB2`, `VKA3`, `HMR2`, `HMR3`, `HMR4`, …) may be introduced. All forward evolution uses internal `version`, `kind`, and `flags` fields.
4. **Internal Version, Kind & Flags**:
   - **Binary payloads** carry an explicit internal `version` field (and `flags` / `kind` bitfields).
   - **JSON manifests** carry an integer root field `"schemaVersion"`.

## 2. Format & Protocol Registry

| Concept | File Ext | Frozen FourCC | Internal Version / Kind Layout | Backward-Compatible Evolution Rule |
| :--- | :--- | :--- | :--- | :--- |
| **VKP** (Package) | `.vkp` | `VKP1` | `u32 version` (`1`) | Add new section FourCC entries; unknown optional sections are skippable. |
| **VKU** (UI Tree) | *(in `.vkp`)* | `VKU1` | `u32 version` (`major<<16 \| minor`, `0.4` or `1.0` for [aligned reflow](blob-v0.4.md#局部重排与对齐)) | Extend via `flags` (`NODE_FLAG_*`, `ASSET_FMT_MASK`, `ASSET_FLAG_*`) and reserved fields. |
| **VKB** (Behavior) | *(in `.vkp`)* | `VKB1` | Schema-gated (`protocol/schemas/vkb.json`) | Add effects via `OP_EFFECT` IDs; widen limits backward-compatibly. |
| **VKA** (Motion) | *(in `.vkp`)* | `VKA2` | Property-ID driven (`protocol/schemas/property.json`) | Add properties via `protocol/schemas/property.json` IDs without changing header. |
| **VKC** (Controls) | *(in `.vkp`)* | `VKC1` | `u32 version` (`1`) + `u32 kind` + `u32 flags` | Add new `VK_CTRL_KIND_*` values and per-kind `flags`. |
| **VKR** (Resource) | `.vkr` | *(raw blob)* | Described by `VKU` asset `type × flags` + `assets.manifest.json` | Add pixel formats in `VK_GUI_ASSET_FMT_MASK` (`flags & 0x0F`). |
| **HMR** (Live Frame) | *(wire)* | `HMR1` | `u16 version` (`1`, low 16b) \| `u16 kind` (high 16b) | Add new `vk_hmr_kind_t` values (`0=RAM_VKP`, `1=PERSIST_VKP`, `2=EXT_ASSET`). |
| **Manifests** | `.json` | N/A | `"schemaVersion": 1` | Additive fields keep `schemaVersion`; breaking changes increment integer. |

## 3. Unified HMR Wire Frame Layout (16-Byte Header)

```text
Offset  Size  Field
0       4     magic      = "HMR1" (0x31524D48, frozen wire identity)
4       2     version    = 1      (u16 little-endian)
6       2     kind       = 0      (u16 little-endian: vk_hmr_kind_t)
8       4     total_size = N      (body bytes)
12      4     crc32      = CRC32(body[0..N])
16      N     body
```

- `kind = 0` (`VK_HMR_KIND_RAM_VKP`): `version=1, kind=0` encodes as `0x00000001` in bytes `4..8`, **byte-for-byte identical** to legacy `HMR1` frames.
- `kind = 1` (`VK_HMR_KIND_PERSIST_VKP`): RAM mount + fail-closed persist to flash partition (replaces legacy `HMR2`; receivers still silently accept legacy `"HMR2"` frames for backward compatibility).
- `kind = 2` (`VK_HMR_KIND_EXT_ASSET`): External resource push (`body = [asset_id:u32][asset_flags:u32][payload]`).
