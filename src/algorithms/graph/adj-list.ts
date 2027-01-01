import { lesson } from '../../engine/lesson';
import type { AlgorithmMeta } from '../../engine/types';
import { edge, graphScene, nodeAt } from '../../engine/scene';

const names = ['A', 'B', 'C', 'D', 'E', 'F'];
const pairs = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5]];

export const adjList: AlgorithmMeta = {
  slug: 'graph/adj-list',
  title: '图 · 邻接表构建',
  chapter: '第 8 章 图',
  category: 'ch8',
  summary: '用 vector 保存邻居，按读边顺序依次追加。',
  complexity: { time: 'O(V+E)', space: 'O(V+E)' },
  difficulty: '入门',
  inputHint: '输入顶点数（3–6），观察无向图如何逐条建立邻接表。',
  defaultInput: [6],
  input: { min: 3, max: 6, minLen: 1, maxLen: 1 },
  code: {
    cpp: [
      { text: 'vector<vector<int>> g(n);', anchor: 'init' },
      { text: 'for (auto [u, v] : edges) {', anchor: 'alloc' },
      { text: '    g[u].push_back(v);', anchor: 'link' },
      { text: '    // 无向边还要存反向', anchor: 'allocReverse' },
      { text: '    g[v].push_back(u);', anchor: 'linkReverse' },
      { text: '}', anchor: 'done' },
    ],
    python: [
      { text: 'g = [[] for _ in range(n)]', anchor: 'init' },
      { text: 'for u, v in edges:', anchor: 'alloc' },
      { text: '    g[u].append(v)', anchor: 'link' },
      { text: '    # 无向边还要存反向', anchor: 'allocReverse' },
      { text: '    g[v].append(u)', anchor: 'linkReverse' },
      { text: '# 构建完成', anchor: 'done' },
    ],
  },
  doc: [{ heading: '核心思想', body: '每个顶点用一个 vector 保存邻居。读入无向边 (u, v) 时，先把 v 追加到 g[u]，再把 u 追加到 g[v]。', points: ['稀疏图比邻接矩阵省空间', '下标从 0 开始，遍历顺序与读边顺序一致'] }],
  quiz: [{ q: '无向边 A-B 在邻接表中通常存几次？', options: ['2 次', '1 次', '0 次', '取决于权值'], answer: 0, explain: 'g[A] 追加 B，g[B] 追加 A。' }],
  generate: (input) => {
    const n = input[0];
    const connections = pairs.filter(([a, b]) => a < n && b < n);
    const adj = Array.from({ length: n }, () => [] as number[]);
    const { steps, emit } = lesson();
    const id = (index: number) => `v${index}`;
    const push = (anchor: string, caption: string, hotEdge = -1, current = -1) => {
      const nodes = names.slice(0, n).map((name, i) => nodeAt(
        id(i), name, 0.1 + 0.8 * (i / (n - 1)), i % 2 ? 0.25 : 0.75,
        i === current ? 'active' : adj[i].length > 0 ? 'visited' : 'default', undefined, i === current ? '当前' : undefined,
      ));
      const edges = connections.map(([a, b], index) => {
        const forward = adj[a].includes(b);
        const reverse = adj[b].includes(a);
        if (forward) return { ...edge(id(a), id(b), undefined, 'tree', true), bidirectional: reverse };
        return edge(id(a), id(b), undefined, index === hotEdge ? 'active' : 'default');
      });
      const scene = {
        ...graphScene(nodes, edges), graphTrace: 'adjacency' as const,
        vector: { pairs: connections, index: anchor === 'done' ? connections.length : hotEdge, current,
          reverse: anchor === 'allocReverse' || anchor === 'linkReverse', appended: anchor === 'link' || anchor === 'linkReverse' },
        adjacency: adj.map((neighbors, index) => ({
          vertex: id(index),
          neighbors: neighbors.map(id),
          active: index === current,
          inserted: index === current && ['link', 'linkReverse'].includes(anchor) ? id(neighbors.at(-1)!) : undefined,
        })),
      };
      const adjacency = adj.map((neighbors, i) => `${names[i]}: ${neighbors.map((v) => names[v]).join(', ') || '∅'}`).join('  ');
      emit(anchor, ({ init: '初始化', alloc: '读入边', link: '正向追加', allocReverse: '反向准备', linkReverse: '反向追加', done: '完成' } as Record<string, string>)[anchor], scene, { 邻接表: adjacency, 已存记录: adj.flat().length }, caption);
    };

    push('init', '创建 n 个空 vector。A 对应 0，B 对应 1，依此类推。');
    connections.forEach(([a, b], index) => {
      push('alloc', `读入边 ${names[a]}–${names[b]}，u = ${a}，v = ${b}。先查看 g[${a}] 的末尾。`, index, a);
      adj[a].push(b);
      push('link', `g[${a}].push_back(${b})，${names[b]} 写入下标 ${adj[a].length - 1}。`, index, a);
      push('allocReverse', `这是无向边，还要在 ${names[b]} 的邻居中加入 ${names[a]}。`, index, b);
      adj[b].push(a);
      push('linkReverse', `g[${b}].push_back(${a})，${names[a]} 写入下标 ${adj[b].length - 1}。`, index, b);
    });
    push('done', `${connections.length} 条无向边共存入 ${connections.length * 2} 条记录，每行保持读入顺序。`);
    return steps;
  },
};
