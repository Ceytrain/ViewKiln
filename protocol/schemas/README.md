# schemas

跨语言格式和属性约定。调整格式时同步生成受影响的声明，运行 vk abi --check。

[formats.json](formats.json) 定义协议标记与版本映射。使用逻辑名称引用分段，通过同一张表生成 Rust 和 C 常量。

[property.json](property.json) · [vku.json](vku.json) · [viewkiln.d.ts](viewkiln.d.ts) · [vkb.json](vkb.json)

[上级目录](../../README.md)

[host-layout.json](host-layout.json) 记录 Host 结构和可选连续图形实例的 ABI 尺寸。场景实例在应用工作区内，按需预留。修改时核对目标 C 类型与编译器预算。

VKB 的 CLOCK_MS 读取本次事件相对应用起点的单调毫秒数，按 2³¹ 取模。含该指令的包需要 VKB1.clockMs。连续计时的相邻有效采样必须相隔小于 2³¹ ms。详见[时间边界与兼容性](../../docs/protocol/behavior-vkb1.md#应用经过时间)。

VKB 的 UNIT_BYTE 指令读取栈顶有符号整数，将它按正整数立即数归一化到 0 至 255，越界夹紧，正中间向上取整。设备用 appFormats 声明 VKB1.unitByte。MUL_DIV 从栈中读取两个有符号整数，以宽中间值相乘后除以正整数立即数，取最近整数，半整数向正无穷方向取整，结果超出 i32 时执行失败。含该指令的包还须确认 VKB1.mulDiv。旧包读取方式不变，未声明该能力的设备不能直接推送含此指令的包。effectId 的 1 至 8 由普通行为层解释，9 仅供连续场景使用。
