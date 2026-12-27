<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/viewkiln-white.svg">
    <img src="assets/viewkiln-black.svg" width="236" alt="ViewKiln">
  </picture>
</p>

<p align="center"><strong>The Web, beyond the browser.</strong></p>

<p align="center">
  <a href="https://viewkiln.com/">在线体验</a> ·
  <a href="#第一次运行">快速开始</a> ·
  <a href="demos.md">示例画廊</a> ·
  <a href="web-standards.md">Web 支持范围</a> ·
  <a href="ARCHITECTURE.md">架构</a> ·
  <a href="../README.md">English</a>
</p>

[![800 × 480 的 Runtime 预览，从左至右为日食、手冲咖啡计时器和风扇控制面板](assets/showcase.png)](demos.md)

**ViewKiln 是面向嵌入式设备的 GUI 框架与工具链。** 用 React、Vue 或 HTML 设计界面，直接在微控制器上运行。编译器将支持的布局、图形、动效与交互编译为 `.vkp`。设备上的 C99 Runtime 负责绘制与响应输入，无需安装浏览器。

## 第一次运行

可直接打开[在线体验](https://viewkiln.com/?demo=bloom)。本地开发需要 Node.js 22.13 或更高版本。[官方 CLI 与编译器](licensing.md)采用专有许可，个人和商业产品开发均可免费使用。设备端采用 MIT 许可。安装后用 `vk doctor` 检查环境。如有同名命令，请使用[项目安装](usage.md#install-the-command)。

想直接体验上图中的咖啡计时器？使用本机 Node.js 和 npm 安装这个示例的依赖。

```sh
# 0.4.5 RC1 尚未发布，离线验收见 start.md。以下安装命令供发布后使用。
npm install -g @viewkiln/cli
vk new brew --demo bloom
cd brew
npm ci
vk dev
```

打开终端输出的地址。选择 **2 cups**，观察目标水量从 240 g 变为 480 g。开始冲煮，暂停后拖动进度条，观察水滴落点与液面。这时浏览器里运行的是编译后的应用包。

**也可以从脚手架开始。** 在自己的工作目录执行以下命令，无需开发板。

```sh
vk new panel
vk dev --project panel
```

打开 `panel/src/App.tsx`，改掉 `Focus` 按钮的文字并保存。喜欢 Vue 可以用 `vk new panel --template vue` 创建同名工程，入口为 `src/App.vue`。按 Ctrl+C 退出预览。

## 把界面交给设备

| 你手上有 | 可以先做什么 |
| --- | --- |
| 已有的 React 或 Vue 工程 | 在工程中执行 `vk init` 选择入口，保留原来的构建工具。[工程接入](WEB-FRONTEND.md#接入已有工程) |
| 目标设备描述 | 用 `vk dev --project panel --target board/vk.device.json` 预览，替换为实际路径。[设备数据与命令](DEVICE-DATA.md) |
| 可接收应用的设备 | `vk build --project panel` 生成 `panel/dist-vk/panel.vkp`。确认设备和替换权限后再用 `vk dev --project panel --device` 连接。[实机开发](WEB-FRONTEND.md#保存后预览) |
| 已有的固件工程 | `vk build --project panel --format c -o ui` 导出 `ui/ui_bundle.h`，替换头文件并重新编译固件。[固定应用接入](guides/host-convergence.md#拿到新板先怎样出图) |
| 一块新板 | 先用通用 C99 示例验证首帧和点击，再接入屏幕、输入和时钟。[移植与显示](guides/host-convergence.md) |
| 新产品的 UI 与固件 | `vk new coffee --ui vue --firmware cmake` 建立关联，`vk build --project coffee --format c` 直接导出到固件目录。[工程与产物](guides/CONCEPTS.md) |

## 按问题查阅

| 你想知道 | 文档 |
| --- | --- |
| 现有页面能用哪些特性 | [0.4.5 迁移与 0.4.4 支持分级](frontend-support.md) · [Web 标准对照](web-standards.md) · [编译边界](WEB-FRONTEND.md) · [响应式布局](architecture/viewport.md) |
| 如何与固件协作 | [设备声明与绑定](DEVICE-DATA.md) · [平台服务设计与可选能力](WEB-PLATFORM.md) |
| 板上的资源够不够 | [应用与设备兼容性](architecture/package-requirements.md) · [工作区](architecture/workspace.md) · [外部存储](architecture/memory-supply.md) |
| 运行时怎样处理输入和时间 | [应用生命周期](architecture/app-activation.md) · [计时与调度](architecture/runtime-timers.md) · [执行机制索引](architecture/README.md) |
| 如何理解和修改框架 | [设计原则](TOOLCHAIN.md) · [架构总览](ARCHITECTURE.md) · [编码约定](CODING_STANDARDS.md) · [SDK 构建](CONTRIBUTING.md) |

首次预览请留意编译诊断和目标检查中的待确认项。预览帧率、设备可用内存、面板刷新和触控延迟各有不同的测量方式。限定在实际验证过的设备和交互范围内判断结果。
