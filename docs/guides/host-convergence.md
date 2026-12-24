# 宿主接入与移植

[架构](../ARCHITECTURE.md)

目标是让已有显示驱动的板子先独立出图。固定固件直接挂载只读包，调用方持有工作区和像素缓冲。主循环传入毫秒时间。初始化、线程、休眠、外设和业务权限由宿主掌握。引擎保持 C99，无堆、无后台任务、无平台 SDK。禁止按芯片或组件增加分支。

## 七项约定与验收

| 工作 | 分工 | 需要的证据 |
|---|---|---|
| 生命周期 | 统一推进应用时钟，设备采样与开发维护各自独立，保留可组合的低层入口，删除未发布的控件队列 | 每轮一次，换包解绑，输入与命令无重复 |
| 最小接入 | 静态工作区、随固件提供的包、像素输出与时间 | 无 OS 的目标镜像实际执行，核查链接符号 |
| 显示与内存 | 后端画图，板级提交。复用软件绘制、内存计划与分块提交 | 整帧、分块和延迟完成结果一致，失败不提前复用缓冲 |
| 数据 | 按来源分组采样，线程间只交接数据，保留同步调用 | 同源只读一次，跨线程顺序、队满、回绕、旧事件隔离 |
| 开发功能 | 热更新、诊断、传输不参与离线启动 | 比较裁剪后符号与开发入口回归 |
| 现有平台 | 复用公共执行路径，保留平台驱动、已有用户回调与硬件加速 | 分清正式入口和独立测试程序，两板验证，恢复原程序 |
| 离线规划 | 复用共享编译器的目录、内存计划和生成头文件 | 同源工程两种框架与 CLI/WASM 一致，目标实际大小另行核对 |

物理输入可选，继续走标准输入通路。数据、外置资源、同步钩子、异步送屏、硬件算子和联调各自启用。项目明确依赖的能力缺失时必须报错。不能让用户为显示按钮注册设备能力，也不能要求平台提供完整线程、锁、文件系统或网络抽象。

## 拿到新板先怎样出图

先由应用作者按屏幕尺寸生成一次离线包。固件工程师收到 `ui_bundle.h` 和 Runtime SDK就能接入，不需要在 Keil 工程里运行 Node、CLI 或脚本。

```sh
vk new panel --template vue
vk build --project panel --format c -o firmware/ui
```

默认 `vk build` 生成 VKP 及工具报告。固定固件使用上面的命令，只交付 `firmware/ui/ui_bundle.h`。省略 `-o` 时，联合工程使用 `viewkiln.json` 关联的固件输出目录，独立 UI 使用应用输出目录。C 交付使用内联资源，每个目录放一种语言。ESP-IDF 直接接入 [SDK 组件](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/docs/esp-idf.md)，板卡和分区由固件工程选择。

1. 依照 [Runtime SDK](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/README.md) 接入。Keil 加入 SDK 根、include、ports/generic、应用头文件目录，编译清单中的 modules、软件后端和通用 Port 的 vk_board_app.c。CMake 直接链接 `viewkiln_generic`。
2. 在自己的驱动文件里包含 [vk_board_app.h](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/ports/generic/vk_board_app.h)。实现同步送屏，调用初始化，再从同一个主循环或 UI 任务投递触摸并传入单调毫秒时间。下面的 `panel_write` 和触摸采样由 BSP 提供。

```c
#include "vk_board_app.h"

bool vk_board_present(const uint16_t *pixels, uint16_t width, uint16_t y, uint16_t rows)
{
    return panel_write(y, width, rows, pixels);
}

bool start_ui(void) { return vk_board_ui_init(); }
bool poll_ui(uint32_t ms, bool changed, bool down, int32_t x, int32_t y)
{
    if (changed) vk_board_ui_touch(down, x, y, ms);
    return vk_board_ui_tick(ms);
}
```

