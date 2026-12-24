# ViewKiln Interactive Controls Section (`VKC1`) Specification

`VKC1` is an optional zero-copy section inside a `VKP1` bundle (FourCC `"VKC1"`, `0x31434B56`) describing declarative interactive control bindings such as continuous sliders (`RANGE`, Phase A1) and editable text inputs (`TEXT_EDIT`, reserved for Phase A2).

Applications without interactive controls omit `VKC1` completely (0 B Flash, 0 B RAM).

## Binary Layout (Little-Endian, 4-Byte Aligned)

### Header (`vk_ctrl_header_t`, 16 bytes)

| Offset | Type | Field | Description |
| ---: | :--- | :--- | :--- |
| `0` | `uint32_t` | `magic` | `0x31434B56` (`"VKC1"`) |
| `4` | `uint32_t` | `version` | `1` |
| `8` | `uint32_t` | `count` | Number of `vk_ctrl_record_t` records |
| `12` | `uint32_t` | `flags` | Reserved; must be `0` |

Total section byte length MUST satisfy `16 + (uint64_t)count * 40 == size`.

### Record (`vk_ctrl_record_t`, 40 bytes)

| Offset | Type | Field | Description |
| ---: | :--- | :--- | :--- |
| `0` | `uint32_t` | `kind` | `1` = `VK_CTRL_KIND_RANGE`, `2` = `VK_CTRL_KIND_TEXT_EDIT` |
| `4` | `uint32_t` | `flags` | Kind-specific bitmask (`VK_RANGE_FLAG_*`) |
| `8` | `uint32_t` | `track_node` | Primary interactive node index (`< node_count`) |
| `12` | `uint32_t` | `fill_node` | Optional fill bar node index (`0xFFFFFFFF` = none) |
| `16` | `uint32_t` | `thumb_node` | Optional thumb handle node index (`0xFFFFFFFF` = none) |
| `20` | `uint32_t` | `value_slot` | Optional dynamic text/value slot (`0xFFFFFFFF` = unbound) |
| `24` | `int32_t` | `min_val` | Minimum integer value (`RANGE`) |
| `28` | `int32_t` | `max_val` | Maximum integer value (`RANGE`, must satisfy `max_val > min_val`) |
| `32` | `int32_t` | `step` | Step increment (`RANGE`, must satisfy `step >= 1`) |
| `36` | `int32_t` | `init_val` | Initial integer value (`RANGE`, must satisfy `min_val <= init_val <= max_val`) |

### `VK_RANGE_FLAG_*`

- `VK_RANGE_FLAG_VERTICAL` (`1 << 0`): Vertical bottom-to-top progression (`0` = horizontal left-to-right).
- `VK_RANGE_FLAG_INVERTED` (`1 << 1`): Reverses direction (right-to-left when horizontal; top-to-bottom when vertical).

## VKB1 Event Dispatch Convention

When a `RANGE` control's value changes, `vk_app` dispatches to `VKB1` (if mounted) with:

- `event_id = uid | 0x40000000u` (`VK_EVENT_CHANGE(uid)`)
- `payload = new_value` (read inside VKB1 via `PAYLOAD`)
