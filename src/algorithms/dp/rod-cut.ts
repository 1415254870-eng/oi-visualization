import type { AlgorithmMeta, TraceStep } from '../../engine/types';
import { gridScene, node } from '../../engine/scene';

export const rodCut: AlgorithmMeta = {
  slug: 'dp/rod-cut', title: '钢管切割', chapter: '动态规划', category: 'oi-dp',
  summary: '逐个计算不同长度的最大收益，比较第一段的所有切法。',
  complexity: { time: 'O(n²)', space: 'O(n)' }, difficulty: '入门',
  inputHint: '依次输入长度 1、2、… 的价格（1–8 项，0–99）。',
  defaultInput: [1, 5, 8, 9, 10], input: { min: 0, max: 99, minLen: 1, maxLen: 8 },
  codeLabel: '伪代码', code: { cpp: [
    { text: 'dp[0..n] = 0;', anchor: 'init' },
    { text: 'for (int i = 1; i <= n; i++)', anchor: 'length' },
    { text: '  for (int j = 1; j <= i; j++)', anchor: 'try' },
    { text: '    if (j == 1 || price[j] + dp[i-j] > dp[i]) {', anchor: 'update' },
    { text: '      dp[i] = price[j] + dp[i-j]; first[i] = j;' },
    { text: '    }' },
    { text: 'for (int k = n; k > 0; k -= first[k])', anchor: 'trace' },
    { text: '  print(first[k]);' },
    { text: 'return dp[n];', anchor: 'done' },
  ] },
  doc: [{ heading: '状态与转移', body: 'dp[i] 是长度 i 的钢管能获得的最大收益。枚举第一段长度 j，比较 price[j] + dp[i-j]。' }],
  quiz: [{ q: 'dp[i] 表示什么？', options: ['长度 i 的最大收益', '价格总和'], answer: 0, explain: '它记录长度 i 的最优收益。' }],
  generate: (price) => {
    const n = price.length, dp = Array(n + 1).fill(0), steps: TraceStep[] = [];
    const first = Array<number>(n + 1).fill(0), cuts: number[] = [];
    const emit = (anchor: string, phase: string, caption: string, i: number, j: number) => {
      const nodes = dp.map((v, k) => node(`d${k}`, v, k === i ? 'active' : 'default', `长度 ${k}`));
      steps.push({ id: steps.length, anchor, phase, caption, scene: { ...gridScene(nodes, n + 1), rod: { price, i, j, first: [...first], cuts: [...cuts], anchor } }, vars: { 长度: i, 第一段: j, 当前收益: dp[i] } });
    };
    emit('init', '初始化', '空钢管的收益为 0。', 0, 0);
    for (let i = 1; i <= n; i++) {
      emit('length', '枚举长度', `计算长度 ${i} 的最大收益。`, i, 0);
      for (let j = 1; j <= i; j++) {
        emit('try', '枚举切法', `第一段长度 ${j}，候选收益 ${price[j - 1]} + ${dp[i-j]} = ${price[j - 1] + dp[i-j]}。`, i, j);
        const candidate = price[j - 1] + dp[i-j];
        const better = j === 1 || candidate > dp[i];
        if (better) { dp[i] = candidate; first[i] = j; }
        emit('update', '更新状态', `${better ? '更新' : '保留'} dp[${i}] = ${dp[i]}，第一段取 ${first[i]}。`, i, j);
      }
    }
    for (let k = n; k > 0; k -= first[k]) {
      cuts.push(first[k]);
      emit('trace', '还原切法', `查 first[${k}] = ${first[k]}，取出这一段，剩余长度 ${k - first[k]}。`, k, first[k]);
    }
    emit('done', '完成', `最优切法为 ${cuts.join(' + ')}，最大收益为 ${dp[n]}。`, n, 0);
    return steps;
  },
};
