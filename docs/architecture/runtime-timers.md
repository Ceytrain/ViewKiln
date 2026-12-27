# Runtime 计时与调度

[主循环接入](../guides/host-convergence.md#主循环与平台迁移)

**本批通过的范围**　原生 C99 与 WASM 共用计时器到期和取出逻辑。PC、CCM4211 和 ESP32-S3 用相同的 8,344 B 应用包验证了计数变化、到期绘制、时间回绕、同轮取消和延后执行。新旧对照都通过现有 VKB 入口触发。这组测试只覆盖底层定时器。前端可用的部分写法见[组件计时与清理](timer-effects.md)、[受控异步请求](async-execution.md)和 [0.4.4 的限制](../frontend-support.md)。

## 移植者需要关心什么

**0.4.5 RC1 迁移**　使用匹配的头文件和 Runtime 重编固件。受支持的经过时间投影读取 Host 单调时钟，相邻采样间隔须严格小于 2³¹ ms。普通定时回调仍会合并过期通知。同步更新启动的动画会计入本轮活动状态。详见[行为协议](../protocol/behavior-vkb1.md#应用经过时间)。

**0.4.4 注意事项**　错过多个周期时，周期回调可能只触发一次。需要准确时长时，请让固件根据单调时钟计算并发布读数。另一个边界是 `vk_app_step` 在同步 `update` 回调前判断活动状态。若回调会启动动画，请为主循环保留帧间隔上限，避免刚启动就长时间休眠。

使用固定节拍的 `vk_port_step` 可以保持原有接法。已有 `after`、`every`、`cancelTimer` 的源码和包格式不变。升级 Runtime 时一起重编使用 C 头文件的固件模块。无需文件系统、堆、后台线程、专用硬件定时器或额外 SDK。

**自定义休眠循环有一处需要检查。** [vk_app_step](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/workspace/vk_app.h) 的 `active` 只表示要连续推进的状态。若原来在 `!active` 时无限等待输入，现在需要把 `vk_app_timer_wait` 返回的时间一起纳入等待上限，否则定时器可能无人唤醒。这个查询可选，固定轮询不必为它多扫描一次。

```c
#include "hosts/vk_frame_wait.h"

/* now_ms and input timestamps come from the same monotonic clock. */
vk_app_step_t step = vk_app_step(app, now_ms, update, user);
if (step.dirty) {
    /* Render and submit damage. Clear only on success. */
}
/* Read the clock again after work. poll_ms is measured from now_ms. */
uint32_t wait_ms = vk_host_wait_ms(app, now_ms, read_monotonic_ms(), poll_ms);
```

- `poll_ms` 是 Host 从本轮步进起算的输入、动画、业务采样与通信的最近等待上限。`read_monotonic_ms()` 表示移植者已有的单调时钟读数。可选的 [vk_host_wait_ms](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_frame_wait.h) 同时考虑 `vk_app_timer_wait` 的结果，扣除本轮已用的时间。零表示下一轮即可处理。无计时器时仍遵守轮询上限。等待期间收到事件可以提前唤醒，再用当前时间步进。
- `vk_app_tick` 与 `vk_host_tick` 为兼容旧轮询者保留等待中也返回真的行为。同一轮只推进一次。判断绘制用脏区。最后一个一次性回调结束时可能刚好需要画最后一帧。通用导出已改用 `step.dirty`，成功渲染后清除脏区。
- [ESP32 Host](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/components/vk_esp32_host/vk_esp32_host.c) 在 UI 任务内等待输入通知或超时。[NuttX Host](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/nuttx/vk_runtime/vk_runtime_main.c) 在空闲时监听输入，动画或临近的计时器使用单调绝对等待。实际精度受内核时钟、驱动和不可中断的绘制耗时限制。见 D5 双板记录。
- [WASM](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/wasm/vk_host_wasm.c) 的 `vk_host_wasm_active` 仍包含等待中的计时器，方便按需推进时钟的调用方。`vk_host_wasm_tick` 返回即时活动或待绘制变化。只要还在等待就要继续供应时间。CLI 预览 在动画帧中推进时间，用 `vk_host_wasm_needs_paint` 判断是否重画。宿主传入的时间若被预先截短，Runtime 无法还原。私有 Studio 的时钟策略未在本批修改或验收。

## 事件如何交付

旧版两个调用方各有一个 16 项数组。第 17 项被计入返回值，槽位随即失效，调用方只能取到前 16 项。旧版还有一个独立问题，回调开始前已经复制了整批事件，取消同轮的下一项无法阻止其执行。

[策略层](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/src/interaction/vk_state.c)沿用 Workspace 的 `timer_capacity`。一次推进只做以下工作。

1. `timer_begin` 推进一次时间。到期槽保留待执行标记，原剩余时间字段暂存迟到量。输入到达时先给已存在的计时器计时，留到正常 UI 轮次分发。新注册不会被扣掉注册之前的时间。
2. `timer_take` 按截止时间先后取出，等时按槽序。取出前才消耗该次触发。取消和重设清除旧标记，回调内新注册的零延时任务等下一轮。原生和 WASM 都先处理这一批，再处理当前推进产生的长按。回调不得重入推进或在分发栈上卸载实例。
3. 旧的数组接口 `vk_component_policy_timer_tick` 现在返回**实际写出的数量**。容量不足时剩余到期项继续待取。可传 `dt_ms=0` 补取。需要在回调中影响本轮剩余项时使用 begin/take，避免提前复制。空输出缓冲不会消费事件。
4. 32 位毫秒时间用无符号差值跨回绕，要求同一单调时间源，推进间隔小于一个完整回绕周期。业务计时不受动画平滑或长按限幅影响。周期任务迟到时每轮最多执行一次，按原周期计算下一个时间点，不逐次重放睡眠期间的积压。周期零保留最小 1 ms。这些是本批 C 计时语义。

[注册接口](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/interaction/vk_state.h)分两类。按名 `timer_set` 仍重设同一个事件，`timer_cancel` 只取消按名注册。`timer_start` 允许同一事件多次注册，用返回的 `vk_timer_handle_t` 调用 `timer_stop` 可单独取消。二者共用已规划的槽。需要额外的手工注册时，沿用 Workspace 的 `extra_timers`。

句柄仅在同一次挂载内有效。重新挂载清零计时器，调用者必须丢弃旧句柄。槽号和代次防止同次挂载内的陈旧取消。现有 16 B 槽的最后一个字在本地分为三个状态位与 29 位代次，位域不序列化。单槽代次耗尽后本次挂载不再用于独立注册，按名用法仍可使用。无可用槽时注册返回 false，[VKB 效果](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/src/interaction/vk_effects.c)传播失败，`policy.timer_overflow` 保留到下次挂载。此前已执行的指令不会回滚。

普通轮次和同一截止时间的一批事件按槽数线性扫描。若长时间休眠后同时积压 K 个不同截止时间，逐组取出最坏需要 O(槽数 × K) 次检查。每个待执行槽本轮最多消费一次。没有新建排序缓冲或外部调度器。负载需要大量分散的截止时间时应另测这一项。

## 实测成本与取舍

测试应用的两个入口都能触发同一批 17 个事件，另有休眠、互相取消和周期任务。当前编译器按设置指令规划 39 个槽，每个 16 B，共 624 B，已包含在 Workspace 内。测试不依赖额外槽配置。固件数字来自相同 SDK、测试程序和选项，表示专项镜像的实际链接结果。按需裁剪掉的独立句柄等函数不一定包含在镜像里。

| 指标 | CCM4211 · NuttX | ESP32-S3 · ESP-IDF 5.5.4 |
|---|---:|---:|
| 固件二进制 B | 363,096 → 363,376，+280 | 453,296 → 453,440，+144 |
| ELF data / bss B | 1,352 / 8,336，未变 | 74,428 / 773,033，未变 |
| `sizeof(vk_app_t)` B | 1,248，未变 | 1,264，未变 |
| 应用 Workspace B | 908，未变 | 908，未变 |
| 等待时单次 step，µs | 9.728 → 9.434 | 4.062 → 4.202 |
| 每轮集中到期，µs | 383.58 → 507.02 | 248.01 → 263.07 |
| 每轮耗时除以实际回调数，µs | 23.97 → 29.83 | 15.50 → 15.47 |
| 显式整帧绘制、哈希及提交，ms | 28.489 → 28.670 | 10.393 → 10.662 |

**成本解释**　板端各取三次中位数。等待样本每次强制调用 120,000 次 step，时间每 10 次增加 1 ms。两版都未产生脏区，等待阶段 `active` 为真的次数从 120,000 降为 0。该测试没有实际休眠。集中到期样本每次 300 轮，计入设置、事件分发和文字更新，不计绘制。旧版每轮只执行 16 个回调，新版执行 17 个。不能把耗时差全归因于调度器。除以实际次数后，CCM4211 仍多约 5.86 µs，尚未分解到具体函数。重绘样本最终显示的计数也不同。不能从这三次数据推断刷新率。

CCM4211 每轮集中到期增加约 123 µs，ESP32-S3 增加约 15 µs。本批保留完整交付语义，未为缩短专项测试引入平台分支。后续若真实仪表盘连续触发密集任务并接近输入或帧预算，先按同等回调工作量分离注册、VM 分发和文字更新的耗时，再评估索引。

- 32 位 Arm 编译结果来自 GCC `-Os -fstack-usage`。CCM4211 旧 `vk_app_tick` 的静态函数栈帧为 120 B，新 `app_advance` 为 56 B，外层 `vk_app_step` 保持 32 B。Cortex-M0+ 按 `-mcpu=cortex-m0plus -mthumb` 编译对象，分别为 104 B 和 56 B，`vk_app_t` 为 1,248 B，槽为 16 B。以上不包括嵌套调用及中断栈。M0+ 未上板。
- Windows x64 以 MinGW GCC 16.2.0 `-O2` 交替运行新旧程序十对，每版 30 个样本。等待 120,000 次中位数 3,647 → 4,509 µs，集中 300 轮中位数 579.5 → 667 µs。应用对象 1,792 B，Workspace 924 B。未剥离的 WASM 文件 1,958,926 → 1,960,222 B，包含调试及构建路径信息。
