# ViewKiln 行为 ABI · VKB1

VKB1 是 JS/TS 行为编译器和组件执行器之间的二进制契约。HTML/CSS 的布局仍使用独立的 v0.4 `.uib` 产物。执行器把行为绑定到已挂载的组件子树，使用 GUI 属性接口更新节点。字符、像素格式、图形加速驱动和后端回调的 ABI 由各自的接口定义。

[VKB1 格式表](../../protocol/schemas/vkb.json)定义记录布局、指令编号、栈效果、容量和事件载荷。[组件属性表](../../protocol/schemas/property.json)定义属性编号、类型、值域、存储归属和语言名称。行为编译器读取两份定义。以下命令生成设备端 C 头文件和开发端 TypeScript 声明。

```text
vk abi --regen
vk abi --check
```

属性表可容纳 64 个连续编号，程序内每个节点使用 64 位临时掩码统计独立动画轨道。校验栈深（按 5 位紧凑打包）与统计轨道分阶段复用同一块 2,568 字节临时栈缓冲区，按实际指令数初始化，不增加常驻 Arena 占用。属性字段仍为 u8。`reserved` 标记的属性可参与离线容量核算，编译器与运行时绑定会拒绝执行。详见 [图形属性契约](web-graphics-bake.md)。

## 文件布局

所有多字节字段均为小端，记录之间无需对齐填充。C 执行器逐字节读取，设备指针宽度和 C 结构体布局不影响文件布局。

| 记录 | 大小 | 内容 |
|---|---:|---|
| 头部 | 20 B | ASCII `VKB1`，随后是状态、局部节点、事件入口和指令的四个 `u32` 计数 |
| 局部节点 | 每项 4 B | 组件子树内的非零 `data-id`，`u32` |
| 状态初值 | 每项 4 B | 有符号 `i32`，布尔值编码为 0 或 1 |
| 事件入口 | 每项 8 B | `u32` 事件 ID 和零基指令索引 |
| 指令 | 每项 8 B | 依次为 `u8` 操作码、槽位、属性 ID、保留字节和一个 32 位立即数 |

文件顺序如上。局部节点槽、状态槽和指令地址从零开始。事件 ID 是宿主与组件之间约定的数值。一个处理器的指令范围以其入口开始，到下一处理器入口或指令区末尾为止。入口按指令索引顺序排列，最后一条指令为 `RETURN`。保留字节与未使用的指令操作数字段必须为零。

## 可选的等待与恢复

仅在存在 `AWAIT` 时，指令区后紧跟一个非零的 `u32` 并发额度，再按等待指令的物理顺序逐条写入非零 `u32` 归属编号、非空操作字符串和一个 NUL。操作字符串由 Host 进行能力检查，包中没有指针或服务结果。每个等待指令的立即数是从并发额度起算的字节偏移。要求记录连续、偏移准确且无尾随字节。已有无等待程序保持原长度。旧执行器与关闭 `VK_ENABLE_ASYNC` 的执行器均拒绝新增指令。

| 操作 | 执行约定 |
|---|---|
| `AWAIT` 15 | 栈中必须恰有一个 i32，弹出为捕获值，保存下一条指令位置并让出执行权。后续等待复用同槽，归属不变，位置严格前进 |
| `REVOKE` 16 | 提交处理器使用非零立即数标识应撤销的实例。只影响本次激活所绑定的端口 |
| `CAPTURE` 17、`OUTCOME` 18、`RESULT` 19 | 恢复时分别压入本次捕获、结果类别和结果值，均占一个栈项。脱离恢复帧执行会失败 |

等待和恢复不能写在提交处理器内。应用在生效时接管端口，退出时先使在途任务失效。24 B 是本版 Host 单槽的 RAM 约定。详见移植、队列与生命周期 (`ViewKiln/docs/architecture/async-execution.md`)。

## 可选算子

指令 20 `UNIT_BYTE` 消费一个有符号整数，以正整数立即数为分母，归一化到 0–255，越界夹紧，半整数向上取整。设备须声明 `VKB1.unitByte`。效果 9 只能调用已验证的连续计算块，普通包不需要该执行器。

## 执行约定

