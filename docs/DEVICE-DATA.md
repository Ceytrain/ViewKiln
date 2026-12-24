# 设备数据与能力层

[最高设计信条](TOOLCHAIN.md#最高设计信条) · [全局架构](ARCHITECTURE.md) · [八页设计图](architecture/ViewKiln.pdf)

让固件作者只需描述自己愿意提供的数据与操作。前端作者或 AI Agent 读同一份描述，就能知道有什么可显示、哪些参数能改、怎样判断操作成功。第一款验收应用是 ESP32-S3 系统监视器，无需外接传感器。NuttX 的任务列表已用于动态集合实测，采样周期写回已在双板的独立设置页验证。

**历史序列与离线接入已实测。** 已有 i32 属性可由页面声明一个有固定容量和时间窗口的共享历史，数值、折线、柱形和最大值共用同一来源。可用 `vk_device_session_bind` 接入现有主循环。详见接入代码与 PC、ESP32-S3、CCM4211 实测。

**有界只读集合已在双板实测。** `useDeviceCollection` 声明数据源、稳定键、容量和字段类型。React `.map()` 与 Vue 3 `v-for` 使用相同的行模板规划。宿主用 `vk_collection_bind`、`vk_collection_offer` 和 `vk_collection_apply` 接入任意同形快照。NuttX 的任务枚举放在[可选宿主适配](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/nuttx/vk_runtime/vk_rt_tasks.h)，无需在 C 里描述表格。这条手动路径继续兼容旧项目。

关闭开发通信时，用 [vk_data_signal 与 vk_data_update](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/README.md#keep-the-product-link-in-your-firmware) 共用同一个数据端口。固件内检查授权和实际完成结果，设备通道仍由客户持有。

**统一会话已在双板通过。** 设备目录现在可同时声明属性、集合、事件、命令和输入。`VK_INFO` 与 `vk.device.json` 共用同一份描述。已有目录时，`useDeviceCollection("system.tasks")` 自动取得键、容量和字段。`useDeviceEventValue("system.delta", 0)` 表示最近一次已分发事件的值。历史沿用原属性。新工程用 `vk_device_session_open` 一次绑定，原 `vk_device_session_bind` 继续允许独立管理集合。跨线程投递与按来源采样已通过双板测试。Studio 自动发现仍待验收。

## 无板调试设备数据与命令

从已初始化子模块的母仓根目录启动系统监视器。先[构建 CLI 和预览 Runtime](start.md#install-the-cli)，确认 `vk doctor` 能找到预览所需的工具和资源。

```sh
vk dev --project ports/esp32/examples/system_monitor/ui
```

打开终端给出的地址，点击 **DevTools → 设备调试**，找到 `memory.external.used_percent`。输入 `84` 并点击「写入」，再写入 `85`。观察状态从「PSRAM 占用」切换到「PSRAM 紧张」，进度条由绿转红。把值调回 `84` 可以验证恢复路径。[查看界面中使用这条读数的位置](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/examples/system_monitor/ui/App.tsx)。

面板按当前应用的依赖显示属性、事件和具名命令。手动输入只作用于本地预览，不写入应用包或串口。可用 `--target <文件>` 临时选择一份设备描述。

**调试带命令的应用** 需要区分请求发出和设备确认。没有设备目录时，命令只记为「已发出」。设备描述声明 `readback`，且页面订阅回读值或对应 `status` 时，面板才提供手动反馈。确认操作复用 [Host 的请求编号校验](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_setting.h)。权限、联网状态和实际执行结果仍需用固件验证。

面板保留最近 100 条命令和信号。被覆盖的参数和反馈无法恢复。显示名来自工程编译结果，单凭独立包中的字节无法区分同一 ID 的数值信号与具名调用。

## 已实现的最短接入路径

看[固件示例](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/examples/system_monitor/main/main.c)、[系统模块](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/components/vk_esp32_host/vk_esp32_system.c)和[页面](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/examples/system_monitor/ui/App.tsx)。用户也可用自己的驱动替换系统模块。

1. **固件描述能力。** 用 [vk_device_module_t](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/workspace/vk_device.h) 提供名称、只读属性、集合、事件、命令、输入源和可选上下文。把各模块的指针放入 `vk_device_catalog_t`，保持描述与上下文有效。目录和传统命令表一起校验。最多 32 个模块，命令、属性、集合和事件合计最多 32 项。重名、编号冲突、无效类型和超限会失败。目录数组非空指针且数量为零表示显式空目录，零初始化保留旧宿主行为。
2. **生成离线描述。** 固件与 [SDK 本机导出工具](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/README.md#share-a-device-description-with-ui-developers) 共用一份模块表。板厂用本机 C 编译器生成 vk.device.json，应用作者用 `vk build --target <文件>`。也可以用 `vk device info --port <端口> --out <工程目录>` 从开发板生成描述和类型。打印的现场回复含启动与传输状态，交付文件只保存应用所需的静态字段。板上开发回复仍有 1536 字节缓冲限制，超限或目录无效会明确报错。
3. **前端引用读数。** 用 `useDeviceValue("system.uptime", 0)` 取得参与计算的值。只需要现成的文字显示时可用 `<DeviceMetric property="system.uptime" />`。两者均来自 `@viewkiln/device`。原有的 `name` 与 `slot` 写法仍用于手动回写。声明了 `properties` 就检查名字、类型和小数位，空数组拒绝读取。旧固件缺少这个字段时可以离线构建，CLI 标为未核对。旧接口 `capabilities` 独立判断，空命令表不影响本地交互。
4. **编译器预先准备。** 确定属性类型、计算顺序和受影响的节点，生成稳定的类型化名称、更新指令、文字槽、字形和状态样式。普通显示节点不参与点击与焦点。相同 `DeviceMetric` 读数可跨画面共享文字槽，字号与字重需一致。普通变量可分别驱动不同字号的文字。复用原有 VKP，无新增字节码。声明式底层入口是 `data-device-property`、`data-kind` 和 `data-digits`。
5. **固件绑定和采样。** 每次挂载调用 `vk_device_bind`，传入调用方分配的数组。负值表示失败，此时不要使用数组。每次按需在 UI 线程调用 `vk_device_sample`。仅调用包中已匹配的读取函数，同一数值不重写，文本每次提交。读取函数须同步、快速，耗时的采集留在平台侧。缺失或类型不匹配的固件提供者不会写入该槽，界面保持初始占位。需要严格匹配时应在部署前校验对应快照。

| kind | 固件交付 | 页面表现 |
|---|---|---|
| i32，默认 | 有符号 32 位整数 | 十进制数字 |
| bool | 0 或 1 | 仅直接显示兼容路径更新数字和 checked 样式。普通布尔读数由页面指定用途 |
| fixed | 有符号整数，digits 为 1 至 9 | 例如 -5 配 2 位小数显示 -0.05 |
| enum | 有符号整数代码 | 显示代码，不自动翻译 |
| text | 至多 47 字节 UTF-8，另留结束符 | 用 charset 预留字形，缺字时采样返回失败 |

`DeviceMetric` 的状态为 `VK_DEVICE_UNAVAILABLE` 时显示 `--`，`VK_DEVICE_STALE` 时显示 `...`。零是有效数据。单位由页面负责排版。定点、枚举和文本目前只走显示路径。

#单独使用采样时，先校验目录，给独立的零初始化 `vk_device_binding_t` 填入 `property` 和 `user`，调用 `vk_device_poll(&binding, &value)` 即可。返回真表示首次采样、标量或状态变化，或有效文本。先看 `binding.status`，只有 `VK_DEVICE_OK` 可以消费值。不要对同一绑定先手动轮询再调用 `vk_device_sample`，两者共享变化记录。正常 UI 接入只需原来的 bind 和 sample。见分工和实测。

## 让读数参与计算

在 `frontend: "web"` 工程中，从 `@viewkiln/device` 具名导入 `useDeviceValue`。这是 ViewKiln 提供的设备入口。后面的计算和交互使用框架原有写法。完整对照见 [React](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/esp32/examples/system_monitor/ui/App.tsx) 。

```tsx
// React 函数组件内，useMemo 来自 react
const uptime = useDeviceValue("system.uptime", 0)
const internal = useDeviceValue("memory.internal.free", 0)
const external = useDeviceValue("memory.external.free", 0)
const total = internal + external
const ready = useMemo(() => uptime >= 2, [uptime])
// JSX 中使用 {total}、{ready ? "运行中" : "正在采样"} 和 disabled={!ready}
```

```ts
// Vue 3 的 <script setup> 内，computed 来自 vue
const uptime = useDeviceValue("system.uptime", 0)
const internal = useDeviceValue("memory.internal.free", 0)
const external = useDeviceValue("memory.external.free", 0)
const total = computed(() => internal.value + external.value)
const ready = computed(() => uptime.value >= 2)
// 模板自动解包，例如 {{ total }} 和 :disabled="!ready"
```

- **值和缺数。** 第一个参数是固定属性名，第二个是必填的整数或布尔字面量，决定读取类型和缺省值。第一次采样前、属性未绑定、过期和不可用时均使用它。同一个属性的不同引用可选不同缺省值。数值与缺省值相等时无法区分状态，需显示缺数标记时可保留 `DeviceMetric`。布尔文字要明确给出两个分支。不能向读数或派生值赋值。
- **像素宽度。** 在固定容器内可以给普通元素绑定整数像素宽度。React 用 `style={{ width: ready ? filled : 0 }}`，Vue 用 `:style="{ width: (ready ? filled : 0) + 'px' }"`。`filled` 为命名整数状态或派生值，`ready` 为布尔量，可以省去条件直接绑定宽度。当前只接受独立的 width 声明，颜色等静态样式放在类中。使用者应保证结果非负且在容器范围内。未验证需要相邻节点随宽度变化而重排的布局。
- **计算范围。** 支持 i32 相加、相减、乘以 1 至 8 的整数常量和数值比较 `< <= > >= === !==`。每个派生声明使用一个二元运算，复杂计算可拆成按声明顺序依赖的中间值。可与整数本地状态组合。React 使用普通 `const` 或无副作用的 `useMemo`，Vue 使用 `computed`。箭头函数用单个表达式。三元文字、布尔条件切换两套颜色类和禁用态已验证，不承诺任意动态布局、JS 回调或小数运算。所有中间结果须在 i32 范围内，溢出时本次采样返回失败，不能假定多属性原子更新。
- **编译和设备分工。** 编译器从源码确定依赖，按顺序生成现有行为指令。每个引用的标量属性共享一对“收到值 / 不可用”事件，沿用行为程序的 64 个状态、64 个处理函数上限，页面事件也占用名额。挂载时按名称和类型匹配。一次采样只调用该属性一次，值或状态变化时才执行对应更新。多个属性依次到达，宿主在本轮采样之后绘制。固件无需识别组件、框架或表达式。宿主需和引擎一起重编。ESP32-S3 本次新增的旧显示目标索引复用了结构体填充空间，每项仍为 32 字节。旧界面包和原有输入路径保留。
- **类型提示。** `vk device info` 写出类型声明时按输出目录中 `viewkiln.config.json` 的 `.vue` 入口生成只读 Ref，其余默认生成 React 标量。详见实测和限制。

**Input 接入。** 已确定来源的宿主可直接使用 `vk_app_input`。来源可选时，宿主可将 `vk_device_inputs` 的结果作为掩码交给 `vk_device_input`，按来源投递指针、按键、文本和旋钮。取消事件清理按压和拖动。已有触摸采样驱动可继续使用 `vk_app_touch`，与指针事件共用执行路径。首次按下的指针拥有此次操作，抬起或取消后才交给其他指针。事件被接受不代表产生了业务动作。详见统一输入验收。普通按钮不分配映射队列。ESP-IDF 示例仅接入触摸，平台 Kconfig 控制触摸与系统数据模块。

## 设备节点与框架预置能力

[Web Standards First](WEB-PLATFORM.md)规定页面先选择能保持原意的入口。由平台预置通用实现，设备按产品需要选择对外暴露的节点。目录里的每一项无需都出现在页面节点树里。

| 宿主选配 | 框架可直接使用 | 需要固件额外开放的业务语义 |
|---|---|---|
| Input | 指针、按键、文本和旋钮驱动控件。悬停和按压由交互策略计算 | 希望页面读取实体按键状态、业务手势或专用按键事件时，再显式导出节点 |
| Network | 声明支持且已验收的 HTTP 服务可承载标准请求 | 本机网卡、信号、扫描和切换网络等操作由设备模块提供 |
| MQTT | 可选消息服务管理会话、订阅和发布 | 固件可只开放某个业务读数与操作，前端无需知道主题、消息格式或协议客户端 |

Input 已有首批实现，Network 和 MQTT 仍是[拟议的公共约定](WEB-PLATFORM.md#viewkiln-预置能力目录)。设备接入仍可只提供输入、显示和必要的本地服务。网络和消息服务均非核心启动依赖。

## 今天可以复用什么

| 现有路径 | 已有能力 | 扩展时要解决的问题 |
|---|---|---|
| [统一输入事件](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/backend/vk_backend_events.h)和[应用入口](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/workspace/vk_app.h) | 指针、滚动、按键、修饰键、文本码点和编码器增量。引擎已有命中、捕获和焦点处理 | 跨设备逻辑映射、冲突检查及 Web 行为等价性仍待验证 |
| [固件命令注册](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/workspace/vk_host.h) | 名称、说明和 C 回调。命令可不带参数，也可接收一个布尔值或有符号 32 位整数 | 传统表仅描述命令，新模块另有属性表，可选 [vk_setting_t](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/hosts/vk_setting.h) 在宿主侧处理单项参数的确认和超时 |
| [设备发现](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/src/workspace/vk_host.c) | 通过 `VK_INFO` 返回命令清单 | 当前通用宿主最多登记 32 条，回复缓冲区为 1536 字节。无效或溢出时整条拒绝，离线工具在 PC 端按需扩容 |
| [NuttX 接入](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/nuttx/vk_runtime/vk_runtime_main.c) | 启动前注册命令，其他任务可向 UI 任务投递更新 | 再次注册会替换原表。多个模块需要先合并，避免覆盖用户接口 |
| 工程清单 | 保存 `vk.device.json` 后可离线核对命令和参数，CLI 可生成命令类型提示 | 已检查属性引用和类型，权限和版本协商待实现 |
| 前端与[设备端](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/workspace/vk_app.h) | `emit`、`emitDevice` 可触发回调，`DeviceMetric` 可接收按名称更新的整数或文本 | `useDeviceValue` 可共享整数和布尔读数，支持有限的跨属性计算。可分别读取生效值和处理状态 |

CCM4211 记录验证了模拟点击触发回调和独立的数据回写。页面内的复选框同步也已验证。两项测试都不能证明设备已经接受写入。下文均为目标设计，示例路径不构成已发布的 API 或包格式。

## 一次交互的四种角色

以 NuttX 系统监视器修改采样周期为例。用户可以直接点“应用”，也可以用鼠标点击，或用 Tab 移动焦点再按回车。三种输入应得到同一个业务结果。

| 角色 | 本例发生了什么 | 与五类节点的关系 |
|---|---|---|
| Input 输入 | 收到一次指针点击或键盘激活。旋钮还可以先改变候选值 | 原生事件直接进入引擎。需要公开时，按下状态可用属性，按键边沿和增量可用事件 |
| State 状态 | 编辑值、待确认请求、已生效周期分别保存。焦点、按下状态只影响界面 | 设备属性和集合可提供真实状态。页面局部状态留在现有状态槽 |
| Action 动作 | 调整编辑值是本地动作，点“应用”才请求写入 | 本地行为复用已有指令。跨设备边界的动作引用可写属性或已导出命令 |
| Output 输出 | 屏幕显示等待、确认或拒绝。成功后可选点亮指示灯 | 屏幕走已有渲染后端。持续性输出可绑定属性，一次性反馈通过明确的命令触发 |

分组只组织节点。四种角色可以复用现有五类节点，没有必要再复制一棵输入、状态、动作和输出各自独立的树。一次交互也不必经过全部角色。时间变化可以直接更新读数，焦点移动可以只改页面状态。

## C 宿主与页面的分界

![触摸、鼠标、键盘与编码器共用输入入口，页面声明交互](architecture/Input.png)

**一个平台接入一类输入，整个应用复用。** 现有 [`vk_host_cap_t`](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/include/viewkiln/workspace/vk_host.h) 描述固件提供的命令。按钮、滑块和输入框可有不同的交互策略，但新增一个控件实例无需再注册一条固件命令。两个按钮调用同一业务操作时，共用一个导出接口。只切换页面、滚动或编辑本地值时，固件命令表可以为空。

| 来源 | 宿主交给公共入口 | 交互层结合当前页面决定 |
|---|---|---|
| 触摸与鼠标 | 按下、移动、释放、位置、滚动量、时间，保留输入来源差异 | 命中、悬停、按下、捕获、拖动、取消及是否产生点击。触摸抬起后不应残留鼠标悬停 |
| 键盘与文本 | 按键按下或释放、键码、修饰键，以及单独的文本输入 | 焦点前进与后退、激活、编辑、快捷键。收到键码不能直接推算用户输入的字符 |
| 编码器与实体键 | 有符号增量、按键边沿、时间。去抖、坐标变换与驱动码转换由宿主处理 | 当前控件调值、焦点移动或应用自定义动作。避免同时调值和移动焦点 |

[SDL 后端](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/backends/sdl/vk_backend_sdl.c)已有鼠标左键、滚轮、键盘与字符事件转换，可用作电脑端对照。当前事件结构没有多触点身份字段，SDL 对单次文本提交仅解出首个码点。多指、完整输入法、所有鼠标按键和完整浏览器事件传播均需独立评估。对照网页时按实际支持的操作逐项核实，不能用“事件已到达”代替交互结果。

### 原生处理与显式映射

1. **普通输入直接处理。** 宿主通过 [`vk_app_pointer` 和 `vk_app_key`](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/src/workspace/vk_app.c) 送入事件。复用[指针策略](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/src/interaction/vk_pointer.c)、编辑、滑块和[焦点策略](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/src/interaction/vk_state.c)。手势由交互层结合时序和目标识别。平台若同时有手势识别器与原始事件，须指定哪一路负责激活，避免重复点击。
2. **页面声明行为。** React 的 `onClick`、Vue 的 `@click` 继续表达按钮行为。页面不按坐标自行枚举按钮。对于自定义“下一项、确认、返回”，应用声明逻辑动作，目标配置把可用设备映射到它。接入同类新鼠标或键盘只改宿主适配。
3. **一个事件只有一个执行者。** 已由编辑、拖动或焦点激活消费的输入不得再触发全局绑定。显式映射只处理匹配作用域内尚未消费的输入。观察坐标或按下状态不会再次派发。上下文相同且无法判定先后的绑定在构建时报告冲突。焦点变化、页面退出或输入设备断开时，清理未完成的按压与捕获。
4. **反馈只由实际变化驱动。** 持续输出按确认状态更新，一次性反馈只在匹配的成功结果首次到达时执行。拒绝、超时、迟到回复、页面切换和分块重绘都不能触发虚假成功。外部状态更新不得回发同一写请求。指示灯执行失败时，单独报告反馈失败，保留已生效的采样周期。

### 编译期和运行时的边界

| 能在构建时确定 | 只能在设备上决定 |
|---|---|
| 已知来源、目标配置、静态焦点候选与动作映射、重复绑定、必需和可选输出 | 实际接入与拔出、事件时间、坐标、命中目标、捕获、当前焦点和禁用状态 |
| 引用关系、可写性、常量范围、显示格式、反馈条件、模板及容量上限 | 真实数据、输入顺序、业务权限、请求结果、超时、物理输出完成情况 |

未使用显式映射的工程继续走原生路径，不额外分配映射队列或逐帧扫描设备。可选输出缺失时按声明保留屏幕反馈，缺失必需能力时明确定位，运行时能力变化需要再次核对。宿主只投递实际事件，不生成假输入。允许合并最新位置的前提是未破坏手势语义。按下、释放、取消和编码器增量必须保留顺序与有效步数。容量不足要记录丢失并恢复到可操作状态。

## 从一个模块到两个页面

固件作者在 NuttX 配置中选用系统信息模块，并加入自己的采样管理模块。开发者在 Studio 或 CLI 读取设备描述。概览页和详情页同时引用运行时间，固件只需提供一次读数。切换页面后，界面显示最新有效值。重启 UI 不应重置系统计时。

```text
设备
├── input                          可选公开的输入
│   ├── confirm.pressed            只读属性，按键当前状态
│   └── encoder.delta              事件，带符号的旋转增量
├── output                         可选物理反馈
│   └── indicator                  读写属性，指示灯实际状态
├── system                         平台预制模块
│   ├── uptime_s                   只读属性，系统启动后的秒数
│   ├── memory.free_bytes          只读属性，指定堆的空闲字节数
│   └── tasks[]                    动态集合
│       └── pid / name / state     每行的字段
└── monitor                        应用模块
    ├── interval_ms                读写属性，监视器采样周期
    ├── refresh()                  命令，请求立即采样
    └── thresholdReached           事件，通知一次越过阈值
```

**模块负责提供能力，节点树负责组织能力。** 一个模块可以导出多个节点。同一分组可以容纳多个模块提供的不同节点。模块边界、节点路径、页面层次各自独立，换页面无需修改驱动，换平台只要提供语义一致的节点就能复用工程。

| 节点 | 要描述什么 | 运行时如何处理 |
|---|---|---|
| 分组 Group | 名称和用途 | 供浏览与定位，无需为每个目录分配可变状态 |
| 属性 Property | 类型、读写权限、单位、精度、范围或文本上限 | 保存最新有效值。未就绪、过期、不可用与有效的零值分开 |
| 命令 Command | 参数、是否需要结果、可能的错误 | 执行一次请求。需要结果时关联对应的返回，保留既有单向通知 |
| 事件 Event | 事件载荷、顺序、队列容量与溢出处理 | 按声明投递每次发生的事件。不得用合并读数的策略悄悄丢掉报警 |
| 集合 Collection | 行字段、标识、容量和截断标记 | 运行时接收快照或更新，显示有界数量的行，处理新增、退出和选择失效 |

## 各层如何分工

### 固件构建与启动

- 平台预制模块、板级模块、运行时统计和用户业务模块共用公开的描述与注册方式。简单数据可由宿主读取已绑定变量，也可由任务主动发布。需要业务校验的操作走回调，允许异步确认。数据所有权和跨任务同步由提供方与宿主约定。
- NuttX 复用 [Kconfig](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/nuttx/vk_runtime/Kconfig) 及现有构建入口。按依赖选择系统时间、堆统计、任务列表等模块。关闭的模块不编入对应代码与数据。通用引擎不包含 NuttX 头文件、平台配置或监视器专用逻辑。
- 优先从系统接口取得结构化数据。可选 NSH 诊断只开放固件明确注册的操作，默认关闭。耗时查询离开 UI 线程，结果通过有界投递返回。前端无需拼接命令或解析终端排版。
- 合并前检查重复路径、标识冲突、无效类型和容量。能在固件构建期确定的错误提前报告，动态注册部分在启动时复核。不得静默覆盖、截断或导出半份清单。

### 开发与界面编译

- 复用现有发现与传输路径。清单要能判断版本和完整性。大清单按需分段读取或明确报错，失败时保留上一份有效快照。接口变化后列出受影响的引用，再由开发者刷新工程。权限以固件实际检查为准。
- 保留旧工程行为。旧固件缺少能力字段或未提供快照时提示未核对，显式空表表示未导出命令。新绑定缺少必要的类型或容量时指出缺少的描述，允许从本地补入有效快照后离线构建。不得靠猜测类型或删除交互来通过构建。
- React 和 Vue 继续使用框架原有的组件、表达式和事件写法。适配器保留来源和引用，共享编译器检查名称、类型、读写权限、常量范围，预计算单位换算、定点精度、字形、阈值、行模板和依赖。诊断指向原始文件与位置。无需额外维护 `.vk`，无需用户另装 Node。
- CLI、Studio、浏览器与 Agent 共享描述和编译结果。类型提示、节点浏览与模拟预览从同一份描述生成。Studio 不复制编译规则，公开 Core 可以独立构建和部署。

### 部署与运行

- 节点树供人和工具浏览。编译器只为工程实际引用的数据及其依赖生成紧凑绑定，报告槽位、文本、队列、待确认请求和可见行的容量。固件本身的模块成本另计。优先复用现有状态、行为、事件和控件接口。确有表达缺口时，按[单源格式约定](../protocol/schemas)评估版本与兼容性。
- 设备加载时核对当前工程依赖的能力，缺项或类型不符时报告并阻止不兼容操作。部署后无需连接电脑。运行中按变化更新相关控件，无需每帧解析 JSON、扫描完整节点树或运行 Web 框架。核心继续使用调用方内存，宿主决定 SRAM、PSRAM 和跨任务投递方式。
- 写入时分开保存请求值与确认值。等待期间显示上次确认值和等待状态。固件接受后显示实际生效值，拒绝时提示原因，超时后标记待核实并重新取值。迟到的回复不得覆盖较新的确认。外部修改、换页和重新挂载后以新的设备状态为准。
- 采样频率与界面刷新频率独立。普通读数可合并，曲线按采样语义保留数据，事件溢出须可见。任务快照需要明确采样时点，并处理 PID 被重用的情况。