3. 初始化成功时已交付首帧。屏幕回调返回前必须完成发送或复制数据。初始化失败会释放本次挂载，可以重试。运行中提交失败会保留重绘请求，检查返回值并在下轮重试。退出时调用 `vk_board_ui_close()`。触摸坐标使用 UI 像素，按下、移动、释放都由宿主传入。应用发信号时实现 `vk_board_signal`，业务执行和权限留在宿主。
4. 更新 UI 时只替换 `ui_bundle.h` 并重编固件。如果复制保留旧时间戳，强制干净重建。从旧导出迁移时先保存驱动改动，移除旧接入源文件和 `ui_ids.h` 引用。SDK 通用 Port 负责唯一定义 `VK_UI_BUNDLE_IMPLEMENTATION`，业务文件直接包含 `ui_bundle.h` 即可使用符号。

### 预算与扩展

导出包和工作区显式按 8 字节对齐，像素用 `uint16_t`。直接使用 [vk_port](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_port.h) 时包地址至少对齐到 4 字节，工作区 8 字节，RGB565 2 字节，各区域互不重叠。工作区按 `ui_bundle.h` 的 ABI 字节数静态分配，像素默认为一整行，大小为 `2 × UI_WIDTH × VK_BOARD_TILE_ROWS`。增大行数可减少每帧的提交次数。Host 实例、栈、驱动和数据池另计。未知 ABI 请用目标上的 `vk_app_measure_ram` 核对，必要时定义 `VK_BOARD_ARENA_BYTES`。在目标上检查链接映射和实际启动。

固件固定一个应用时，CMake 可在 `add_subdirectory(runtime)` 前把 `VK_FIXED_IDS` 设为 `ui_bundle.h` 的绝对路径，按包裁剪 VM、序列、设备模块和开发传输。现场换包应使用通用构建、适配的 Host 和覆盖候选包的预算。通用 Port 复用 [vk_port](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_port.h)，有变化时重绘全部分块，空闲不送屏。直接扫描、异步 DMA、额外图层暂存、数据绑定、异步服务或外置资源请配置自己的 Host。可选内存池计划由 `VK_UI_BUNDLE_MEMORY_PLAN` 引入。外置资源交付使用 VKP 配套 VKR。

| 需要什么 | 接入什么 | 可省略什么 |
|---|---|---|
| RAM | 默认借用 8 字节对齐的连续工作区。也能只在打开时用成对的 `alloc/free` 取得工作区 | 静态方式无需分配器。像素、配置、包和数据池的有效期覆盖会话 |
| DMA 或异构 RAM | [池绑定](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_memory_plan.h)给出可用区域，`present` 返回 `VK_HOST_QUEUED` 前必须提供 `wait`，完成时归还缓冲，即使报错也要先排空 | 同步提交无需等待或第二块缓冲。宿主负责 DMA 可达性与缓存一致性 |
| 算子加速 | [已有绘制分发](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_draw_dispatch.h)按算子注册提供方，拒绝接单可走软件，部分执行失败必须放弃该块 | 仅有 LCD 驱动时使用内置软件实现 |
| 触摸或按键 | 在 UI 上下文传入 `vk_app_input`，需要目录许可时走 `vk_device_session_input` | 物理输入不要再进业务事件队列 |
| 属性、集合、命令 | 提供模块目录和绑定池，挂载后打开数据端口。命令回调转发给 `vk_device_session_signal` 或现有平台网桥，二选一 | 单纯显示不创建会话。仅同步事件无需队列 |
| 开发联调 | `vk_host_feed` 负责调试协议，`vk_host_service` 负责超时与统计。写入持久化需要宿主明确提供存储 | 固件直启不需要串口、文件系统、Studio、OS 或网络 |

## 屏幕保留什么内容

先看现有显示驱动。下列选择只改固件接入，同一份 VKP 保持不变。

| 驱动提供的保证 | SDK 接法 | 像素内存 |
|---|---|---|
| 每次需要完整图像或无法确认保留范围 | 保持 [vk_port](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_port.h) 默认配置 | 一个行块起步，无 present 回调时需一整页 |
| 有 GRAM，能写任意行带并保留其他行 | 设置 `retained_rows=true`，沿用 present | 一个行块，有异步 DMA 时可给 second 和 wait |
| 连续扫描两页，驱动能确认旧页释放 | 使用 [vk_pages.h](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_pages.h) 或 [ESP32 Host](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/components/vk_esp32_host/README.md) | 两页紧密排列的 RGB565，额外工作区可为零 |