- 一个事件处理器接收一个可选的 `i32` 载荷。省略时使用 0。C 事件回调的载荷是本机的 `int32_t`，外设协议由宿主先解码。
- 实例拥有自己的状态槽、节点引用和动画轨道。多个实例可以借用同一份不可变行为数据。局部节点绑定在每次挂载时解析，成功重载后重新绑定。
- 分支目标必须在同一处理器内向前跳转。挂载前验证索引、保留字段、栈深和分支汇合处的栈深一致性。执行时检查属性取值和算术溢出。
- `SET_PROPERTY` 消费一个栈值并更新节点属性。 `ANIMATE_PROPERTY` 的立即数是毫秒时长。采样使用宿主提供的单调毫秒计数，时长零立即写入终值。对 `kind === "color"` 的颜色属性，TS 编译器允许 `0..4294967295` 的无符号 32 位 RGBA 字面量并按 32 位补码写入 `PUSH` 立即数。
- **通用副作用原语 `EFFECT`（opcode 14，operand class `"effect"`，pop 1 / push 0）**：
  - 8 字节编码：`opcode = 14`，`slot = target_slot`，`property = effect_id (0..255)`，`reserved = flags`，`immediate = u32 param`。
  - `flags` 仅允许 `bit0 = VK_BEHAVIOR_EFFECT_NODE_TARGET (1u)`，其余位（`bit1..7`）必须为 0；置位 `NODE_TARGET` 时 `target_slot` 必须小于程序的局部节点数，执行期自动解析为对应的 `vk_gui_node_ref_t`。
  - **挂载期 fail-closed 校验**：若字节码包含任意 `EFFECT` 指令，调用方必须在 `vk_component_behavior_storage_t.effect_host` 提供有效的 `vk_behavior_effect_host_t`（`ops != NULL && ops->validate != NULL && ops->invoke != NULL`），VM 会在挂载期对每条 `EFFECT` 调用 `ops->validate(self, effect_id, flags, target_slot, param)`；任一条返回 `false` 立即拒绝挂载。
  - **标准能力表（留在交互策略适配层 `runtime/include/viewkiln/interaction/vk_effects.h`，非 VM 固化语义）**：
    - `VK_COMPONENT_EFFECT_SET_STATE = 1`（`NODE_TARGET`，`param = state_id | (recursive << 8)`，`state_id`: `0=checked, 1=disabled, 2=focus`，对应 TS `setState(target, state, value)`）
    - `VK_COMPONENT_EFFECT_SET_VALUE = 2`（`flags = 0`，`target_slot = text_slot`，`param = 0`，对应 TS `setValue(slot, value)`）
    - `VK_COMPONENT_EFFECT_EMIT = 3`（`flags = 0`，`target_slot = 0`，`param = signal_id`，对应 TS `emit(signalId, value)`）
    - 自定义硬件/宿主能力可通过 TS 逃生口 `effect(effectId, slot, param, value)` 发出，由宿主自定义的 `vk_behavior_effect_host_t` 校验并执行。
- 当前每个程序最多包含 256 个状态、256 个局部节点、256 个事件入口和 4096 条指令，执行栈最多 16 个值。容量与指令码表以 VKB1 格式表为准，属性编号和值域以组件属性表为准。
- **增量版本兼容策略**：在不修改既有操作码 `0..13` 编码与语义的前提下新增操作码（如 opcode 14 `EFFECT`）保持 `VKB1` 格式标识不变，旧产物字节完全一致；旧执行器遇到不认识的操作码时在校验阶段 fail-closed 拒绝，无需强升 magic。只有破坏既有布局、编码或语义的变更才启用新格式标识。编译器或工具包版本独立于格式标识。

## 配套构建与兼容测试

`vk-build` 在发布前编译两份产物，并检查行为引用是否存在于展开后的布局。重复传入 `--root` 时，每个指定组件子树中的每个局部 ID 都必须有且只有一个匹配。未指定根时检查全局存在性。部署时应使用同一批次生成的两份文件。

行为回归测试固定了开关与效果示例的 VKB1 字节 SHA-256，并用其检查原生执行。加上 `-Wasm` 可以把相同样例交给 WASI 版执行器，验证相同的状态更新、动画与像素断言。
