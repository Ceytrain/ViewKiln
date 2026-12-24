# 工程、应用包与固件

[开发指南](../README.md) · [架构](../ARCHITECTURE.md) · [设备能力](../DEVICE-DATA.md)

## 从源码到设备

在电脑上创建一个同时包含 Vue 与 CMake 的工程。

```sh
vk new coffee --ui vue --firmware cmake
vk build --project coffee
vk build --project coffee --format c
```

第一条构建命令生成可由兼容 Host 加载的应用包。第二条把 UI 固定进固件使用的头文件。两条路径共用界面入口，按产品的交付方式选择即可。

| 位置 | 谁维护 | 何时会用到 |
| --- | --- | --- |
| `coffee/viewkiln.json` | CLI 或工程维护者 | 关联 UI、固件、导出目录和可选的目标描述 |
| `coffee/ui/viewkiln.config.json` | 应用开发者 | 定义应用入口、目标尺寸、像素格式及构建参数 |
| `vk.device.json` | 固件团队提供或从设备读取 | 为离线开发声明输入、数据、命令和已知容量。缺失字段仍需核对 |
| `coffee/ui/dist-vk/*.vkp` | `vk build` | 在可加载应用的设备上交付界面、资源和行为 |
| `coffee/firmware/ui_bundle.h` | `vk build --format c` | 在现有 C 或 C++ 工程内编译固定 UI |
| `coffee/firmware/viewkiln/` | 固件工程 | 随创建复制的 SDK 与 Port，升级 CLI 时保留 |

以上路径对应这个新建的配对工程。在已有工程中请以 `viewkiln.json` 和构建输出为准。这里的工作区是项目目录的关联。设备上的[运行内存工作区](../architecture/workspace.md)另有含义。

## 构建目录里还有什么

- `*.workspace.json` 列出面向不同 ABI 的预算。额外计算显示缓存、驱动、栈和系统开销。
- `*_ids.h` 提供符号和规划常量。固定应用的常规交付只需 `ui_bundle.h`，不需要再给板端手动拼合两份头文件。
- `assets.manifest.json` 列出资源标识、来源和存放方式。使用外部资源的工程需要按清单同时交付相应资源，并由 Host 提供访问方式。

## 包内的格式名称

`VKP1` 是应用容器的格式标识。包内可包含 `VKU1` 界面数据、`VKB1` 行为、`VKA2` 动画及 `VKC1` 控件数据。不同项目只需其中一部分。用 `vk inspect path/to/app.vkp` 查看实际包内容。格式细节在 CLI 仓的 `docs/protocol/`，机器读取的声明在 `protocol/schemas/`。

## 接上设备后

先确认开发 Host 已启用并核对设备身份。用 `vk device info --port COM8 --baud 921600 --out board-info` 导出描述，端口和速率换成实际值。比较工程与设备目标后，再决定是否更新工程里的描述。要替换运行中的应用，先确认目标和授权，再连接[实机预览](../WEB-FRONTEND.md#保存后预览)。

[应用需求核对](../architecture/package-requirements.md)解释哪些信息可以直接从 VKP 恢复。固定固件、开发时的临时预览和量产升级各自需要相应的宿主支持。
