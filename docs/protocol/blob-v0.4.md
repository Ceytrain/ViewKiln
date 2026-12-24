# UI Blob 格式 v0.4

>
> 运行时的**唯一输入**。UI 是数据，不是生成的代码。

## 设计原则

| # | 原则 | 后果 |
|---|---|---|
| 1 | 零解析 | 映射后直接指针访问，无状态机、无 malloc |
| 2 | 固定布局 | 所有表 4 字节对齐，偏移写在头部 |
| 3 | 小端序 | ARM/x86 一致，无需转换 |
| 4 | 无指针 | 只存偏移，blob 可映射到任意地址 |
| 5 | 版本化 | magic + version + CRC32，不匹配直接拒绝 |
| 6 | 显式定长 | 表字段以 u32 为主；字形/run 用 `pack(1)` 紧凑存放 |

## 整体布局

```
0    ┌──────────────────────┐
     │ Header (136 B)       │
     ├──────────────────────┤
     │ [0] strings          │  vk_gui_str_t[] + 字符串池
     │ [1] assets           │  vk_gui_asset_t[] + 数据池
     │ [2] glyphs           │  vk_gui_glyph_t[] + 位图池
     │ [3] runs             │  vk_gui_glyph_run_t[]（已排版）
     │ [4] nodes            │  vk_gui_node_t[]（静态树）
     │ [5] visuals          │  vk_gui_visual_t[]（状态变体，共享）
     │ [6] hits             │  vk_gui_hit_t[]
     │ [7] screens          │  vk_component_screen_t[]：{first,count}   ← 标准策略层
     │ [8] states           │  vk_component_state_rec_t[]（按需）      ← 标准策略层
     └──────────────────────┘
```

容器固定有 9 个 section 槽。GUI 核心只定义和解释 0..6；槽 7/8 由上层
（标准策略层，见 `runtime/include/viewkiln/asset/vk_policy_blob.h`）定义。
核心只校验这两个槽的通用布局（边界/对齐/不重叠），不读取其记录语义。

## 头部（136 字节 = 34 × u32）

| 偏移 | 字段 | 说明 |
|---|---|---|
| 0 | magic | `0x31554B56`（"VKU1"）|
| 4 | version | `major<<16 \| minor`，普通界面用 `0x00000004`，需要局部对齐的界面用 `0x00010000`|
| 8 | header_size | 136 |
| 12 | total_size | blob 总字节数 |
| 16 | crc32 | 全 blob 校验（本字段按 0 计算）|
| 20 | flags | 保留 |
| 24 | screen_w | 设计宽度 |
| 28 | screen_h | 设计高度 |
| 32 | color_format | 0 = RGBA8888 |
| 36 | node_count | |
| 40 | visual_count | |
| 44 | asset_count | |
| 48 | glyph_run_count | |
| 52 | hit_count | |
| 56 | string_size | 字符串**池**字节数 |
| 60 | sec[0..8] | 每项 `{off, size}`，共 72 字节；0..6 属于核心，7..8 归上层 |
| 132 | reserved | |
| 136 | （结束） | |

原有格式仍校验 major 为 0。带有下述动态对齐关系的界面使用 `REFLOW_ALIGNED_VERSION`，装载器精确校验该版本。

### 局部重排与对齐

编译器沿高度依赖检查内部子项、兄弟节点、自动高度祖先和固定边界。简单纵向流复用 `NODE_FLAG_AUTO_REFLOW` 与 `NODE_FLAG_REFLOW_FIXED`。对于固定边界内唯一的直接子项，可追加互斥的 `NODE_FLAG_REFLOW_CENTER` 或 `NODE_FLAG_REFLOW_END`，分别保持垂直居中或末端间距。居中要求对称的垂直边距。运行时依据当前高度和基准布局更新位移，隐藏期间仍维护几何。横排、多个直接子项和可变自身高度的流容器不能携带这两个标志。

旧装载器会忽略未知节点标志，因此只有实际需要上述标志的 VKU 才用内部版本 1.0。旧 Runtime 拒绝此版本，需升级 Runtime 才能运行相应应用。VKP 容器、VKU1 标识和节点记录长度均保持不变。

## 结构体

