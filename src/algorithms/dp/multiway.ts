import { lesson } from '../../engine/lesson';
import { arrayScene, auxStruct, node } from '../../engine/scene';

export function multiwayTrace(original: number[]) {
  const { steps, emit } = lesson();
  const n = original.length;
  const starts = [0, Math.ceil(n / 3), Math.ceil(2 * n / 3)];
  const ends = [starts[1] - 1, starts[2] - 1, n - 1];
  const heads = [...starts], names = ['i', 'j', 'k'];
  let a = [...original];
  const b: number[] = [];
  const active = (p: number) => heads[p] <= ends[p];
  function show(line: number, phase: string, caption: string, from?: number) {
    const target = line === 3 ? b.length - 1 : b.length;
    const moving = line > 0 && line < 5;
    emit(`line${line}`, phase, {
      ...arrayScene(a.map((v, x) => node('a' + x, v)), [], n),
      aux: auxStruct('辅助数组', a.map((_, x) => node('b' + x, b[x] ?? ''))),
      merge: { original, start: 0, end: n - 1, ends, from,
        heads: moving ? [...heads] : undefined, target: moving ? target : undefined },
    }, {
      ...Object.fromEntries(names.map((name, p) => [name, moving && active(p) ? heads[p] : '—'])),
      t: target, 输出: b.join(', ') || '空',
    }, caption);
  }
  show(0, '划分三段', '按原下标分成三段，颜色区分各段。');
  a = starts.flatMap((l, p) => original.slice(l, ends[p] + 1).sort((x, y) => x - y));
  show(1, '段内排序', '三段各自升序排列，i、j、k 分别指向当前队首。');
  while (b.length < n) {
    const live = [0, 1, 2].filter(active);
    const p = live.reduce((best, q) => a[heads[q]] < a[heads[best]] ? q : best);
    const x = heads[p];
    show(2, '比较队首', live.map(q => `A[${names[q]}] = ${a[heads[q]]}`).join('，') +
      `。取第 ${p + 1} 段的 ${a[x]}，相等时优先取靠前的段。`);
    b.push(a[x]);
    show(3, '写入辅助数组', `把 A[${x}] = ${a[x]} 写入 B[${b.length - 1}]。`, x);
    heads[p]++;
    show(4, '移动指针', `${names[p]} 右移，` + (active(p) ? `指向 ${a[heads[p]]}。` : `第 ${p + 1} 段已取完。`) + `t = ${b.length}。`);
  }
  show(5, '完成', '三段全部取完，B 中是完整的有序序列。');
  return steps;
}
