// 同权时保留编号较小的顶点，保证回放顺序稳定。
export function nearest(cost: readonly number[], used: readonly boolean[]) {
  let v = -1, best = Infinity;
  for (let i = 0; i < cost.length; i++) {
    if (!used[i] && cost[i] < best) {
      v = i;
      best = cost[i];
    }
  }
  return { v, best };
}

export function outgoing<T extends readonly number[]>(n: number, edges: readonly T[]) {
  const g = Array.from({ length: n }, (): T[] => []);
  for (const e of edges) g[e[0]].push(e);
  return g;
}