```c
typedef struct { uint32_t off, len; } vk_gui_str_t;              /*  8 B */

typedef struct {                                             /* 36 B */
    uint32_t type, flags, w, h, stride;
    uint32_t data_off, data_size;      /* 相对 assets section */
    uint32_t aux_off, aux_size;
} vk_gui_asset_t;

/*
 * v2 起改成紧凑格式（v1 是 28 B / 12 B）。
 * 两个结构都用 pack(1)，保证内存布局和 blob 一致。
 */
#pragma pack(push, 1)

typedef struct {                                             /* 14 B */
    uint32_t codepoint;
    uint32_t bitmap_off;               /* 相对 glyphs section */
    uint8_t  w, h;                     /* 上限 255 */
    int8_t   bearing_x, bearing_y;     /* 范围 -128..127 */
    uint16_t advance;                  /* 整数像素 */
} vk_gui_glyph_t;

typedef struct {                                             /*  6 B */
    uint16_t glyph;                    /* 字形下标，上限 65535 */
    int16_t  x, y;                     /* 相对节点左上角 */
} vk_gui_glyph_run_t;

#pragma pack(pop)

typedef struct {                                             /* 52 B */
    uint32_t type, flags;
    int32_t  x, y;
    uint32_t w, h;
    uint32_t state_off;                /* 上层扩展字段；标准策略用作 states 下标，核心不解释 */
    uint32_t subtree;                  /* 子树节点数（含自己，先序连续） */
    uint32_t visual;                   /* 正常态视觉下标 */
    uint32_t text;                     /* 静态：字符串下标；动态：文本槽号 */
    uint32_t glyph_run, glyph_count;
    uint32_t user_id;
} vk_gui_node_t;

typedef struct {                                             /* 44 B */
    uint32_t type, flags, opa;
    uint32_t bg_color, bg_asset;       /* 0xRRGGBBAA / 资源下标 */
    uint32_t border_color, border_w;
    uint32_t border_asset;             /* 圆角环资源；无圆角时 NONE32 */
    uint32_t text_color;
    uint32_t font;
    uint32_t text_align;
} vk_gui_visual_t;

typedef struct {                                             /* 24 B */
    uint32_t node;
    int32_t  x, y;
    uint32_t w, h;
    uint32_t order;
} vk_gui_hit_t;
```

### 标准策略层扩展记录（槽 7/8）

这两个结构不属于 GUI 核心，定义在
`runtime/include/viewkiln/asset/vk_policy_blob.h`，由 `runtime/src/interaction/` 解释：

```c
/* 屏幕（SCRN，槽 7）：每个顶层页面一条 */
typedef struct {                                             /*  8 B */
    uint32_t first, count;     /* 该屏幕的节点范围（子树连续）*/
} vk_component_screen_t;

/* 状态变体（STAT，槽 8，按需分配，每个声明了交互态的节点一条）*/
typedef struct {                                             /* 20 B */
    uint32_t v[5];             /* hovered/pressed/checked/disabled/focus；NONE32 = 无 */
} vk_component_state_rec_t;
```

### 资源字段约定

| 类型 | 字段含义 |
|---|---|
| `FONT` | `aux_off` = 字形区间起点，`aux_size` = 字形数；`w` = line_height，`h` = ascent |
| `MASK_A8` | `w/h/stride` + A8 位图；`flags` 可携带编译期单色 RGB（运行时使用 visual 的颜色）|
| `IMAGE_BGRA8888` | `w/h/stride` + 逐像素 B,G,R,A |
| `NINEPATCH` | `w = h = r`，数据为四角各 `r×r` 的 A8 掩码 |
| `NINEPATCH_RING` | `w = h = r`，数据为四角各 `r×r` 的圆角环掩码 |
| `GRADIENT` | `w = h = stride = flags = aux_size = 0`，`data_size = 12`（小端 `from_rgba, to_rgba, angle_decideg`）；`aux_off` 可指向可选的 `MASK_A8` / `NINEPATCH` / `NINEPATCH_RING` 形状蒙版（无蒙版时为 `NONE32`）|
| `GEOM3D` | 定点几何、调色板、图元、相对子树的叶节点锚点和可选的 v2 相位表，或 v3 周期纹理及稀疏 UV 采样表，见 [几何契约](web-graphics-bake.md)。挂载时检查长度、对齐、索引、标志和锚点目标。仅支持包内存储。 |

## 枚举

