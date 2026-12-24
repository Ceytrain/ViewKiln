# CSS 动画轨道（VKA2）

编译期动效处理将动画样式表编译为 `.vka`（`VKA2` 格式）。编译器直接从单源 [组件属性表](../../protocol/schemas/property.json) 读取属性编号、类型与值域。`runtime/include/viewkiln/motion/vk_motion.h` 与统一调度器 `runtime/include/viewkiln/motion/vk_animator.h` 位于动效子域，可按需独立链接且与 `interaction/` 完全正交独立；GUI 核心继续保持通用节点与属性原语。

## CSS 子集

工程可通过 `--motion` 显式追加动效样式表。组件安装目录中的 `vk-motion.css` 作为编译期补充输入传给 `--motion-fallback`。编译器按选择器补齐工程未定义的规则，工程声明的同名选择器保留优先级。布局入口对应参数为 `--motion-fallback`，输出仍使用本规范的 VKA2。

- **支持属性**：
  - `width`、`border-top-left-radius` / `border-top-right-radius` / `border-bottom-right-radius` / `border-bottom-left-radius` 及 `border-radius` 四角简写（整数 `px` 或 `0`）。
  - `backdrop-filter`：`none` 或单个 `blur(Npx)`。
  - `opacity`：`0`..`1` 数值，映射为 `0..255`（并按比例继承至节点阴影）。
  - `background-color` / `border-color` / `color`：`#RGB`、`#RGBA`、`#RRGGBB`、`#RRGGBBAA`、`rgb()`、`rgba()`、`white`、`black`、`transparent`；运行时按 RGBA 四通道独立定点插值，无 32 位进位串色。
  - `transform`：`none`、`translateX(±Npx)`、`translateY(±Npx)`、`translate(±Xpx, ±Ypx)`（支持负位移，映射至 `OFFSET_X` / `OFFSET_Y`）。
  - `box-shadow`：`none` 或 `<±x> <±y> [<blur> [<spread>]] <color>`（展开为 `SHADOW_X/Y/SOFTNESS/SPREAD/OPACITY/RED/GREEN/BLUE`，仅发射变化或显式声明的通道）。
- **多属性 `transition` 与全套伪类**：支持逗号分隔的多属性 `transition` 列表，每个 `.class` 可声明 `:hover`（1）、`:active`（2）、`:checked`（3）、`:disabled`（4）、`:focus`（5）五种伪类端点。
- **`@keyframes` 与 `animation`**：可使用 `from`、`to` 和百分比，需显式提供 `0%` 与 `100%` 且各停止点唯一。支持正整数次数及 `infinite`。有限次数须声明 `forwards`。时间以非负整毫秒表示（源码可用 `ms` 或 `s`）。
- **缓动曲线**支持 `linear`、四种 `ease*` 预设和控制点均在 `[0, 1]` 内的 `cubic-bezier()`。有界两端点标量过渡可在 34 B 曲线区写入 Q27 系数 (`ViewKiln/docs/architecture/viewport.md`)。运行时仍可读取旧的 17 点曲线表。
- **布局过渡 (`ViewKiln/docs/architecture/viewport.md`)** 在完整页面编译时合并同节点同触发且同一时序的 `width`、`height`、`padding` 和 `gap`。使用 `VIEWPORT_MOTION` 标记和帧后的规则表。线性布局按毫秒索引。非线性布局要求 Q27 曲线，两个帧值为 0 和进度上限（1 到 65,535），时长字段仍为毫秒。旧 Runtime 会拒绝这种组合。独立样式编译没有页面几何信息，不能生成布局规则。

## 关键帧的播放和退出

在可解析的单一状态条件下，`animation-play-state: paused` 冻结本地时间，包括正延迟。切回 `running` 时继续推进。暂停与有限次播放结束后的保留填充都不会单独请求下一帧。二者保留原属性值，直到绑定退出或属性被其他写入者接管。

状态移除动画、`animation: none` 或祖先隐藏都会退出关键帧。退出时仅仍拥有属性的轨道还原启动前的值。再次生效从头计算延迟和关键帧。脚本直接接管属性后，旧绑定的暂停、恢复和退出不会改写该属性。CSS 过渡仍使用原有的反向缩短时钟。多个独立播放条件或同通道竞争无法安全表示时，编译器拒绝构建。

## 二进制格式：VKA2（已淘汰旧 VKA1）

所有整数为小端序。关键帧标量值按有符号 `i32` 打包（支持负位移与负阴影偏移），颜色属性按无符号 `u32`（`0xRRGGBBAA`）打包。独立样式编译与 `.vk` 组件打包现已完全统一为 `VKA2`（独立编译无节点绑定时 `binding_count = 0`）：

