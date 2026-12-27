# 用标准 HTML 和 CSS 写设备页面

先查 [Preview 1 支持分级与已知问题](frontend-support.md)，尤其是动态透明度、SVG 曲线和计时。下表按语义列出已覆盖的写法与边界。

从一个 HTML 页面开始，先确认元素、样式和交互是否在支持范围内，再决定如何组织布局。默认按目标屏幕计算尺寸。需要同一份应用包覆盖多种尺寸时，请查看[可选视口范围](architecture/viewport.md)。

[React 与 Vue 工程](WEB-FRONTEND.md) · [设备数据与命令](DEVICE-DATA.md)

## 按页面需求选用

| 页面需求 | 可用写法或已有验证 | 还要注意 |
| --- | --- | --- |
| 容器、文字和按钮 | HTML 文档或片段、React 函数组件、Vue 3 模板。静态文字、数字加单位、条件文字见交互实测 | 直接入口可带一个内联脚本，限已有行为语法，不能与独立行为文件混用。外链脚本、模块、任意 JS 和实时 DOM 查询无通用支持 |
| 普通样式 | 本地样式表、类型、ID、类、属性和结构选择器，支持静态行内与 `!important` | 未覆盖完整层叠与浏览器默认样式。组合选择器上的动效仍受限 |
| 变量和尺寸 | 变量继承、覆盖与回退。宽高可用 `calc((100% - 2rem) / 2)`、`min(100%, 400px)`、`clamp(44px, 12vh, 56px)` | [自适应布局](architecture/viewport.md#css-尺寸表达式)要求每个结果能用现有单轴规则表达 |
| 排列与显隐 | 静态 `display:none`，React、Vue 条件 `display` 和 Vue `v-show`。后续按钮移位并响应点击，Tab 跳过隐藏动作 | 固定尺寸横排、竖排。未验收任意动态网格、内容换行与卸载 |
| [Flex](architecture/viewport.md#常用布局与标量时钟) | <code>flex:1</code>、<code>flex:0 0 auto</code>、百分比 basis、反向、换行、跨行对齐与 order | order 作用于布局，重叠处的绘制次序和焦点次序未验收。未覆盖完整固有最小尺寸算法 |
| [Grid](architecture/viewport.md#常用布局与标量时钟) | px 和 fr 列，行可用 px、fr、auto，正整数起止线、span、隐式行及按行稠密填空 | 显式轨道每轴 1 至 24 条。指定起始行须同时给出起始列。未支持隐式扩列、自动列流、命名区域、auto-fit 和 subgrid |
| [过渡](architecture/viewport.md#共享进度的多属性布局过渡) | [标量时钟](architecture/viewport.md#常用布局与标量时钟)支持打断和反向。固定视口可在同一节点联动宽高、内边距与间距，已验按下子项、Flex 换行、Grid 和命中 | 共享同一触发、时长和有界缓动，零延迟，整数 px 端点。非线性布局需要新版 Runtime。独立布局时钟和 `auto` 端点未支持 |
| 按钮与复选框 | 点击、动态禁用、布尔复选框、Vue 单次点击已有交互记录 | 复选框的双向绑定仅覆盖已验布尔场景 |
| 单选下拉框 | 静态纯文字选项。HTML 和 Vue 模板可用 `selected`，React 用 `defaultValue`。默认选中首个可用项。可禁用整框或某项 | 以能放下的短菜单为限。多选、`size` 和任意改变回调暂不支持。表单提交、长列表滚动、键盘选项导航未验收 |
| 选择与状态联动 | React `value` 或 `checked` 配合 `onChange`，Vue 3 `v-model`。下拉和单选组共享状态，文字、禁用与外部重置同步 | 已验证静态字符串选项。布尔复选框维持原有支持 |
| 文本编辑与本地表单 | HTML 单行、多行、只读、禁用、文本重置。React 受控文本和 Vue 3 `v-model` 支持回显、校验、提交与重置 | 按页面长度规划，实测 100 和 512 单元，字形需可用。未覆盖 IME、默认导航、任意校验和设备字符串持久化 |
| 图片、图标和动画 | 多文件工程覆盖静态资源，[动画规范](../docs/protocol/css-motion.md)记录部分过渡和关键帧 | 任意 SVG 滤镜、动态路径、动画库及动画中的命中行为未全面验收 |

## 页面怎么写

```html
<style>
  .panel { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; width: 240px; }
</style>
<div>
  <div class="panel"><div>In</div><div>Out</div></div>
  <select>
    <option value="a">Auto</option>
    <option value="b">Manual</option>
  </select>
</div>
```

React 用 `className` 和普通 CSS 导入。初始选中第二项可写 `<select defaultValue="b">`。Vue 可将相同标记放在 `<template>` 内，把 `<style>` 放在模板外。上面的组合片段也已用 HTML 入口在模拟器检查，In 和 Out 分列，点击可选 Manual。

**分工**　框架入口保留元素语义。共享编译器预先确定初始项、选项文字、禁用项和点击目标，生成打开浮层、切换显示、切换选中、关闭浮层的操作。等宽列用已有网格布局。运行时接收输入并执行这些操作。C 宿主无需知道页面中有多少个下拉框，也不用注册同名能力。本次没有新增运行时指令、包格式或固件回调。