```
资源   MASK_A8=0  IMAGE_BGRA8888=1  FONT=2  NINEPATCH=3  NINEPATCH_RING=4  GRADIENT=5  SPRITE_SEQ=6  GEOM3D=7
节点   VIEW=0  LABEL=1  BUTTON=2  IMAGE=3
视觉   SOLID=0  MASK=1  IMAGE=2  NINEPATCH=3  GRADIENT=4  GEOM3D=5

视觉flags  NO_BG = 1<<0      /* 纯文字节点：不画背景 */

节点flags  HIT = 1<<0        /* 参与命中测试 */
           DYNAMIC = 1<<1    /* text 字段是文本槽号，可由运行时改 */
           SCROLL = 1<<2     /* 可纵向滚动：子节点裁剪到本节点矩形 */
           FMT = bits 3..4   /* 动态文本值类型 */
           FOCUSABLE = 1<<5  /* 可参与键盘/编码器焦点遍历 */
           CLIP = 1<<6       /* 纯裁剪：子节点裁剪到本节点矩形（不滚动） */
           SCROLL_X = 1<<7   /* 可横向滚动：子节点裁剪到本节点矩形 */
           SCROLL_BOUNCE = 1<<8 /* 滚动边界回弹（橡皮筋过拉 + 松手弹簧复位） */
           SCROLL_LOOP = 1<<9   /* 无限循环滚动（直接子项周期环绕） */
           SCROLL_THUMB = 1<<10 /* 自定义滚动条滑块（user_id 绑定目标滚动容器） */

动态格式   TEXT=0  INT=1  PERCENT=2  BOOL=3
```

标准策略层的状态枚举（`VK_COMPONENT_ST_*`，核心不使用）：

```
NORMAL=0 HOVERED=1 PRESSED=2 CHECKED=3 DISABLED=4 FOCUS=5
```

状态记录 `v[0..4]` 依次对应 HOVERED / PRESSED / CHECKED / DISABLED / FOCUS；
NORMAL 直接用节点的 `visual` 字段。

## 约定

- **颜色**：`0xRRGGBBAA`（RGBA8888），后端绘制时转目标格式。
- **"无"**：`0xFFFFFFFF`。
- **对齐**：所有 section 按 4 字节对齐；`sec[].off` 相对 blob 起点，资源/字形的数据偏移相对各自 section 起点。
- **静态文本**：构建期已排版，`glyph_run + glyph_count` 指向 run 表，运行时零排版。
- **动态文本**：`text` 存槽号；运行时在预烘焙字形集内二分查找并重新排版。
- **视觉共享**：多个节点可指向同一 `vk_gui_visual_t`（样式相同即复用）。
- **状态变体**（标准策略）：只有声明了 `hover:` / `active:` / `checked:` / `disabled:` / `focus:` 的节点才占一条 states 记录。
- **先序树**：节点表按先序展开，`subtree` 让子树范围 O(1) 可得。
- **子树划界**：`subtree >= 1` 且 `i + subtree <= node_count`；越界属于结构级错误。
- **屏幕平铺**（标准策略）：SCRN 从 0 连续覆盖到 `node_count`，每屏 `count` 等于根节点的 `subtree`；不连续属于策略层审计错误。
- **字形总数**：由所有 `FONT` 资源的 `aux_off + aux_size` 上界推导，不再依赖 run 表最大下标。

## 校验

GUI 核心把校验分成结构级和引用级两级；标准策略层在其上追加自己的审计。
失败一律不得挂载，热替换时旧界面保持不变。

### 结构级（每次 mount / reload）

`vk_gui_blob_validate()`，检查头部、数据范围和 CRC：

- `blob != NULL`、blob 起始地址 4 字节对齐、大小 ≥ 136、magic、major 版本、`header_size == 136`
- `136 <= total_size <= 输入大小`、`node_count <= VK_GUI_MAX_NODES`
- 全部 9 个 section 槽：`off >= header_size`、4 字节对齐、`off + size <= total_size`、互不重叠
- 字符串段：`section.size >= string_size`、索引表 + 池 + ≤3 字节零填充；每条 `off + len` 不越池
- 资源段：asset 表装得下；数据偏移在表之后，每份 `data_off + data_size` 在 section 内
- 字形段：装得下从 FONT 区间推导出的字形总数
- RUNS / NODES / VISUALS / HITS：**头部计数 × 记录大小 + ≤3 字节零填充 == section.size**
  （`glyph_run_count` / `node_count` / `visual_count` / `hit_count` 必须与各自 section 大小互相绑定）
- 节点子树划界：`subtree >= 1` 且 `i + subtree <= node_count`
- 全文件 CRC32

槽 7/8 对核心不透明：核心只做上面的通用 section 布局检查，不检查其记录大小、
计数或语义。标准策略层需要在此基础上追加自己的结构校验（见下）。
没有屏幕的 blob 对核心是合法的；是否要求屏幕由上层策略决定。

### 引用级（每次挂载和重载）

`vk_gui_blob_audit()`，先执行结构级，再做 无分配的完整性检查：

