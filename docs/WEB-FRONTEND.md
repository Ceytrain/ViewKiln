# Web 工程的编译边界

使用 npm 0.4.4 时，先看[前端支持分级、已知问题与替代写法](frontend-support.md)。下文的历史实验和设计约束按各自的验证范围阅读。

## 从工程到设备

[准备好 CLI 和预览 Runtime](start.md#install-the-cli) 后，在自己的工作目录运行。默认创建 [React](../templates/web-react/src/App.tsx)，也可选 [Vue](../templates/web-vue/src/App.vue)。两者都包含 Vite、TypeScript、框架入口、Tailwind 和设备入口。准备好 Node.js 和编译器后，这两个初始工程可直接构建和预览。带外部依赖的 Demo 需按各自的说明安装依赖。

```text
vk new panel
vk new panel-vue --template vue
vk build --project panel
```

需要原生浏览器开发时，在新工程目录用本机 Node 和 npm 执行 `npm install`，然后运行 `npm run dev` 或 `npm run build`。Vite 加载 `src/main.*`，网页写到 `dist/`。ViewKiln 从 `src/App.*` 追踪组件依赖，产出 `dist-vk/*.vkp` 和 `*_ids.h`。两条路径共享组件源码。设备页面所需的共享 CSS 应从组件导入，只有浏览器入口引入的样式不会自动进入应用包。

### 接入已有工程

```text
vk init --dir my-app
vk dev --project my-app
```

- 在工程内执行时可省略 `--dir`。自动查找根目录和 `src/` 的 `App.tsx`、`App.jsx`、`App.vue`。只有一个候选时自动选用。没有候选或存在多个时，按提示指定相对路径，例如 `vk init --dir my-app --entry src/Panel.vue`。
- 只新增 `viewkiln.config.json`，不执行安装脚本或改写工程文件。重复执行保留已有配置。变更入口直接编辑 `entry`。设备目标可在配置中声明，未指定时沿用编译器默认值。原工程若已使用 `dist-vk/`，请在首次构建前设置独立的 `outDir`。
- `init` 只检查入口路径。`vk build` 的 Web 源码入口当前需要受支持的组件导出。原工程的挂载文件、包解析和样式插件由其原有工具链处理。浏览器构建成功不能证明设备端可执行。外部样式表中的 `@import` 尚未接通上游解析，直接编译会报错。
- 旧命令 `vk init --template ...` 改用 `vk new <名称> --template react|vue`。`web-react` 和 `web-vue` 仍指向同一组新模板。已移除 `vk add` 和 `smart-hub` 脚手架，早期组件回归输入仍保留在源码仓。

```text
.tsx / .jsx → TypeScript JSX 转换 + React JSX runtime ┐
.vue        → Vue SFC + DOM 编译器和运行时辅助函数      ├→ 编译期求值、状态槽与动作提取
                                                     ↓
                             WebInput v1（内存中的组件和源码位置）
                                                     ↓
.html / .vk / 既有工程 ────────────────────→ Rust Core → VKP1 → C99
```

| 职责 | 决策 |
| --- | --- |
| 框架和构建工具 | 复用 TypeScript、React JSX runtime、Vue 的 SFC 和模板编译器。React 的状态提取沿用现有 AOT 变换，未集成 React Compiler 或 React DOM 运行时。Vue 的 `ref` 写入翻译为已有动作。Vite 可用于常规网页开发。这里直接读取组件入口，不解析 Vite 压缩后的 `dist` 或执行工程插件。 |
| Web 适配器 | 单一入口接收 `entry` 和源码快照。工程解析复用 TypeScript 的模块查找，只加载可达的本地依赖。静态列表、分支、组件调用、样式和可求值表达式在开发端展开。可变状态保留为设备行为与绑定。禁止先执行一次点击或抓一张初始 DOM 来代替行为。 |
| 输入契约 | `version=1`、`entry`、`source`、`dependencies`（引用的文本快照）、`component{template,style,script}`、`sourceMap{sourceFile,mappings}`。模板仍使用现有标记语法，脚本仍走已有行为编译器。省去拼装、写入、重读和拆分 `.vk`。映射连接生成标签与原文件 UTF-8 字节区间，每条映射可用 `sourceFile` 指定子文件，多个实例可共享一处源码。Rust 校验文本依赖与本次构建文件相同，图片仍由资源编译器读取。 |
| 构建目标 | 支持读取未限定的 `innerWidth` 和 `innerHeight`。固定目标按设计缩放后的逻辑像素求值，范围包不折叠。仅当求值实际读取了尺寸时，`webInput` 才记录 `fixedViewport`。复用快照时校验尺寸，旧版携带 `deviceInputs` 的快照必须重新生成。 |
| Rust Core | Project::prepare_web校验版本、入口与原文，复用工程选项、布局、样式、字体、资源、行为编译、预算规划与编码。编译器 WASM 的工程请求可携带 `webInput`。缺失、过时或与工程模式不符时返回错误。CLI 继续执行交付前 Flash 上限检查。预览仍按已有预算报告流程处理。 |
| 宿主和平台 | 本地适配器启动随 SDK 分发的私有 Node。源码开发环境可用系统 Node。浏览器按需加载相同的 `web.mjs`，无 Node、Python、云构建服务。宿主只处理加载、传输、快照和编辑。MCU 不含框架和 JS 引擎。支持新版控件数据需要同步重编运行时。 |

编译期使用 QuickJS WASM，每次建立独立求值环境。仅提供选定的模块，不向工程代码传递宿主 DOM、文件系统或网络访问。每个文本文件上限为 1,048,576 个 UTF-16 代码单元，文本合计最多 4,194,304 个，最多 256 个模块、64 层导入，求值内存上限为 32 MiB，中断期限为 1.5 秒。限制只覆盖求值阶段，无法保证解析、打包或整个工作线程的总内存和耗时。部署多租户服务时仍需宿主自身的资源隔离。

## 保存后预览

在工作目录运行。已有 `panel` 工程时跳过第一行。

```text
vk new panel
vk dev --project panel
```

打开终端打印的本机地址，在 `src/App.tsx` 或 `src/App.vue` 中修改 `Focus` 按钮的文字并保存，检查预览是否更新。浏览器里的 WASM 执行编译产物，未连接硬件服务。可用 `--port 0` 自动分配本机端口。按 Ctrl+C 结束。

有板时，先启动开发 Host，用下列命令替换第二行。自动发现会探测串口和局域网，只在发现唯一可用开发 Host 时选中。已有设备快照不会跳过多板选择。在共享网络、接有其他串口仪器或多板时，直接指定 `--device COM3` 或 `--device tcp://地址:端口`。串口默认 115200，可加 `--baud`。加 `--once` 只发送一次并等待确认。无需写入工程配置或预先同步设备描述。

```text
vk dev --project panel --device
```

- `vk dev` 使用 CLI 内置的编译会话与文件监听。连续构建复用编译缓存和 Web 适配器进程，工程文件按请求重新读取。设置环境变量 `VK_BUILD_TIMINGS=1` 可分看前端准备和编译耗时。普通 `vk build` 仍可独立运行。
- 监听以文件系统事件唤醒，合并约 45 ms 内的连续写入，启动监听失败时退回轮询。内容指纹遍历工程，跳过 `.git`、`.viewkiln`、`node_modules`、`build` 和配置的输出目录。源码与手工维护的资源请放在这些目录之外。目录符号链接不递归。旧版 React/Vue 模板也通过随预览 SDK 提供的 Node 服务读取已构建的包，源码环境需要 Node 和预览 WASM。
- 两条路径都监听工程源码、资源与配置，跳过依赖和生成目录。编译失败时保留上一次成功预览，修复即重编。包相同跳过重挂，换包会重置应用状态。开发预览内联资源，发布前用 `vk build` 按工程目标重新构建。
- 实机须经 VKDP1 声明 `devMode: true`。实机描述在内存中覆盖本地设备快照，保留本地采样策略。固定布局采用设备尺寸，自适应工程保留参考尺寸并检查视口范围。非零 `maxBundleBytes` 用于发送前检查。接收区装得下仍可能在分配工作区、绑定或显示时失败。
- 仅发 HMR1 到 RAM。单槽明确拒包时，CLI 尝试重发同一连接内最后确认的包。首次替换前没有旧包副本。双槽由 Host 处理失败。传输中断或无确认时重新查询原端点，目标特征匹配才自动重试当前源码一次。不同连接间不重放备份。空闲约 3 秒后 CLI 用 `VK_INFO` 查询，断线后等待原端点恢复。提供 `bootId` 的 Host 在原串口上重启时，CLI 也会重新编译当前源码。标识缺失时无法发现保持连接的静默复位。设备同型号同配置且无唯一标识时无法可靠区分。断线期间若换板，请结束命令再重启。
- `build` 统计构建及读包，`send+ack` 包括发送、设备挂载和等待确认，`detected-to-ack` 为发现变化后到确认的耗时。编辑器保存到发现变化之间的时间需在 CLI 外计量。见首轮实测和共享会话复测。
- 同一设备拔插后如果系统重新分配了串口号，请结束监听并用新端口运行 `vk dev --device <端口>`。若系统没有识别到 USB 设备，CLI 无法重连。使用高速 UART 时需要固件和 CLI 采用相同的波特率，例如 `vk dev --device COM8 --baud 921600`。原生 USB Serial/JTAG 可直接使用 `vk dev --device`。见实机对照和限制。
- 验收记录区分浏览器、协议模拟和两块实机。该轮连续预览没有设备应用回读、状态迁移、持久更新和断电恢复。

### 原生设备会话

工程构建和实机构建使用独立的产物目录。`vk build` 使用 `outDir`（新建或接入工程为 `dist-vk`，未配置时为 `dist`），`vk dev --device` 和按工程推送使用其 `device` 子目录（`outDir` 为工程本身时用 `build/device`）。日志会显示目标尺寸和目录。构建文件不等同于推送成功，须核对设备确认。`vk inspect` 可检查包的尺寸。桌面端下载和 C 数组导出要求当前工程、修订号和输入与已发布的预览一致。

`vk dev --device` 在当前进程内持有一条连接。要在另一终端单独查询、推送或监看同一串口，请先停止原命令并释放端口。`--baud` 也适用于 `device scan`、`device info`、`device monitor` 和 `push`，默认 115200。TCP 不需要串口速率。

```text
vk device info --port COM8 --baud 921600
vk push --project panel --port COM8 --baud 921600
vk device monitor --port COM8 --baud 921600 --duration 5
```

- 开发推送和监看先核对 VKDP1 开发模式与有效的显示尺寸。旧程序若只接受裸 HMR、没有完整 `VK_INFO`，本版命令会停止。`device info` 可以独立查询，不要求进入预览会话。
- 工程推送和连续预览使用实时能力目录与本地 `samplingMs`。同一轮编译的内存结果直接交给连接，不重新读取可能被另一进程覆盖的包。`vk push <file.vkp>` 发送指定文件，不改变布局或重新验证源码依赖。容量检查通过不代表绑定、工作区或显示一定成功。
- `vk push` 是一次性操作。`--persist` 要求设备明确支持固化，已知分区大小时预留 16 字节头。只有收到 `VK_PERSIST_OK` 才确认固化，超时或错回执不会自动重试。外部资源仍单独传输，不提供与应用包一起回退的保证。
- `vk dev` 的重连与备份仅适用于当前 RAM 预览。不同工程切换须丢弃上一个工程的确认记录，设备能力或启动标识变化也会使旧记录失效。详见原生会话验收。

## 兼容边界

[HTML 与 CSS 清单](web-standards.md)列出 HTML 片段、React JSX 和 Vue 3 模板共用的能力。等宽 Grid 和静态 `select` 已核对到渲染和点击。React 受控组件和 Vue 3 表单联动已验证静态字符串选择值与页面状态双向更新。

- 新建 Web 工程使用 `react` 或 `vue`。支持从一个根组件导入本地多文件模块，详见工程实例与边界。支持单根元素、React 函数组件、Vue `<script setup>` 和普通 CSS，及受支持的静态表达式、布尔、整数和定点小数状态、单位混排、条件文字、动态禁用、布尔复选框、按钮事件、Vue 动态 `v-show` 和 `@click.once`。具体写法和边界见交互报告。`.vk` 可作为独立组件源码。Web 路径不生成 `.vk`，`vk dev` 直接预览编译出的 `.vkp`。
- 已验组件与样式边界包含局部单类样式、按目标宽度展开的 CSS 规则、网格列比例、项目内 shadcn 组件和命名图标。
- 任意 npm 依赖、浏览器副作用、完整 DOM 和 CSS、复杂 Vue scoped 选择器、外部 behavior 和语言替换均超出本入口范围。不要将模板通过视为任意项目可直接迁移的承诺。使用浏览器 API 的项目需单独验证实际交互。
- 既有工程保持原有选择规则。基础 Rust 入口仍可独立使用。保留 `aot-react` 的多文件 React/shadcn 和图形工程路径。`vk dev` 使用 WebAssembly Runtime 预览编译后的应用。原生模拟器与板卡烧录工具需另行准备。
- 冻结 Rust 框架语法扩展。保留存量行为、回归验证和明确诊断。新语法优先交给框架工具。只有真实设备语义缺失才扩展共享表示。禁止增加按项目名称选择的分支、在 Studio 复制编译规则或在平台层解析组件。已选入口失败时不得悄悄换前端。

## 分层样式与 Web 工程构建

2026-12-18，PC。使用 `frontend: "web"` 的工程可以从入口导入样式表，或用已有的 `styles` 指定 CSS 入口。HTML 还可用本地 link 或 style。全局样式只在网页的启动脚本中引入、设备入口指向另一个模块时，将该样式表加入 `styles`。构建从设备入口可达的组件树开始。需要先安装工程所用样式包，并使源码中的模块别名可解析。

遇到分层样式或上游导入时，样式入口复用 Tailwind 4 编译器和项目中已安装的包样式。输入为组件展开后的类名。仅加载本地样式和包声明，不启动 Vite，不执行项目 JS 配置或插件。普通 CSS 保留原来的 Core 路径。新路径在静态结构上匹配规则，处理命名层、优先级、变量、颜色、静态 :has() 与固定宽度媒体条件。Core 继续处理布局、命中、属性通道和过渡时钟。依赖、视口和主题参与旧构建输入的校验。生成样式后重新计算模板字节映射。

- 元素本身的 :focus、文本输入的 :focus-visible、:disabled 等状态可生成属性差量与过渡。可用变量间接决定目标值。原生模拟 Host 和 WASM Host 均将已有的文本编辑工作区接到输入路由。单行编辑的占位文本可指定颜色。
- 需要多种状态同时决定同一属性、祖先状态改变后代样式、容器查询或无固定宽度的媒体条件时会报错。当前只支持一个导入根。此路径没有实现浏览器运行时任意切换类名或主题。宿主的动态能力、触摸方式和设备字体仍需分别验证。
- 设备一个盒子有一层外阴影。存在更多静态层时会提示，焦点环和底层阴影共存时用同一通道过渡，中间颜色及边缘与浏览器有差异。文本选择颜色不会随包生效。字体使用目标字体度量。近似项见 CLI 提示和 Web 输入的 `sourceMap.styleNotes`。

## CSS 播放控制

同一段动画可以按住暂停、松手续播，也可以在条件生效时用 `animation: none` 取消。两种写法的结果不同。取消会还原启动前的值，下次播放重新计时。

```css
.meter { animation: slide 800ms linear infinite }
.meter:active { animation-play-state: paused }
@keyframes slide {
  from { transform: translateX(0px) }
  to { transform: translateX(80px) }
}
```

编译器支持单一可解析的状态条件。动态类和内联 SVG 根元素的布尔属性可复用同一条状态路径。使用带播放条件的包需要配套 Runtime，详见 [VKA2](../docs/protocol/css-motion.md) 和 浏览器对照结果。这里的连续反向指 CSS 过渡被反复打断。尚不能保存 `element.animate()` 返回的对象并在其他事件中调用它的播放方法。

## 事件中的样式写入与 Web Animations

在 `frontend: "web"` 工程中，静态 HTML 监听器可以操作已绑定的元素。原生元素上的 JSX 点击处理器可使用 `event.currentTarget`，Vue 模板内联点击表达式可使用 `$event.currentTarget`。冒泡时，写入目标跟随正在执行的监听器。下面两个示例分别用于不同元素。

```js
const label = document.querySelector(".label");
const trigger = document.querySelector(".trigger");
trigger.addEventListener("click", () => {
  label.style.transform = "translateY(-16px)";
});
const tile = document.querySelector(".tile");
tile.addEventListener("click", event => {
  event.currentTarget.animate(
    [{ transform: "translateY(0)" }, { transform: "translateY(-80px)" }],
    { duration: 480, fill: "forwards" }
  );
});
```

- 可直接写入字面量 `transform`、`opacity` 和六位十六进制 `backgroundColor`。位移使用整数 px，缩放精度为千分之一，旋转使用十分之一度，透明度量化到 0–255。变换支持 `none` 或单个二维 translate、scale、rotate 函数，包括位移和缩放的单轴写法。数值还受设备属性范围约束。
- `element.animate()` 接受数组或按属性组织的两个显式端点。两端提供相同属性，可同时改变 transform 和 opacity。限正向、单次、线性、零延迟、整数毫秒，显式指定 `fill: "forwards"` 或 `"both"`。重复触发会回到声明的起点。未提供 fill 时，浏览器默认在结束后撤销效果，当前编译器会拒绝这种调用。
- 编译期复用微型浏览器的关键帧解析和已有事件分派。根据目标节点、匹配的样式和其他事件写入决定哪些变换分量需要重置。设备执行已有的设置属性和线性动画指令。CSS 关键帧与事件动效可以分别控制同一元素的透明度和变换。关键帧名称必须静态可解，两边的属性集合必须不相交。对同一变换的不同分量也不做隐式合成。任意 JS 闭包、逐帧回调、可操作的 Animation 对象及销毁恢复仍有限制。
- Preview 1 动画验收区分关键帧重新进入、状态过渡反向和脚本取消。CSS 关键帧受自身和祖先的隐藏状态控制。当前验证覆盖零延迟的常驻关键帧。SVG 描边动画丢失、动态变量固定和推断时序等已识别的近似会通过 `sourceMap.styleNotes` 返回，原生 CLI 打印 `CSS [approximate]`。请检查这些提示再判断效果是否符合预期。

PC 对照使用 `VK_CHROMIUM` 指定 Chrome，执行浏览器对照。三种入口对照直接写入、动画起点、中间帧、终点保持、移动后的命中与打断重播。浏览器通过原生动画的 `currentTime` 定位采样，模拟器从 RGB565 帧读取边界。另在模拟器验证跨节点写入、条件切换、变换替换、缩放和透明度组合。未覆盖硬件性能或第三方动画库的自动转换。

## 显示、点击和数值输出

2026-12-18，PC。内置显示工具类按样式定义顺序解析。普通 HTML `hidden` 只在没有显式显示声明时提供默认隐藏。显式 `block`、`flex` 和 `grid` 可以覆盖它，最终 `display:none` 的子树不参与布局和命中。样式表与内联声明沿用 CSS 层叠。动态显示依赖仍需已有的可见性绑定。

DOM 的 `id` 和属性写入地址不等于点击处理器。命名的普通子元素可以把点击交给外层。独立的事件监听、显式设备路由及需要辨认目标的分派保留自己的身份。非受控文本表单通过 `type="reset"` 回到初始值，受控表单仍由状态处理器负责。

有确定进度的 `<progress value="2" max="7">` 支持整数值和正整数上限。静态值在布局时计算，动态值复用范围记录、静默写值和填充几何。只有输入控件接收拖动。最大值必须在编译时确定。未实现不定进度、任意 CSS 动态表达式或完整表单导航。

回归包含显示与命中、事件目标、绑定和比例及表单重置。

## 同步事件与属性更新

标准 DOM 事件中的整数状态可以乘以右侧非负整数字面量。先写入再计算的处理器可能额外使用指令和私有状态槽，以便溢出时保留上次已提交的值。设备仍使用有符号 32 位整数。脚本写入背景色支持零延迟的线性 CSS 过渡。见交叉兼容性验收。

## 单状态整数派生值

2026-12-17。React 和 Vue 的 Web 工程可以把一个有界整数状态用于嵌套的加法、减法和右侧非负整数字面量乘法。例如滑轨范围为 0 到 100 时，React 可写 `const filled = level * 2 + 1`，Vue 可写 `const filled = computed(() => level.value * 2 + 1)`。初始宽度和后续更新共用同一公式。仍需遵守目标属性自身的有效范围。

新增组合要求每个中间结果都在有符号 32 位范围内，包括随后乘零的部分。只有受控滑轨和合法的常量重置可以提供较窄的输入范围。若计时器、异步恢复等也能写入该值，编译器按完整 i32 区间检查。单层乘法与嵌套乘法共用展开和预算检查。不能证明范围时，或遇到动态乘数、除法、超出目标栈深与指令预算时，构建会拒绝。叠加多个处理器后的整包限制仍由 Core 检查。

乘法按已有加法序列展开，包大小和执行次数会随倍率增加。没有增加设备指令、固件选项或 Port 回调。参见整数公式实现和原生、Wasm、框架与模拟器对照。

## 组件生命周期

[3A 受控异步操作](architecture/async-execution.md)支持点击函数的一至两个等待点、单个整数快照和组件失效撤销。需要声明 `budget.asyncSlots` 并启用带服务的 Runtime。默认预览和未提供服务的固件会拒绝该包。原生和 Wasm 编译器均可生成包，等待点与网络服务分别验收。

[3B 流式 JSON](architecture/json-stream.md)支持编译期确定的字段和有界字节流，复用异步任务与撤销机制。实测使用受控响应字节，未接入真实 HTTP。完整浏览器 Fetch 与任意 JSON 对象不在这批验收范围内。

[React useEffect 和 Vue watch 的计时子集](architecture/timer-effects.md)支持依赖变化、安装快照、实时读值和配对撤销。宿主激活应用后才启动，结构卸载和单纯隐藏分别处理。新包要求升级 Runtime 与预览 Host。

固定视口允许读取逻辑宽高。读取尺寸与注册事件是两种独立操作。即使设备只声明触摸输入，也不能据此删除窗口按键、尺寸变化或可见性监听。受限入口无法保留监听的派发与清理时，编译失败并报告位置。

固定图形可使用内联 SVG 的分组、局部引用、渐变、分组 `drop-shadow()` 和单行静态 `text`。标注使用编译器注册的 TrueType 字形，支持简单的拉丁可打印字符和基本汉字、单值定位、锚点和变换。见绘制对照与限制。

默认构建的 `web-fonts` 特性允许在导入的 CSS 中声明项目字体。每个 `@font-face` 使用一个本地 TrueType 或 TrueType 轮廓的 WOFF2 文件。路径相对于样式表，也可以显式指定项目内已安装依赖包中的字体文件。浏览器编译时在 `binaryFiles` 提供相同的项目路径和字节。不会下载字体、扫描系统字库或执行字体包脚本。

```css
@font-face {
  font-family: Meter;
  src: url("./fonts/meter.woff2") format("woff2");
  font-weight: 100 900;
}
.value {
  font-family: Meter;
  font-size: 48px;
  font-weight: 650;
  font-variation-settings: "wdth" 90;
  font-variant-numeric: tabular-nums;
}
```

首个字体族须显式声明。普通文本缺字时尝试当前内置或配置字体，不按浏览器的操作系统字体列表查找。支持常规字形、数值字重和范围、显式变化轴、十进制数字的 `tnum` 单字形替换及简写 `font: 500 14px Meter`。UI 字号使用 1 至 255 的整数像素，SVG 标注可用小数。不能据此推断支持任意字体简写、多脚本塑形、字偶距、CFF、远程字体、任意 CSS 选择器或浏览器完整的字体匹配算法。字形处理留在编译期。保留 SVG 但裁去项目字体时，构建 CLI 或 Wasm 可选 `--no-default-features --features svg-documents`。

## 跨组件状态和集合

父子通信与连续更新已覆盖两路编辑实例、禁用和汇总。任务搜索与稳定键说明 React 与 Vue 的原始写法、受支持的筛选条件和集合刷新时机。

## 连续数值输入

统一输入的用法与边界覆盖 React 的 `value` 加数值型 `onChange`，以及 Vue 3 的 `v-model.number`。当前支持静态整数区间、整步长、禁用、多个相同区间的输入共享值和合法常量复位。需要带节点目标数值回写的新版 Runtime。

## 设备读数

React 和 Vue 3 可用 [useDeviceValue](DEVICE-DATA.md#让读数参与计算) 取得整数和布尔值，组合本地状态、条件文字、颜色类、整数像素宽度和禁用判断。[DeviceMetric](DEVICE-DATA.md#已实现的最短接入路径) 保留直接显示路径。属性名、类型和小数位必须能在编译期确定。运行时的值来自固件。命令和读数分别检查，按钮只更新本地状态时无需向 C 注册。示例见 [ESP32-S3 系统监视器](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/docs/system-monitor.md)。

## 标准 API 与编译期隔离

组件入口沿用原工程的导入方式。已安装的依赖放在工程内，浏览器编译时也需要将对应的包清单和文件放进工程快照。更换依赖后重新构建，当前 `vk dev` 不监听 `node_modules`。HTML 脚本和旧 `aot-react` 入口保持原有规则。

- 依赖解析保留本地路径映射和原有内置模块，使用 TypeScript Bundler 解析安装包的 JS、MJS、CJS 与 `exports`，按导入形式区分 `import` 和 `require`，附加 `browser`、`module`、`production` 条件。不会调用工程的 Vite 插件或安装依赖。包中的文件、清单和本地源码共用原有预算。
- 隔离环境内的 `window`、`self` 和 `globalThis` 指向同一个应用私有对象。支持编译期 Symbol 标记和固定逻辑视口读取。写入不会保留到设备回调或下一次构建。可明确识别的 `process.env.NODE_ENV` 使用生产值，不注入 Node 对象。
- 由求值环境执行条件表达式及其副作用。检测到未提供的 `document` 操作时停止，不用空 DOM 或服务端分支代替。TSX 中直接注册、移除全局监听仍有保守的源码检查。未能转成设备行为的回调不能靠导入成功来验收。见用例和官方示例结果。

遵循 [Web Standards First](TOOLCHAIN.md#最高设计信条)。应用的标准 API 由前端保留调用来源与可观察行为，共享编译器根据目标能力检查支持范围。设备专有命令继续按工程清单核对。框架适配器、CLI、Studio 均不承载第二套平台执行规则。

[标准 API 试点](WEB-PLATFORM.md#第一个可验收范围)仍是提案。构建仅分析应用请求，不向源码求值环境开放网络。预览网络访问必须发生在独立的应用执行阶段，并区分模拟和实际宿主。禁止在构建时取得一次响应来替代异步更新，也不能因浏览器有全局 `fetch` 就让同一设备包在预览中静默获得目标未声明的能力。当前范围见缺口表。

## 发行边界

按[构建指南](start.md#install-the-cli)准备 Node.js 和 `@viewkiln/cli`。npm 包已包含 Web 适配器和预览 Runtime。仅开发 UI 时无需另行安装固件 SDK。

使用 `vk doctor` 检查本地环境。CLI 编译有文字的项目时会报告缺失的必需字体及路径。字体存在仍需核对目标字符覆盖范围。

设备端可通过 [CMake 独立构建](CONTRIBUTING.md#runtime-and-ports)。[安装官方 CLI](start.md#install-the-cli) 后可在浏览器预览和导出应用。应用与固件使用相同的[数据契约](protocol/README.md)。

在已初始化子模块的母仓根目录运行 `node tools/check-standards.mjs` 复核 C 源码。显示、输入与刷写仍需单独验证。
