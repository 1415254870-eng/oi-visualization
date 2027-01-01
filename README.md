# OI 算法可视化

[在线学习](https://1415254870-eng.github.io/oi-visualization/) · [单文件版](https://1415254870-eng.github.io/oi-visualization/standalone.html) · [构建与测试](https://github.com/1415254870-eng/oi-visualization/actions)

中文算法学习网站，共 13 章、74 个交互演示。基于 [DS·Visual](https://github.com/Dxdnsxsty/DSVisualization) 的静态网站和回放引擎。

演示支持播放、暂停、前进、回退、跳转、调速和输入数据；步骤说明和状态同步。新增专题提供伪代码，原有部分演示提供 C++ / Python 代码。

## 项目来源与开发说明

本作业沿用了 [DS·Visual](https://github.com/Dxdnsxsty/DSVisualization) 的网站前端、回放引擎和部分基础算法演示，保留了原项目的 [MIT 许可及版权声明](LICENSE)。

我在与 AI 讨论和协作的过程中开发了新增专题的算法实现与可视化，并对沿用的演示进行了重构。具体改动包括统一记录动画步骤、用显式栈实现二叉树三种深度优先遍历，以及按起点整理有向边。部分基础算法仍沿用上游的计算逻辑和讲解内容。

## 读图练习

- [最长公共子序列](https://1415254870-eng.github.io/oi-visualization/#/algo/dp/lcs-numbers)、[矩阵链乘法](https://1415254870-eng.github.io/oi-visualization/#/algo/dp/matrix-chain)、[最优二叉搜索树](https://1415254870-eng.github.io/oi-visualization/#/algo/dp/optimal-bst)和[流水线调度](https://1415254870-eng.github.io/oi-visualization/#/algo/dp/assembly-line)中，橙色表示读取的子问题，蓝色表示当前结果。圆点表示尚未计算，空白格表示无效区间。
- [凸包边界示例](https://1415254870-eng.github.io/oi-visualization/#/algo/geometry/hull?input=0,0,4,0,4,4,0,4,2,0,2,2)可按 End 跳到结尾。E 在边上，F 在内部。只删顶点时 E 和 F 都保留，删掉整个边界时只剩 F。共线时按两个端点间的往返距离计算周长。
- 流水线调度、活动安排和凸包需要偶数个输入。顺序统计量的首项 k 应在 1 到数据个数之间。

- [广度优先遍历](https://1415254870-eng.github.io/oi-visualization/#/algo/graph/bfs)和[深度优先遍历](https://1415254870-eng.github.io/oi-visualization/#/algo/graph/dfs)可以跳到下一个访问的顶点。对照图下方的队列、调用栈和访问顺序，看看哪些操作会改变访问顺序。
- [Floyd](https://1415254870-eng.github.io/oi-visualization/#/algo/graph/floyd?input=5&step=8) 用蓝色和橙色分别表示到达中转点和离开中转点的路段。对照矩阵里颜色相同的两个数，判断绕路能否更短。蓝橙相间的边在两段中各走一次。
- [最大流](https://1415254870-eng.github.io/oi-visualization/#/algo/graph/max-flow?input=4,3,2,5&step=2)可以在同一步切换「剩余容量」和「流量 / 容量」。沿绿色虚线能撤回先前送出的流量。最后一步用已经满载的出口解释为什么不能继续增加流量。
- [二分匹配](https://1415254870-eng.github.io/oi-visualization/#/algo/graph/bipartite?input=1,1,1,0&step=4)展示先给旧搭档找替代位置、再成对更新的过程。
- [凸包](https://1415254870-eng.github.io/oi-visualization/#/algo/geometry/hull)使用 Graham 扫描。先选最低且最左的基准点，按极角逆时针排序，同角时从近到远。点击表中点名可以回看对应射线，再逐步观察栈顶的左转和弹栈过程。
- [DFT](https://1415254870-eng.github.io/oi-visualization/#/algo/fft/dft)将输入样本和各频率的复数结果分开显示，在「阶段跳转」点击频率编号可跳到该频率的第一步。[FFT](https://1415254870-eng.github.io/oi-visualization/#/algo/fft/fft)依次展示位逆序、蝶形合并与幅度谱。

这些图解演示在 1× 下每步停留 2.4 秒，可随时调速。按空格播放或暂停，左右方向键逐步回看，F 键切换全屏。小屏幕上，自定义数值输入在播放面板下方。

## 使用

需要 Node.js 20 以上：

```sh
npm install
npm run dev
```

`npm run build` 构建静态站点；`npm run standalone` 生成 `dist/standalone.html`。发布至 GitHub Pages 时，在仓库设置中选择 GitHub Actions；已有工作流执行校验、构建和部署。

```sh
npm run validate
npm run test:course
npm run test:examples
npm run standalone
npx playwright install chromium webkit
npm run test:browser
```

## 当前范围

算法地图与侧栏使用同一份章节目录。第一章包括折半插入排序、希尔排序和基数排序等，第五章包括最小生成树、Dijkstra、Bellman–Ford、拓扑排序和关键路径。第九至十三章依次为线性表与链表、栈与队列、矩阵的压缩存储、树与二叉树、查找与哈希。

包括排序、顺序统计量、优先队列、多路归并；递归、回溯和随机化；流水线、钢管切割、LCS、矩阵链、最优二叉搜索树；活动安排与哈夫曼编码；DFS、BFS、Floyd、最大流、二分匹配；叉积、线段相交、凸包；多项式、DFT、FFT；KMP 和有限自动机匹配。

新增演示采用适合教学的小规模数据，部分问题使用简化模型：例如最优二叉搜索树只包含成功查找权重，流水线换线时间固定为 1，最大流使用四顶点网络，二分匹配使用 2×2 矩阵，有限自动机使用长度为 2 的模式。具体输入约束见各演示提示。背包和单源最短路径的具体类型尚需课件确认。
