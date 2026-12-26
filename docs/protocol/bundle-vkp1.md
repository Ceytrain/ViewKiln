# ViewKiln 统一组件包 · VKP1

`VKP1`（`.vkp`）是 ViewKiln 将布局（`VKU1`）、行为字节码（`VKB1`）与声明式动效（`VKA2`）打包为单一文件的只读零拷贝归档格式。宿主或板端仅需一次接收/挂载即可按 FourCC 与名称哈希零拷贝取出全部子产物，无需在运行时分配堆内存。

- 打包用 `vk build --project <dir>`，查看用 `vk inspect <file.vkp>`。参见 VKP1 写入实现。
- 设备端零拷贝加载器：`runtime/include/viewkiln/asset/vk_bundle.h` 与 `runtime/src/asset/vk_bundle.c`。

## 二进制布局

全部多字节字段均为**小端无符号 32 位整数**，设备端逐字节解码，不受 CPU 对齐或结构体填充影响。

### 头部（24 B）

| 偏移 | 大小 | 字段 | 约束 |
|---:|---:|---|---|
| `0` | 4 B | `magic` | ASCII `"VKP1"`（`0x31504B56`） |
| `4` | 4 B | `version` | `1` |
| `8` | 4 B | `header_size` | `24` |
| `12` | 4 B | `total_size` | 全包总字节数（`24 <= total_size <= buffer_size`） |
| `16` | 4 B | `crc32` | 全包 IEEE 802.3 CRC32（计算时本 4 字节按 `0x00` 处理） |
| `20` | 4 B | `entry_count` | 条目数量 |

### 条目表（`entry_count × 20 B`，自偏移 `24` 起）

| 偏移 | 大小 | 字段 | 说明 |
|---:|---:|---|---|
| `0` | 4 B | `fourcc` | 子产物类型标识：`VKU1`（`0x31554B56`）、`VKB1`（`0x31424B56`）、`VKA2`（`0x32414B56`）、`VKC1`（`0x31434B56`） |
| `4` | 4 B | `name_hash` | 条目名称的 32 位 FNV-1a 哈希；匿名/默认条目为 `0` |
| `8` | 4 B | `root_uid` | 可选组件根 `data-id`（用于 `VKB1` 挂载绑定，默认 `0`） |
| `12` | 4 B | `offset` | 载荷在包内的字节偏移（必须 4 字节对齐且 `>= table_end`） |
| `16` | 4 B | `size` | 载荷原始字节数 |

### 载荷区

紧跟条目表（`table_end = 24 + entry_count × 20`）之后，各条目载荷按 4 字节边界对齐存放，条目间及尾部填充字节必须全为 `0`。

## Fail-Closed 校验规则

`vk_component_bundle_validate(data, size)` 在暴露任何子指针前执行全量校验（64 位无溢出算术）：

1. 指针非空且 `size >= 24`，`magic == "VKP1"`、`version == 1`、`header_size == 24`、`24 <= total_size <= size`。
2. `entry_count × 20 <= total_size - 24`（无 32 位溢出）。
3. 每条条目满足 `(offset & 3) == 0`、`offset >= table_end`、`offset + size <= total_size`。
4. 任意两条条目区间 `[offset, offset + size)` 互不重叠；`table_end` 至首条目之间、相邻条目之间以及末条目至 `total_size` 之间的全部填充字节均为 `0`。
5. 复用 GUI 核心只读 Flash 查表 `vk_gui_crc32_update()`（零 `.bss`）校验全包 CRC32 与 `stored_crc` 一致。

## 同一应用中的可选计算和绘制

连续图形在 VKU 与 VKB 之外同时携带 `VGC1`、`VGS1`、`VGT1`、`VGI1`，分别描述数值块、场景、拓扑和图片。四段均为匿名段，内部版本字为 1。缺段、重名或错误的根绑定会导致应用装载失败。仍可包含 VKA 动画和 VKC 控件。普通事件表和私有回调共用 VKB，外部只能按公开事件入口派发。固件须声明相应执行能力。

## 设备端零拷贝接口

- `vk_component_bundle_validate(data, size)`：校验整包完整性。
- `vk_component_bundle_count(data, size)`：返回校验通过后的条目数（失败返回 `0`）。
- `vk_component_bundle_at(data, size, index, &out)`：按索引零拷贝读取 `vk_component_bundle_entry_t`。
- `vk_component_bundle_find(data, size, fourcc, name, &out)`：按 FourCC 与名称（`NULL` 或 `""` 匹配 `name_hash == 0`，否则匹配 FNV-1a 哈希）零拷贝定位载荷指针 `out.bytes`。

子产物仍分别遵循 [.uib 布局格式](blob-v0.4.md)、[VKB1 行为 ABI](behavior-vkb1.md) 与 [CSS 动画轨道（VKA2）](css-motion.md)。