**行块传输**。宽度 W、每块 N 行需要 2 × W × N 字节。320 像素宽时，单块 4 行占 2,560 B，双块共 5,120 B。用现有计划的 tile 和 second 即可。首屏、全量失效和传输失败后的重试都会整屏重画。其余帧仅重画与脏区相交的整行块。驱动返回 QUEUED 后必须在 wait 返回前解除对源块的占用，包括报错路径。没有可靠的异步完成信号就同步发送。面板掉电、复位或被别的任务改写后，调用 `vk_gui_repaint_all(&port.app.gui)` 并主动执行 `vk_port_present(&port)`。分块更新能否避免撕裂还取决于控制器的扫描与同步能力。

**连续扫描**。只在两页严格轮换、提交后允许只读源页且驱动维护缓存一致性时使用。提供尺寸相同、互不重叠、按 2 字节对齐的 front 和 back，以及独占的 4 字节对齐工作区。工作区可复用闲置的绘制块，切勿与正在使用的 DMA、图层或应用内存重叠。驱动与工作区的寿命覆盖整个显示会话。

1. 在 UI 上下文调用 `vk_host_pages_init`。submit 接受页面后，两个页面都禁止写。只有明确拒收才能返回 false。wait 返回 true 必须保证新页生效且旧页已释放。ready 可省略，它只负责提示停止提前绘制。
2. 应用 prepare 后调用 `vk_host_pages_present` 绘制首屏，再调用 `vk_host_pages_drain`。两者成功后才 activate。替换应用前也先 drain，新应用首屏显式全量失效。驱动单独画启动页时先 drain，再向 back 写完整图像，submit 后 drain。
3. 每次 `vk_app_step` 后都把 step.dirty 交给 present，包括空闲帧。应用状态由同一个 UI 上下文更新。绘制回调使用 `vk_app_render_region`，local 为真时目标从矩形左上角开始，行宽为矩形宽度。其余情况目标为整页。裁剪、透明背景、操作顺序和颜色格式须一致。回调返回前完成所有像素写入并解除临时目标绑定。
4. 已提交帧的脏区快照只占实际可见条数 × sizeof(vk_gui_rect_t)，上界取应用的 repaint_capacity。空间不足时整页同步。剩余空间仅提前绘制放得下的完整矩形，换页确认后先修复旧页，再写入本帧结果。只允许一个在途帧。
5. 返回失败时重试完整绘制。wait 失败会隔离两页，后续仅允许 recover 在驱动完全停用旧请求、清除过期通知后归还原两页之一。没有恢复回调时须由产品重新初始化显示系统，禁止靠延时猜测可写页。移植时把这种故障接入产品的健康检查。

## 主循环与平台迁移

