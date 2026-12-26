# 从 Web 工程到屏幕

[设计原则](TOOLCHAIN.md) · [总图](architecture/ViewKiln.pdf) · [English](guides/overview.md)

以修改设备设定值为例。开发者在前端定义控件、事件和状态。编译器提取可执行的行为、布局与资源，CLI 生成应用包。运行时处理触摸和状态变化，通过固件注册的能力发出命令。设备回传实际读数后，界面更新相关区域。

| 层 | 职责 | 实现 |
| --- | --- | --- |
| CLI | 工程、构建、预览与设备会话 | [使用指南](usage.md) |
| Compiler | 前端语义、计算依赖、布局与资源规划 | [支持范围](WEB-FRONTEND.md) |
| Protocol | 描述二进制数据与设备接口 | [数据契约](protocol/README.md) |
| Runtime | 加载与校验、事件、计时、状态和绘制 | [runtime/src](https://github.com/Ceytrain/ViewKiln-Runtime/tree/main/src) |
| Host | 提供输入、时钟、存储与显示调度 | [runtime/hosts](https://github.com/Ceytrain/ViewKiln-Runtime/tree/main/hosts) |
| Backend | 执行通用绘制操作，按能力加速 | [runtime/backends](https://github.com/Ceytrain/ViewKiln-Runtime/tree/main/backends) |
| Device | 对接平台驱动，注册应用可用的服务 | [runtime/ports](https://github.com/Ceytrain/ViewKiln-Runtime/tree/main/ports) |

## 四个核心职责

| 职责 | 设定值变化时发生什么 |
| --- | --- |
| Data · 数据 | 记录控件、范围、当前值、设备绑定和显示资源。 |
| Computation · 计算 | 编译器解析输入到输出的依赖，预先求解常量，按需保留插值、关键帧、布局规则或数值运算。 |
| Scheduling · 调度 | 同一个 `vk_app` 接收触摸与时间，更新需要变化的输出。相同区间可复用进度和缓动，属性仍能独立中断。 |
| Rendering · 绘制 | 旧位置与新位置标记为脏区。Runtime 按层序合成，Backend 绘制，Host 决定分块、显示页和提交。 |

四个职责贯穿上表各层。普通固件可关闭连续绘制能力。启用后，控件和连续图形共用一个应用包、工作区规划、输入归属与退出流程。详见[应用执行](../runtime/docs/workspace.md)和[可选连续图形](../runtime/docs/graph.md)。已发行工具的功能以对应版本为准。

## 工程入口

CLI 的工程模块向命令行和本地编辑器提供同一套创建与解析规则。独立 UI 保留 `viewkiln.config.json`。跨工程协作时可在共同根目录添加 [`viewkiln.json`](../docs/usage.md#workspace-contract)，关联 UI、固件、固定应用头文件的输出目录和可选设备描述。它不参与设备端内存分配，也不写入 VKP。

固件工程保留原生构建入口和 SDK 快照。模板与 Demo 由 CLI 分开管理。更新工具时不替换用户已有的 SDK、依赖锁或板级配置。设备能力、显示参数与预算仍由设备描述和构建目标决定。

## 编译与加载

[前端边界](WEB-FRONTEND.md)说明哪些行为可交付。[视口规则](architecture/viewport.md)描述布局随屏幕变化的方式。检查[应用需求](architecture/package-requirements.md)后，依据[内存规划](architecture/workspace.md)和[存储方式](architecture/memory-supply.md)准备工作区。固件决定可用的设备能力和访问权限。

## 执行与退出

[应用生效](architecture/app-activation.md)后，Host 送入真实事件和时间。Runtime 更新状态并标记脏区，Backend 负责绘制，Host 负责传输完成和换页。多缓冲设备要维护每页的内容一致性。分块设备可以按需启用[帧规划](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/docs/hosts.md#optional-synchronous-rectangle-rendering)。

[计时](architecture/runtime-timers.md) · [生命周期](architecture/timer-effects.md) · [异步任务](architecture/async-execution.md) · [流式 JSON](architecture/json-stream.md) · [设备数据](DEVICE-DATA.md)
