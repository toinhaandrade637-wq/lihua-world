# 李华，收到请回复 · 三维场景

**[打开三维场景](https://lihua-world.toinhaandrade637.chatgpt.site)**　需使用项目所有者账号。

[科研办公室](https://lihua-world.toinhaandrade637.chatgpt.site/#officeEntry) · [首层平面](https://lihua-world.toinhaandrade637.chatgpt.site/#officePlan) · [二层会议室](https://lihua-world.toinhaandrade637.chatgpt.site/#meeting) · [园区全景](https://lihua-world.toinhaandrade637.chatgpt.site/#dawn) · [李华的家](https://lihua-world.toinhaandrade637.chatgpt.site/#home) · [教室](https://lihua-world.toinhaandrade637.chatgpt.site/#school)

## 使用

- 在办公室门口点「开门」，可以直接看进工作区。切到「门内反打」可同时观察办公室入口和排班室。
- 点「步行」后，视高固定为 1.62 米。用 WASD 或屏幕方向键移动，拖动画面转头，靠近门时门扇自动滑开。退出步行后可用 Q 和 E 升降，自由机位允许穿墙。
- 「路线」可连续查看科研楼南门到排班室、去工位和返回大厅的路径。拖动进度条可以停在转角检查遮挡。
- 「空间」支持楼层剖切和模型表面两点测距。按 H 收起界面，按 R 复位。浏览器地址里的机位标识可直接收藏。
- WebGL 2 显示完整实时材质。兼容模式使用同一模型，固定机位显示预渲染画面，移动时简化阴影和反射。

## 模型与检查

园区采用米制坐标，X 朝东，Y 朝北，Z 向上。科研楼一层和七层环廊可进入，其余楼层保留建筑结构。住宅、老家和教室为独立布景。

此仓库存放浏览器程序、场景搭建代码和测试。完整网格和渲染图仅在私有站点提供。公开源码单独运行时只显示程序生成的园区外景。

- 门的位置、门扇运动与尺寸在 src/doors.js 中定义。装修与室内物件在 src/fitout.js 中。机位在 assets/views.json 中。
- 在有对应模型的工作区运行 node tests/audit.js --save，检查路线、门洞以及电梯停层。再运行 node tests/walking.js，用网页步行控制器实测室内通行和阻挡。
- assets/audit.json 记录已定义路线在适用场景阶段的结果。结果不覆盖任意行走轨迹和所有摄影机角度。
- tools/stage_site.py 将同版网页代码、模型及匹配的机位渲染图同步到独立站点工作区。更新仓库后需要单独发布站点。
