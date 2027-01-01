import { lesson } from '../../engine/lesson';
import { gridScene, node } from '../../engine/scene';

export function automatonTrace(input: number[]) {
  const pattern = input.slice(0, 2), text = input.slice(2);
  const m = pattern.length;
  const table = Array.from({ length: m + 1 }, () => Array<number | null>(4).fill(null));
  const hits: number[] = [];
  const { emit, steps } = lesson();
  function show(from: number, c: number, to: number, pos: number) {
    const building = pos < 0, hit = !building && to === m;
    const line = building ? 1 : hit ? 3 : 2;
    const seq = [...pattern.slice(0, from), c].join('');
    emit('line' + line, building ? '构建转移表' : hit ? '匹配成功' : '读取字符', {
      ...gridScene(table.flat().map((v, x) => node('q' + x, v ?? '·', x === from * 4 + c ? 'active' : 'default')), 4),
      machine: { pattern, text, from, to, c, pos, table: table.map(row => [...row]), hits: [...hits] },
    }, { 状态: to, 字符: c, 位置: building ? '—' : pos, 代码行: line },
    building ? `${seq} 的后缀中，能匹配模式前缀的最大长度是 ${to}，填入 δ(${from}, ${c}) = ${to}。`
      : `读入 S[${pos}] = ${c}，从 q${from} 转到 q${to}。` + (hit ? `匹配起点为 ${pos - m + 1}，继续读取后续字符。` : `已匹配前缀长度为 ${to}。`));
  }
  for (let q = 0; q <= m; q++) {
    for (let c = 0; c < 4; c++) {
      const seq = [...pattern.slice(0, q), c];
      let k = Math.min(m, seq.length);
      while (k && !pattern.slice(0, k).every((v, i) => v === seq[seq.length - k + i])) k--;
      table[q][c] = k;
      show(q, c, k, -1);
    }
  }
  let q = 0;
  text.forEach((c, i) => {
    const from = q;
    q = table[from][c]!;
    if (q === m) hits.push(i - m + 1);
    show(from, c, q, i);
  });
  return steps;
}
