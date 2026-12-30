// 下标从 0 开始。插入从尾部腾出空间，删除从缺口开始补位。
export function* shifts(size: number, index: number, mode: 'insert' | 'delete') {
  const delta = mode === 'insert' ? -1 : 1;
  let gap = mode === 'insert' ? size : index;
  while (mode === 'insert' ? gap > index : gap < size - 1) {
    yield { from: gap + delta, to: gap };
    gap += delta;
  }
}

export function* packedRows(n: number, shape: 'lower' | 'band') {
  let offset = 0;
  for (let i = 0; i < n; i++) {
    const lo = shape === 'lower' ? 0 : Math.max(0, i - 1);
    const hi = shape === 'lower' ? i : Math.min(n - 1, i + 1);
    yield { i, lo, hi, offset };
    offset += hi - lo + 1;
  }
}

export function* scan(matrix: number[][], limit: number) {
  let remaining = limit;
  for (const [i, row] of matrix.entries()) {
    for (const [j, v] of row.entries()) {
      const write = v !== 0 && remaining > 0;
      if (write) remaining--;
      yield { i, j, v, write };
    }
  }
}