**计时器接入变化**　固定轮询沿用现有入口。使用 `vk_app_step` 并可能无限等待输入的 Host，休眠前还要用 `vk_app_timer_wait(app, &delay_ms)` 核对下一次唤醒。`active` 表示连续推进需求，单纯等待计时器时可以为假。`dirty` 决定是否绘制，成功提交后清除。旧 `vk_app_tick` 仍将待触发计时器计入返回值。见[示例与移植边界](../architecture/runtime-timers.md#移植者需要关心什么)。

```mermaid
flowchart LR
    IO["物理输入"] --> APP["vk_app_step 每轮一次"]
    DEV["可选开发通信与维护"] --> APP
    APP --> CLK["应用时钟与动画"]
    CLK --> DATA["可选更新函数"]
    P["业务线程或主循环"] --> Q["可选事件队列"]
    Q --> DATA
    S["属性与集合提供方"] --> DATA
    DATA --> D{"有变化"}
    D -->|有| R["已有后端或 RGB565 分块送屏"]
    D -->|无| H["返回宿主"]
    R --> H
```

- 固定应用使用 `vk_port_step`。自有显示循环使用 `vk_app_step(app, now, update, user)`，读取 `active` 和 `dirty`，自行决定绘制和休眠。更新回调处于 UI 上下文，采样使用刚推进的时间。输入、持久化和设备命令均由显式请求启动。
- **[应用生效与退出](../architecture/app-activation.md)**　使用通用 Host 时，`bind` 只做可撤销的准备，每次首帧都要向 `vk_host_account_frame` 报告成功或失败。通用 `on_mounted` 和 ESP32 的 `on_mount` 延至首帧及可选保存成功后，回调里写入的初值可能在下一帧显示。自管数据端口在启动异步发送者前调用 `vk_data_activate`。先撤销执行资格，再关闭端口并收回旧包和工作区的全部借用。固定应用沿用 `vk_port_open/step/close`。
- `vk_app_tick`、`vk_device_session_tick`、`vk_host_tick` 保留各自独立用法，不能在同一轮叠加。独立组合时分别用 `vk_host_service` 和 `vk_device_session_update`。会话只在帧之间打开或关闭。绑定失败的开发包拒绝确认成功和持久化，需再次提供有效包。
- [NuttX](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/nuttx/vk_runtime/vk_runtime_main.c) 在启动前可用 `vk_nuttx_register_data` 提供目录和数据端口。[ESP32](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/components/vk_esp32_host/vk_esp32_host.c) 在配置中传 `catalog` 和 `data`，两个平台共用 `vk_app_step` 与 `vk_data_update`。平台仍负责自己的驱动、启动和脏区提交。
- **未发布接口调整** 两个平台的 `post_value/text/progress/fn` 系列已经删除。当前量和文字通过属性快照读取，进度由前端计算，离散通知通过登记事件交接。业务函数由业务任务自己执行。开发版 ESP32 的模拟触摸队列仅在开启 HMR、开发模式且选了传输时创建。

## 可选的异步投递与分组采样

[数据端口](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_data_port.h)由调用方清零并持有。先配置 `storage` 及默认 `period_ms`，再调用 `vk_data_open`。配置 `vk_port_config_t.update=vk_data_update`、`app_user=&data` 即可随主循环更新，检查 `data.ok`。也可直接调用 `vk_app_step(app, now, vk_data_update, &data)`。显式绑定的命令需用转发回调传入 `&data.session`。结束时先 `vk_data_close`，再卸载应用。完整例子见双板测试。

在离线 `vk.device.json` 顶层按需添加以下字段。当前取值来自离线策略，板端发现不会自动填写这些周期。

```json
{"samplingMs":{"system.count":20,"system.tasks":100}}
```

编译器检查已登记属性和集合名称，周期范围从 1 至 2147483647 ms。未列出的已用源继承会话周期，事件不参与轮询。编译器按周期和来源 ID 排序，导出 `UI_SAMPLE_RULES`、规则数和组数。用这两个数量初始化 `vk_data_port_t` 的规则和可写组数组。没有配置时沿用单一会话周期。挂载时按 ID 匹配实际绑定顺序，拒绝缺项和重项。首次立即读，超时只读当前一次。历史与显示共用同一属性读数，周期相同的源共用计时。UI 轮询不控制 ADC 的硬件采集频率。

事件可在 UI 上下文同步发布，也可由生产者持有 `vk_inbox_sender` 返回的票据，调用 `vk_sender_post` 投递登记过的 bool 或 i32。多线程必须成对提供 `enter/leave`，单一执行上下文无需锁。一次只消费本轮开始时已有的事件，锁内只交接数据。相同值保留每次发生。队满拒收新项，返回 `VK_POST_FULL` 并累计溢出和峰值，生产者负责重试或保存重要告警。关闭时丢弃未处理项并计数，旧票据不能写入新会话。队列、锁和描述要比所有发送者活得更久。运行中查看队列统计需要相同的同步保护。这里没有实现通用中断安全、可靠消息存储、网络或异步 JS 执行器。

回归、裸机与双板实测报告
