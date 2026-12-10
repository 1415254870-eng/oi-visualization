# OI 算法可视化

中文算法学习网站，按排序、设计思想、动态规划、贪心、图、计算几何、多项式与 FFT、字符串匹配八个部分组织。基于 [DS·Visual](https://github.com/Dxdnsxsty/DSVisualization) 的静态网站和回放引擎。

演示支持播放、暂停、前进、回退、跳转、调速和输入数据；步骤说明和状态同步。新增专题提供伪代码，原有部分演示提供 C++ / Python 代码。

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

包括排序、顺序统计量、优先队列、多路归并；递归、回溯和随机化；流水线、钢管切割、LCS、矩阵链、最优二叉搜索树；活动安排与哈夫曼编码；DFS、BFS、Floyd、最大流、二分匹配；叉积、线段相交、凸包；多项式、DFT、FFT；KMP 和有限自动机匹配。

新增演示采用适合教学的小规模数据，部分问题使用简化模型：例如最优二叉搜索树只包含成功查找权重，流水线换线时间固定为 1，最大流使用四顶点网络，二分匹配使用 2×2 矩阵，有限自动机使用长度为 2 的模式。具体输入约束见各演示提示。背包和单源最短路径的具体类型尚需课件确认。

## 来源与许可

本项目基于 DS·Visual，保留其 [MIT 许可](LICENSE)、[原始 README](UPSTREAM-README.md) 和第三方声明。新增演示为本项目编写；其他参考项目仅用于理解和设计思路。
