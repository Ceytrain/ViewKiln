# 架构与设备执行

[架构总览](../ARCHITECTURE.md) · [分层图 PDF](ViewKiln.pdf) · [可编辑图稿](ViewKiln.drawio)

图中的服务和平台场景包含提案。具体能力以正文和实测范围为准。

查阅源码时，先初始化子模块。下面的实现链接以完整检出为准。在代码托管页面上，可以先打开[对应子仓库](../CONTRIBUTING.md#source-map)，再从其 `docs/` 进入。

| 关注点 | 入口 |
|---|---|
| 设备执行路径 | [Runtime 源码导览](https://github.com/Ceytrain/ViewKiln-Runtime/blob/main/docs/README.md) · [CLI 与编译器导览](../../docs/README.md) · [移植入口](https://github.com/Ceytrain/ViewKiln-Ports/blob/main/docs/README.md) |
| 应用装载与运行 | [挂载与退出](app-activation.md) · [计时与调度](runtime-timers.md) · [组件清理](timer-effects.md) |
| 有界异步 | [等待与取消](async-execution.md) · [JSON 字段提取](json-stream.md) |
| 设备预算 | [内存供应](memory-supply.md) · [工作区](workspace.md) · [包需求](package-requirements.md) |
| 屏幕与输入 | [视口适配](viewport.md) · [输入图](Input.png) · [交互图](Interaction.png) |
| 平台契约 | [设备能力图](Capabilities.png) · [Web 标准图](Web-Standards.png) |