- **Header（16 B）**：`magic = "VKA2"`（`0x32414B56`）、`u32 track_count`、`u32 binding_count`、`u32 binding_off`。
- **Tracks（自偏移 16 起，每条 32 B）** 依次为八个小端 u32，分别是轨道 UID、周期毫秒、延迟毫秒、迭代次数、属性与标志、关键帧偏移、关键帧数、曲线偏移。普通关键帧由万分比位置和属性值两个小端 u32 组成。
- **Bindings** 从 `binding_off` 起，每条 12 B，依次为 `u32 node_index`、`u32 track_index`、`u32 trigger`。基础条件为 `0=ALWAYS`、`1=HOVERED`、`2=PRESSED`、`3=CHECKED`、`4=DISABLED`、`5=FOCUS`。
- **播放标志** 仅用于关键帧。读取 [motion 枚举](../../protocol/schemas/uib1.json) 中的标志并与基础条件按位或。无标志时，条件决定动画是否存在。`MOTION_PAUSE_WHEN` 表示满足条件时暂停，允许用零条件表示一直暂停。`MOTION_RUN_WHEN` 表示满足条件时运行，其他时间暂停。`MOTION_CANCEL_WHEN` 表示满足条件时取消，其他时间存在。后两者只允许非零条件。
- **校验** 要求 `track_index < track_count`，移除播放标志后的条件在 0 至 5 之间。未知位、多个标志、过渡上使用播放标志和无效零条件均拒绝。帧与曲线必须位于轨道表与绑定表之后。旧 Runtime 会拒绝使用新标志的包。仅声明支持 VKA2 不能确认旧固件能读取扩展条件。

## 可选的状态输入

- 只有无限循环、非布局、非过渡轨道允许在属性字段设置 `MOTION_INPUTS`。这类轨道在最后一个关键帧后追加 12 B。三个小端 u32 依次指向周期毫秒、当前值和上限。引用是 VKB1 数值状态的下标加一，零表示缺省。周期缺省时用轨道原值。当前值与上限必须成对出现且与可变停靠点相符。无输入的轨道沿用原始编码。
- `OFFSET_X` 或 `OFFSET_Y` 轨道允许在关键帧**位置**上设置 `MOTION_LINEAR_STOP`。去掉标志后检查顺序和范围。该帧的值字段以低、高两个有符号 i16 分别存起点与终点，单位是 px。用限定在 0 到 1 之间的当前值与上限之比求整数端点，再进行原有分段缓动。其他帧仍是原值。
- 编译器负责将条件时间表达式转成整数毫秒并解析状态引用。Runtime 挂载前核对实际状态数，运行时按本地已过时间和当前周期取相位。暂停冻结时间，状态改变仍可重新求值。取消、组件隐藏和应用退出沿用原时钟清理。依赖状态的轨道通过共享调度器执行，独立采样接口不提供状态表。
- 容器版本仍为 VKP1。使用播放控制的包要求 `VKA2.playback`，使用动态参数的包要求 `VKA2.inputs`。见设备兼容性检查 (`ViewKiln/docs/architecture/package-requirements.md`)。

## 统一动画调度器与宿主接口

- **低层读取**：`vk_component_motion_find()` / `vk_component_motion_count()` / `vk_component_motion_get()` / `vk_component_motion_binding_count()` / `vk_component_motion_binding_get()` 统一校验并读取 `VKA2`。
- **统一动画调度器（`vk_component_animator_t`）**：
  - 零 `malloc`、调用方切片持有 `vk_component_track_t` 与 `vk_component_binding_state_t`，配对 `vk_component_animator_init()` / `vk_component_animator_reset()`。
  - **同 `(node, property)` 唯一仲裁**：`vk_component_animator_start_linear()`、`vk_component_animator_start_motion()` 与 `vk_component_animator_set_property()` 共享同一轨道池；当 VKB1 行为脚本与 VKA2 声明式 CSS 先后驱动同一节点属性时，先以当前单调时间戳采样写回实时值，再复用同一槽位从实时值平滑接管，彻底杜绝互相踩踏。轨道内部按值拷贝 `vk_component_motion_plan_t`，避免局部计划悬垂指针。
  - **声明式状态同步**　宿主在指针或事件处理后调用 `vk_component_animator_sync_states()` 或显式查询入口 `vk_component_animator_sync_state()`。状态边沿启动正向或反向过渡，会话修订号变化时复位绑定态。`ALWAYS` 中的初始属性写入在挂载时执行一次。关键帧在目标和祖先均未隐藏时启动，隐藏后释放仍归该绑定的轨道，再次显示从头开始。零延迟关键帧在同步时写入首帧。裁剪、透明度与命中开关都不控制此时钟。范围见 PC 验收。
  - **行为 VM 协同**：在 `vk_component_behavior_storage_t.animator` 传入共享调度器后，行为 VM 的 `ANIMATE_PROPERTY` / `SET_PROPERTY` 自动走统一调度器（此时 `track_capacity` 可为 `0`）。

背景模糊仍需 `vk_component_paint_t` 与后端回调或 `backdrop_surface`。现有 RGB565 软件回退支持 1 至 64 px 箱式滤波。

布局、行为与 `VKA2` 动效既可独立编译，也可由 `.vk` 单文件组件直接打包进 [VKP1 统一组件包](bundle-vkp1.md)。

模板中的静态四角、单条外阴影和组不透明度工具类使用现有 `ALWAYS` 绑定。编译器发射延迟与时长均为零的两点轨道，在挂载时立即写入属性。相同属性和值共享轨道。静态写入完成后释放动画槽。
