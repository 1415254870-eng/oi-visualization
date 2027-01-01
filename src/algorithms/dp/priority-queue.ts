import { lesson } from '../../engine/lesson';
import { arrayScene, node } from '../../engine/scene';
import type { NodeState } from '../../engine/types';

export function priorityTrace(input: number[]) {
  const { steps, emit } = lesson();
  // 保存输入下标作为结点身份，相同值也能分别跟踪。
  const ids: number[] = [], output: number[] = [];
  const value = (i: number) => input[ids[i]];
  const swap = (i: number, j: number) => { [ids[i], ids[j]] = [ids[j], ids[i]]; };
  function show(line: number, phase: string, caption: string, hot: Record<number, NodeState> = {}) {
    const nodes = ids.map((id, i) => node('q' + id, input[id], hot[i]));
    const size = ids.length;
    emit('line' + line, phase, {
      ...arrayScene(nodes, [], input.length),
      heap: { size, queue: { pending: input.slice(size + output.length), output: [...output] } },
    }, { 堆长度: size, 堆顶: size ? value(0) : '—', 已取出: output.join(', ') || '无', 代码行: line }, caption);
  }
  input.forEach((v, id) => {
    let i = ids.push(id) - 1;
    show(0, '插入堆尾', `把 ${v} 放在下标 ${i}。`, { [i]: 'active' });
    while (i > 0) {
      const p = (i - 1) >> 1;
      show(1, '比较父子', `新结点 ${value(i)} ${value(i) > value(p) ? '>' : '≤'} 父结点 ${value(p)}，` +
        (value(i) > value(p) ? '需要上浮。' : '停止上浮。'), { [i]: 'active', [p]: 'compare' });
      if (value(i) <= value(p)) break;
      swap(i, p);
      show(2, '交换上浮', `${v} 从下标 ${i} 上浮到 ${p}。`, { [i]: 'insert', [p]: 'insert' });
      i = p;
    }
  });
  while (ids.length) {
    const top = value(0);
    show(3, '取出堆顶', `堆顶 ${top} 最大，下一步将它移出队列。`,
      ids.length > 1 ? { 0: 'active', [ids.length - 1]: 'compare' } : { 0: 'active' });
    output.push(top);
    const tail = ids.pop()!;
    if (!ids.length) break;
    ids[0] = tail;
    show(4, '堆尾补位', `${top} 出队，堆尾 ${value(0)} 补到根结点。`, { 0: 'insert' });
    let i = 0;
    while (2 * i + 1 < ids.length) {
      let j = 2 * i + 1;
      if (j + 1 < ids.length) {
        show(5, '比较左右孩子', `从 ${value(j)} 和 ${value(j + 1)} 中选出较大的孩子。`,
          { [i]: 'active', [j]: 'compare', [j + 1]: 'compare' });
        if (value(j + 1) > value(j)) j++;
      }
      show(6, '父与较大孩子比较', `父结点 ${value(i)} ${value(i) >= value(j) ? '≥' : '<'} 孩子 ${value(j)}，` +
        (value(i) >= value(j) ? '停止下沉。' : '需要下沉。'), { [i]: 'active', [j]: 'compare' });
      if (value(i) >= value(j)) break;
      swap(i, j);
      show(7, '交换下沉', `${value(j)} 从下标 ${i} 下沉到 ${j}。`, { [i]: 'insert', [j]: 'insert' });
      i = j;
    }
  }
  show(8, '队列已空', `全部出队，顺序为 ${output.join(', ')}。`);
  return steps;
}