| 检查 | 内容 |
|---|---|
| 树 | 节点的直接子节点恰好把 `[i, i+subtree)` 切成整块，无空洞/越界 |
| 字形 | 位图在池内；FONT 区间在字形总数内、按 codepoint 升序且互不重叠 |
| run | `glyph < glyph_count` |
| 资源 | 资源类型、尺寸、步长及位图所需数据量有效 |
| 视觉 | 类型、opa、text_align、flags 合法。背景、字体与边框资源索引和类型正确 |
| 节点 | 类型合法；`visual` 在界内；`glyph_run + glyph_count` 不越界；静态文本索引有效，动态文本槽号不是 `NONE32` |
| 命中 | 节点索引有效，且该节点设置了 `HIT` 标志 |

`state_off` 和槽 7/8 不在核心审计范围内 —— 核心只把它们当普通字节。

### 标准策略层审计（使用标准页面/状态策略时）

`vk_component_state_audit()`，先执行核心审计，再追加：

| 检查 | 内容 |
|---|---|
| SCRN 结构 | `size % 8 <= 3` 且末尾填充为零 |
| 屏幕 | 至少 1 个；从 0 连续平铺到 `node_count`，每屏 `count` 等于根节点 `subtree` |
| STAT 结构 | `size % 20 <= 3` 且末尾填充为零 |
| 状态 | 每个节点的 `state_off` 是 `NONE32` 或有效 STAT 下标；每个视觉变体是 `NONE32` 或有效 VISL 索引 |

`vk_component_state_init()` 在挂载前调用这个审计；OTA 安装通过

### 错误码

| 值 | 名称 | 含义 |
|---|---|---|
| 0 | `VK_GUI_OK` | 成功 |
| 1 | `VK_GUI_E_FORMAT` | 指针/最小大小/头部尺寸非法 |
| 2 | `VK_GUI_E_MAGIC` | magic 不匹配 |
| 3 | `VK_GUI_E_VERSION` | major 版本不支持 |
| 4 | `VK_GUI_E_TRUNCATED` | `total_size` 超过输入 |
| 5 | `VK_GUI_E_CRC` | CRC32 失败 |
| 6 | `VK_GUI_E_TOOMANY` | 节点数超过运行时上限 |
| 7 | `VK_GUI_E_SECTION` | section 边界/对齐/记录大小/填充/子树划界非法 |
| 8 | `VK_GUI_E_REFERENCE` | 引用级完整性审计失败 |

## 运行时使用

```c
vk_gui_ctx_t ctx = {0};
if (vk_gui_session_init(&ctx, blob, size) == VK_GUI_OK) {
    const vk_gui_view_t view = {
        .first = 0, .count = ctx.h->node_count, .viewport = {0, 0, 320, 240}
    };
    vk_gui_render_view(&ctx, &view, vk_gui_node_base_visual, NULL);
}
```

`vk_gui_session_init` 校验并零拷贝挂载数据。上例由调用方选定绘制范围、视口和视觉选择器；
需要动态文本、节点属性或子树几何覆盖时，用 `vk_gui_session_init_with_storage()`
提供调用方持有的缓冲。GUI 核心只认识"节点范围 + 视口"，不认识屏幕。

使用标准页面/状态策略时，改用策略层入口；它在挂载前会做策略审计：

```c
vk_gui_ctx_t ctx = {0};
vk_component_policy_t policy;
if (vk_component_policy_init(&policy, &ctx, &storage, blob, size) == VK_GUI_OK) {
    vk_component_policy_render_to(&policy, &target);       /* 当前屏由 policy 持有 */
}
```

独立产物检查可以直接调用审计接口。只使用核心的应用调用
`vk_gui_blob_audit()`；使用标准策略的应用调用 `vk_component_state_audit()`：

```c
if (vk_component_state_audit(blob, size) != VK_GUI_OK) {
    /* 拒绝安装；旧界面保持不变 */
}
```

会话结束时调用 `vk_gui_session_unload(&ctx)`：触发 leaving 钩子、清除事件绑定与存储、
解除所有借用并保留挂载代次，且可重复调用。`vk_gui_session_reload()` 的语义是 unload + mount；
blob 与 storage 的所有权始终归调用方，运行时只借用。

## 当前边界

| 不支持 | 说明 / 计划 |
|---|---|
| 动画 / 时间轴 | 未做，需要时间轴与插值 |
| 变换（缩放/旋转）| 未做，需要矩阵传播 |
| 运行时布局 | 尺寸和位置全部编译期烘焙 |
| 逐角圆角 / 多层阴影 / 虚线边框 | 需要扩展 draw 接口 |
| 压缩 / 加密 | **不属于 blob 格式**，由产品交付层负责 |

已支持：动态文本（预烘焙字符集内）、纵向滚动、状态变体、九宫格圆角、
A8 单色图、BGRA8888 图片、编译期数据绑定与组件展开。
