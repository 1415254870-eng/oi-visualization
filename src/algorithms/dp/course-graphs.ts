import { edge, graphScene, makeStep, node, nodeAt } from '../../engine/scene';
import type { EdgeState, PlanePoint, Scene, SceneEdge, ScenePlane, SceneTeaching, TraceStep } from '../../engine/types';

type Vars = TraceStep['vars'];
type Legend = NonNullable<SceneTeaching['legend']>;
type Fact = NonNullable<SceneTeaching['facts']>[number];
const fact = (label: string, value: string | number): Fact => ({ label, value: String(value) });

function step(steps: TraceStep[], line: number, phase: string, scene: Scene, title: string,
  detail: string, legend: Legend, facts: Fact[] = [], vars: Vars = {}) {
  steps.push(makeStep(steps.length, `line${line}`, phase,
    { ...scene, teaching: { title, detail, legend, facts } }, vars, title + '。' + detail));
}

type Point = PlanePoint & { id: string };
const pointName = (p: Point) => p.id;
const cross = (a: PlanePoint, b: PlanePoint, c: PlanePoint) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const direction = (value: number) => value > 0 ? '左转' : value < 0 ? '右转' : '共线';
const label = (p: PlanePoint) => `(${p.x}, ${p.y})`;
const segment = (a: Point, b: Point, state: EdgeState, directed = false) =>
  edge(a.id, b.id, undefined, state, directed);

function readPoints(input: number[]): Point[] {
  return Array.from({ length: Math.floor(input.length / 2) }, (_, i) =>
    ({ id: String.fromCharCode(65 + i), x: input[2 * i], y: input[2 * i + 1] }));
}

function plane(points: Point[], edges: SceneEdge[], active: Point[] = [],
  guides: Omit<ScenePlane, 'coordinates'> = {}): Scene {
  return {
    ...graphScene(points.map(p => node(p.id, p.id, active.includes(p) ? 'active' : 'default', label(p))), edges),
    plane: { coordinates: Object.fromEntries(points.map(p => [p.id, { x: p.x, y: p.y }])), ...guides },
  };
}

export function crossTrace(input: number[]): TraceStep[] {
  const points = readPoints(input), [a, b, c] = points;
  const steps: TraceStep[] = [];
  const legend: Legend = [{ state: 'active', label: '起始方向 A → B' }, { state: 'candidate', label: '目标方向 A → C' }];
  const edges = [segment(a, b, 'active', true), segment(a, c, 'candidate', true)];
  const x = b.x - a.x, y = b.y - a.y, u = c.x - a.x, v = c.y - a.y;
  const area = cross(a, b, c);
  step(steps, 0, '找方向', plane(points, edges, [a]), '以 A 为转动的起点',
    '先顺着蓝色箭头看向 B，再朝橙色箭头指向的 C 转动。', legend,
    [fact('起点 A', label(a)), fact('方向 AB 指向', label(b)), fact('方向 AC 指向', label(c))]);
  step(steps, 0, '找方向', plane(points, edges, points), '读出两个向量的横向和纵向变化',
    '每个向量都用终点坐标减去起点 A 的坐标。', legend,
    [fact('向量 AB', label({ x, y })), fact('向量 AC', label({ x: u, y: v }))]);
  step(steps, 1, '算叉积', plane(points, edges, points), '交叉相乘，再相减',
    '只需要看叉积的正负，便能判断旋转方向。', legend,
    [fact('AB.x × AC.y − AB.y × AC.x', `(${x} × ${v}) − (${y} × ${u}) = ${area}`)]);
  const zero = (x === 0 && y === 0) || (u === 0 && v === 0);
  const detail = zero
    ? '其中一条向量长度为 0，叉积为 0，无法定义旋转方向。'
    : area === 0 ? '两条向量在同一条直线上。'
    : area > 0 ? '从蓝色箭头转向橙色箭头，最短转动方向是逆时针。'
    : '从蓝色箭头转向橙色箭头，最短转动方向是顺时针。';
  step(steps, 2, '得结论', plane(points, edges, [c]), zero ? '叉积为 0，有向量长度为 0' : `叉积为 ${area}，判定为${direction(area)}`,
    detail, legend, [fact('判定规则', '正数左转，负数右转，零为共线')], { 叉积: area });
  return steps;
}

function side(value: number) {
  return value > 0 ? '在左侧' : value < 0 ? '在右侧' : '在直线上';
}

export function intersectionTrace(input: number[]): TraceStep[] {
  const points = readPoints(input), [a, b, c, d] = points, steps: TraceStep[] = [];
  const legend: Legend = [{ state: 'active', label: '线段 AB' }, { state: 'candidate', label: '线段 CD' }];
  const edges = [segment(a, b, 'active'), segment(c, d, 'candidate')];
  const c1 = cross(a, b, c), c2 = cross(a, b, d), c3 = cross(c, d, a), c4 = cross(c, d, b);
  const overlap = (a: number, b: number, c: number, d: number) =>
    Math.max(Math.min(a, b), Math.min(c, d)) <= Math.min(Math.max(a, b), Math.max(c, d));
  const boxesOverlap = overlap(a.x, b.x, c.x, d.x) && overlap(a.y, b.y, c.y, d.y);
  const abStraddles = c1 * c2 <= 0, cdStraddles = c3 * c4 <= 0;
  const intersects = boxesOverlap && abStraddles && cdStraddles;
  const boxes: ScenePlane['boxes'] = [
    { from: a.id, to: b.id, state: 'active' }, { from: c.id, to: d.id, state: 'candidate' },
  ];
  step(steps, 0, '判断方向', plane(points, edges, [c, d]), '沿 A → B 看 C、D 在哪一侧',
    '叉积的正负表示两侧，叉积为 0 表示点在直线上。', legend,
    [fact('C 相对 AB', `${side(c1)}（${c1}）`), fact('D 相对 AB', `${side(c2)}（${c2}）`)]);
  step(steps, 0, '判断方向', plane(points, edges, [a, b]), '再沿 C → D 看 A、B 在哪一侧',
    '相交时，两个端点应在对方直线两侧，或至少有一个端点在直线上。', legend,
    [fact('A 相对 CD', `${side(c3)}（${c3}）`), fact('B 相对 CD', `${side(c4)}（${c4}）`)]);
  step(steps, 1, '检查范围', plane(points, edges, [], { boxes }), '比较两条线段的坐标范围',
    '框住每条线段，横向与纵向都要有重叠。这个检查能区分共线但分开的线段。', legend,
    [fact('包围盒', boxesOverlap ? '有重叠（含边界接触）' : '没有重叠')]);
  const denominator = c1 - c2;
  const intersection = intersects && denominator !== 0
    ? { x: c.x + (d.x - c.x) * c1 / denominator, y: c.y + (d.y - c.y) * c1 / denominator }
    : undefined;
  const reason = intersects
    ? intersection ? '两次方向判断与范围检查均通过，绿色圆点标出交点。'
      : '两条线段在同一直线上，且范围有重叠或端点接触。'
    : !boxesOverlap ? '两条线段的坐标范围分开，延长线相交也不算线段相交。'
      : '有一条线段的两个端点在对方直线同一侧。';
  step(steps, 2, '得结论', plane(points, edges, [], { intersection }),
    intersects ? '两条线段相交' : '两条线段不相交', reason, legend,
    [fact('C、D 对 AB', abStraddles ? '通过' : '同侧'), fact('A、B 对 CD', cdStraddles ? '通过' : '同侧'),
      fact('坐标范围', boxesOverlap ? '通过' : '分开')]);
  return steps;
}

export function hullTrace(input: number[]): TraceStep[] {
  const unique = new Map<string, Point>();
  for (const p of readPoints(input)) {
    if (!unique.has(label(p))) unique.set(label(p), p);
  }
  const points = [...unique.values()];
  const pivot = points.reduce((a, b) => b.y < a.y || (b.y === a.y && b.x < a.x) ? b : a);
  const steps: TraceStep[] = [];
  const chain = (ps: Point[]) => ps.map(pointName).join(' → ');
  const boundary = (ps: Point[]) => ps.slice(1).map((p, i) => segment(ps[i], p, 'tree'));
  const distance2 = (p: Point) => (p.x - pivot.x) ** 2 + (p.y - pivot.y) ** 2;
  const others = points.filter(p => p !== pivot);
  step(steps, 0, '选基准点', plane(points, [], [pivot]), `选 ${pivot.id} ${label(pivot)} 为基准点`,
    '先去重，再选纵坐标最小的点。同高时选最左侧的点。', [],
    [fact('基准点', pivot.id), fact('排序前', chain(others) || '—')]);
  if (!others.length) {
    step(steps, 4, '得结论', plane(points, [], points), '凸包顶点只有一个', '所有输入坐标都重合，去重后只剩一个点。', [], [fact('凸包顶点', chain(points))], {顶点数:1, 周长:0});
    return steps;
  }

  // All rays lie in [0, π). Compare exact cross products, never rounded display angles.
  const ordered = others.sort((a, b) => -cross(pivot, a, b) || distance2(a) - distance2(b));
  const rows = ordered.map(p => ({
    id: p.id, distance2: distance2(p),
    degrees: Number((Math.atan2(p.y - pivot.y, p.x - pivot.x) * 180 / Math.PI).toFixed(2)),
  }));
  const polar = { pivot: pivot.id, rows };
  ordered.forEach((p, i) => {
    const same = (i > 0 && !cross(pivot, ordered[i-1], p)) ||
      (i + 1 < ordered.length && !cross(pivot, p, ordered[i+1]));
    const guides = { polar: { ...polar, current: p.id, sweep: true } };
    step(steps, 1, '极角排序', plane(points, [], [pivot, p], guides),
      `第 ${i+1} 个点 · ${p.id} 的极角为 ${rows[i].degrees}°`,
      same ? '同一条射线上的点按距离从近到远排列。扫描时会弹出较近的共线点。'
        : '以向右的水平射线为 0°，按逆时针顺序排列。用叉积比较方向，角度仅用于显示。',
      [{state:'active', label:'水平基准线'}, {state:'candidate', label:'当前射线'}],
      [fact('基准点', pivot.id), fact('相对坐标', label({x:p.x-pivot.x, y:p.y-pivot.y})), fact('距离平方', rows[i].distance2)],
      {基准点:pivot.id, 当前点:p.id, 极角:rows[i].degrees, 距离平方:rows[i].distance2});
  });

  const hull = [pivot];
  const legend: Legend = [
    { state: 'tree', label: '已保留的边界' }, { state: 'active', label: '本次转向的第一段' },
    { state: 'candidate', label: '正在尝试的连接' },
  ];
  const facts = () => [fact('扫描栈', chain(hull))];
  for (const p of ordered) {
    const frame = (focus: Point[], extra: SceneEdge[] = []) => plane(points,
      [...boundary(hull), ...extra], focus, {polar: {...polar, current: p.id}});
    while (hull.length >= 2) {
      const a = hull.at(-2)!, b = hull.at(-1)!;
      const turn = cross(a, b, p);
      step(steps, 2, 'Graham 扫描', frame([a, b, p], [segment(a, b, 'active'), segment(b, p, 'candidate')]),
        `试着从 ${a.id} 经 ${b.id} 连到 ${p.id}`,
        turn > 0 ? '这个拐弯向左，保留中间的点。' : '这里没有向左转，中间的点需要弹出。',
        legend, [...facts(), fact('叉积', `${turn}（${direction(turn)}）`)]);
      if (turn > 0) break;
      hull.pop();
      step(steps, 2, 'Graham 扫描', frame([p]), `弹出 ${b.id}`,
        '若栈中还剩至少两个点，继续检查转向。', legend, facts());
    }
    hull.push(p);
    step(steps, 3, 'Graham 扫描', frame([p]), `${p.id} 入栈`,
      '绿色连线显示到目前为止保留的边界。', legend, facts());
  }

  // A second linear scan keeps collinear boundary samples. Walk the final ray back toward the pivot.
  const last = ordered.at(-1)!;
  let tail = ordered.length - 1;
  while (tail > 0 && cross(pivot, ordered[tail-1], last) === 0) tail--;
  const inclusive = [pivot];
  for (const p of [...ordered.slice(0, tail), ...ordered.slice(tail).reverse()]) {
    while (inclusive.length >= 2 && cross(inclusive.at(-2)!, inclusive.at(-1)!, p) < 0) inclusive.pop();
    inclusive.push(p);
  }
  const onBoundary = new Set(inclusive);
  const vertices = new Set(hull);
  const middle = points.filter(p => onBoundary.has(p) && !vertices.has(p));
  const inside = points.filter(p => !onBoundary.has(p));
  const perimeter = hull.reduce((sum, p, i) => {
    const q = hull[(i+1) % hull.length];
    return sum + Math.hypot(p.x-q.x, p.y-q.y);
  }, 0).toFixed(2);
  const final = plane(points, [...boundary(hull), ...(hull.length > 2 ? [segment(hull.at(-1)!, hull[0], 'tree')] : [])], hull, { polar });
  final.nodes.forEach((n, i) => {
    if (!vertices.has(points[i])) {
      n.state = onBoundary.has(points[i]) ? 'compare' : 'default';
      n.label = onBoundary.has(points[i]) ? '边上共线' : '内部';
    }
  });
  const detail = hull.length === 2 ? '所有点共线，仅保留两端。按往返计算长度。'
    : '按逆时针连接顶点，再从末点回到起点。边上的共线点不计入顶点。';
  step(steps, 4, '得结论', final, '凸包顶点已确定', detail,
    [{state:'tree', label:'凸包顶点'}, ...(middle.length ? [{state:'candidate' as const, label:'边上共线点'}] : []),
      ...(inside.length ? [{state:'default' as const, label:'内部点'}] : [])],
    [fact('凸包顶点', chain(hull)), fact('去掉边界后剩余', inside.map(pointName).join('、') || '无'), fact('周长', perimeter)],
    {顶点数:hull.length, 边上共线点:middle.map(pointName).join('、') || '无', 内部点数:inside.length, 周长:perimeter});
  return steps;
}

export function maxFlowTrace(input: number[]): TraceStep[] {
  const steps: TraceStep[] = [], names = ['s', 'a', 'b', 't'];
  const capacities: { from: string; to: string; capacity: number }[] = [];
  const residual = Array.from({ length: 4 }, () => Array<number>(4).fill(0));
  for (const [u, v, c] of [[0, 1, input[0]], [0, 2, input[1]], [1, 3, input[2]], [2, 3, input[3]], [1, 2, 1]]) {
    residual[u][v] = c;
    capacities.push({ from: names[u], to: names[v], capacity: c });
  }
  const legend: Legend = [
    { state: 'active', label: '本轮通路' }, { state: 'candidate', label: '瓶颈' },
    { state: 'tree', label: '可撤回' }, { state: 'removed', label: '已用满' },
  ];
  const coords = [[0.08, 0.5], [0.50, 0.08], [0.50, 0.92], [0.92, 0.5]];
  let total = 0;
  const draw = (path: number[] = [], amount?: number, updated = false, reachable?: string[]): Scene => {
    const pathEdges = path.slice(1).map((v, i) => [path[i], v]);
    const nodes = names.map((name, i) => nodeAt(name, name, ...coords[i] as [number, number],
      path.includes(i) ? 'active' : 'default', i === 0 ? '源点' : i === 3 ? '汇点' : undefined));
    const edges: SceneEdge[] = [];
    for (let u = 0; u < names.length; u++) for (let v = 0; v < names.length; v++) {
      const value = residual[u][v];
      const forward = pathEdges.some(([from, to]) => from === u && to === v);
      const reverse = updated && pathEdges.some(([from, to]) => from === v && to === u);
      if (value === 0 && !capacities.some(e => e.from === names[u] && e.to === names[v]) && !forward) continue;
      const state = value === 0 ? 'removed' : forward ? (!updated && value === amount ? 'candidate' : 'active') : reverse ? 'tree' : 'default';
      edges.push(edge(names[u], names[v], String(value), state, true));
    }
    const channels = capacities.map(c => ({
      ...c, used: c.capacity - residual[names.indexOf(c.from)][names.indexOf(c.to)],
    }));
    return { ...graphScene(nodes, edges), flow: { route: path.map(v => names[v]), total, sent: updated, channels, reachable } };
  };
  step(steps, 0, '准备', draw(), '从源点 s 向汇点 t 送流量',
    '从 s 沿箭头走到 t。数字是这条边还能通过的流量，遇到 0 就不能再走。', legend, [fact('起点', 's'), fact('终点', 't'), fact('目标', '让总流量尽量大')], { 总流量: total });
  const labels = (vs: number[]) => vs.map(v => names[v]);
  const neighbors = (u: number) => names.map((_, i) => i).filter(v =>
    residual[u][v] > 0 || capacities.some(e => e.from === names[u] && e.to === names[v]));
  const skip = (u: number, v: number) => residual[u][v] === 0
    ? '剩余容量为 0，不能通过。' : `${names[v]} 已经发现，跳过这条边。`;
  let round = 0;
  function record(mode: 'BFS' | 'DFS', pending: number[], seen: number[], title: string,
    detail: string, u?: number, v?: number) {
    const scene = draw();
    const current = u === undefined ? undefined : names[u];
    const probe: [string, string] | undefined = current && v !== undefined ? [current, names[v]] : undefined;
    scene.flow!.search = { mode, pending: labels(pending), seen: labels(seen), current, probe };
    const bfs = mode === 'BFS';
    const facts = [fact(bfs ? '搜索轮次' : '源点侧 S', bfs ? round : labels(seen).join('、')),
      fact('当前顶点', current ?? '—')];
    if (probe) facts.push(fact(probe.join(' → ') + ' 剩余容量', residual[u!][v!]));
    step(steps, bfs ? 1 : 3, bfs ? 'BFS 找路' : 'DFS 求割', scene, title, detail,
      [{state:'active', label:'当前顶点'}, {state:'candidate', label:'检查的边'}, {state:'tree', label:'已发现'}],
      facts, { 总流量: total, 当前顶点: current ?? '—', 已发现: labels(seen).join(' ') });
  }
  while (true) {
    round++;
    const prev = Array<number>(4).fill(-1), queue = [0], seen = [0];
    prev[0] = 0;
    record('BFS', queue, seen, 'BFS · s 入队', '从源点重新搜索。先入队的顶点先扩展。');
    while (queue.length && prev[3] === -1) {
      const u = queue.shift()!;
      record('BFS', queue, seen, `BFS · ${names[u]} 出队`, '依次检查出边，只沿剩余容量为正的边前进。', u);
      for (const v of neighbors(u)) {
        const arc = `${names[u]} → ${names[v]}`;
        if (!residual[u][v] || prev[v] !== -1) {
          record('BFS', queue, seen, `跳过 ${arc}`, skip(u, v), u, v);
          continue;
        }
        prev[v] = u;
        queue.push(v);
        seen.push(v);
        record('BFS', queue, seen, `${arc} · ${names[v]} 入队`,
          `记录 ${names[v]} 的前驱为 ${names[u]}。` + (v === 3 ? '找到汇点，沿前驱回溯增广路。' : '继续检查当前顶点的出边。'), u, v);
        if (v === 3) break;
      }
    }
    if (prev[3] === -1) {
      record('BFS', queue, seen, '队列已空，汇点不可达', '没有增广路。保留最终残量网络，用 DFS 重新标出源点侧。');
      const stack: number[] = [], visited: number[] = [];
      function dfs(u: number, parent?: number) {
        stack.push(u);
        visited.push(u);
        record('DFS', stack, visited, `DFS · ${names[u]} 入栈`, `把 ${names[u]} 加入源点侧 S，优先沿一条可走的边深入。`, u);
        for (const v of neighbors(u)) {
          const arc = `${names[u]} → ${names[v]}`;
          const blocked = !residual[u][v] || visited.includes(v);
          record('DFS', stack, visited, (blocked ? '跳过 ' : '深入 ') + arc,
            blocked ? skip(u, v) : '剩余容量为正，目标尚未访问，递归访问它。', u, v);
          if (!blocked) dfs(v, u);
        }
        stack.pop();
        record('DFS', stack, visited, `DFS · ${names[u]} 出栈`, parent === undefined
          ? '搜索结束。已发现的顶点组成 S，其余顶点组成 T。'
          : `回退到 ${names[parent]}，继续检查其余出边。已访问标记保留。`, parent);
      }
      dfs(0);
      const reachable = labels(visited);
      const cut = capacities.filter(e => reachable.includes(e.from) && !reachable.includes(e.to));
      const bound = cut.map(e => e.capacity).join(' + ');
      step(steps, 4, '最小割', draw([], undefined, false, reachable), `最大流 = 最小割容量 = ${total}`,
        `S = {${reachable.join(', ')}}，T = {${names.filter(n => !reachable.includes(n)).join(', ')}}。仅累加原图从 S 指向 T 的橙色边的容量。`,
        [{ state: 'candidate', label: '已用满的出口' }, { state: 'active', label: '从 s 可达' }],
        [fact('出口', cut.map(e => e.from + '→' + e.to).join('、')), fact('出口容量之和', `${bound} = ${total}`), fact('最大流', total)], { 总流量: total });
      break;
    }
    const path = [3];
    let amount = Infinity;
    for (let v = 3; v !== 0; v = prev[v]) {
      amount = Math.min(amount, residual[prev[v]][v]);
      path.push(prev[v]);
    }
    path.reverse();
    const route = path.map(v => names[v]).join(' → ');
    const limits = path.slice(1).map((v, i) => residual[path[i]][v]);
    step(steps, 1, '找路', draw(path, amount), `找到通路　${route}`,
      '沿路的每条边都要能通过。橙色边剩得最少，决定本轮最多能送多少。', legend,
      [fact('沿途余量', limits.join(' → ')), fact('本轮最多可送', `min(${limits.join(', ')}) = ${amount}`), fact('送出后总流量', `${total} + ${amount} = ${total + amount}`)], { 总流量: total, 瓶颈: amount });
    const changes: Fact[] = [];
    for (let i = 1; i < path.length; i++) {
      const u = path[i - 1], v = path[i], before = residual[u][v], back = residual[v][u];
      residual[u][v] -= amount;
      residual[v][u] += amount;
      changes.push(fact(`${names[u]}→${names[v]} / ${names[v]}→${names[u]}`, `${before} → ${residual[u][v]} / ${back} → ${residual[v][u]}`));
    }
    total += amount;
    step(steps, 2, '更新余量', draw(path, amount, true), `沿 ${route} 送出 ${amount} 单位流量`,
      `每条正向边少 ${amount}，反向边多 ${amount}。绿色虚线表示以后能撤回多少，改走另一条路。`, legend,
      changes, { 总流量: total, 本轮增加: amount });
  }
  return steps;
}

export function matchingTrace(input: number[]): TraceStep[] {
  const steps: TraceStep[] = [], match = [-1, -1];
  const legend: Legend = [
    { state: 'tree', label: '已配对' }, { state: 'candidate', label: '正在尝试' },
    { state: 'default', label: '允许配对' },
  ];
  type Pair = [number, number];
  const routeNames = (path: Pair[]) => path.flatMap(([l, r]) => [`L${l + 1}`, `R${r + 1}`]);
  const draw = (focus: Pair[] = []): Scene => ({
    matching: { route: routeNames(focus) },
    ...graphScene(
      [0, 1, 2, 3].map(i => {
        const left = i < 2, idx = i % 2;
        const name = (left ? 'L' : 'R') + (idx + 1);
        return nodeAt(name, name, left ? 0.15 : 0.85, idx === 0 ? 0.2 : 0.8,
          focus.some(pair => pair[left ? 0 : 1] === idx) ? 'active' : 'default');
      }),
      input.flatMap((allowed, i) => {
        if (!allowed) return [];
        const u = Math.floor(i / 2), v = i % 2;
        const state = focus.some(([l, r]) => l === u && r === v) ? 'candidate' : match[v] === u ? 'tree' : 'default';
        return [edge(`L${u + 1}`, `R${v + 1}`, undefined, state)];
      })),
  });
  const result = () => match.flatMap((u, v) => u === -1 ? [] : [`L${u + 1} ↔ R${v + 1}`]).join('，') || '无';
  step(steps, 0, '准备', draw(), '给左边的 L 找右边的 R', '只有连线两端的点才能配对。每个点最多用一次，试着让配对数尽可能多。', legend,
    [fact('可选连线', input.filter(Boolean).length), fact('当前配对', result())]);
  for (let start = 0; start < 2; start++) {
    const seen = [false, false];
    function search(u: number, path: Pair[]): Pair[] | undefined {
      for (let v = 0; v < 2; v++) if (input[u * 2 + v] && !seen[v]) {
        seen[v] = true;
        const route: Pair[] = [...path, [u, v]];
        step(steps, path.length ? 2 : 1, '找配对', draw(route), path.length ? `尝试把 L${u + 1} 换到 R${v + 1}` : `试试让 L${u + 1} 和 R${v + 1} 配对`,
          match[v] === -1 ? '这个右侧点还空着，找到了可以增加配对的办法。'
            : `R${v + 1} 已经配给 L${match[v] + 1}，先看看它能不能换一个伙伴。`,
          legend, [fact('当前配对', result()), fact('尝试顺序', routeNames(route).join(' → '))]);
        if (match[v] === -1) return route;
        const alternative = search(match[v], route);
        if (alternative) return alternative;
      }
    }
    const path = search(start, []);
    if (!path) {
      step(steps, 2, '找配对', draw(), `L${start + 1} 暂时无法加入`,
        seen.some(Boolean) ? '所有可选伙伴都已有配对，且无法再换到空位。' : '这个点没有连到右边的任何点。', legend, [fact('当前配对', result())]);
      continue;
    }
    const before = result();
    for (const [u, v] of path) match[v] = u;
    step(steps, 3, '更新配对', draw(), path.length === 1 ? '加入一对' : '调整旧配对，再加入一对',
      path.length === 1 ? '目标还空着，直接配对。绿色实线表示配对成功。'
        : `让 L${path[1][0] + 1} 改配 R${path[1][1] + 1}，腾出 R${path[0][1] + 1} 给 L${start + 1}。这样就多配成了一对。`, legend,
      [fact('更新前', before), fact('更新后', result())]);
  }
  const count = match.filter(x => x !== -1).length;
  step(steps, 3, '得结论', draw(), `最大匹配数为 ${count}`, '每条绿色实线表示一对，任何两个配对都不共享点。',
    legend, [fact('最终配对', result())]);
  return steps;
}

type Complex = { re: number; im: number };
const fmt = (z: Complex) =>
  `${(Math.abs(z.re) < 0.005 ? 0 : z.re).toFixed(2)} ${z.im >= -0.005 ? '+' : '−'} ${Math.abs(z.im).toFixed(2)}i`;
function short(z: Complex) {
  const re = Number(z.re.toFixed(2)), im = Number(z.im.toFixed(2));
  if (!im) return String(re);
  const imaginary = Math.abs(im) === 1 ? 'i' : `${Math.abs(im)}i`;
  return `${re || ''}${im < 0 ? '−' : re ? '+' : ''}${imaginary}`;
}

export function dftTrace(input: number[]): TraceStep[] {
  const steps: TraceStep[] = [];
  const n = input.length;
  const sums = input.map(() => ({ re: 0, im: 0 }));
  const snapshot = (k: number, sample: number | null, addition?: NonNullable<Scene['dft']>['addition']): Scene => ({
    kind: 'array', dft: { input: [...input], sample, k, values: sums.slice(), addition },
    nodes: sums.map((z, i) => node(`v${i}`, fmt(z), i < k ? 'sorted' : i === k ? 'active' : 'default')),
    note: sample === null ? `${n} 个频率` : `样本 ${sample + 1} / ${n}`,
  });
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) {
      const angle = -2 * Math.PI * j * k / n;
      const term = { re: input[j] * Math.cos(angle), im: input[j] * Math.sin(angle) };
      const before = sums[k];
      sums[k] = { re: before.re + term.re, im: before.im + term.im };
      const title = `计算 X[${k}]，读入 x[${j}] = ${input[j]}`;
      const detail = k === 0 ? '频率为 0 时，直接把样本值加到实部。'
        : `本次加上 ${fmt(term)}，${j === n - 1 ? '这个频率的样本已全部累加。' : '蓝框显示累加后的复数。'}`;
      step(steps, 1, `频率 ${k}`, snapshot(k, j, { before, term, angle }), title, detail, [], [],
        { 频率: k, 样本: j, 本次加上: fmt(term), 当前结果: fmt(sums[k]) });
    }
  }
  step(steps, 2, '完成', snapshot(n, null), 'DFT 计算完成',
    `下方是全部 ${n} 个频率的结果。所有样本之和为 ${short(sums[0])}，对应 X[0]。`, [], [], { 频率数: n });
  return steps;
}

export function fftTrace(input: number[]): TraceStep[] {
  const n = 2 ** Math.ceil(Math.log2(input.length));
  const steps: TraceStep[] = [], order: number[] = [];
  const data: Complex[] = Array.from({ length: n }, (_, pos) => {
    const original = Number.parseInt(pos.toString(2).padStart(Math.log2(n), '0').split('').reverse().join(''), 2);
    order.push(original);
    return { re: input[original] ?? 0, im: 0 };
  });
  const legend: Legend = [
    { state: 'active', label: '原值 A' }, { state: 'candidate', label: '乘积 T = W × B' },
    { state: 'tree', label: '写回的值' },
  ];
  function snapshot(pair?: { u: number; v: number; a: Complex; b: Complex; w: Complex; wb: Complex }, done = false): Scene {
    const overview = { input: [...input], order: [...order], values: data.slice(), progress: done ? n / 2 * Math.log2(n) : steps.length };
    const values = data.map((value, i) => node(`f${i}`, fmt(value), pair && (i === pair.u || i === pair.v) ? 'active' : 'default', String(i)));
    const aux = { label: done ? '频域结果（按频率编号）' : '数组快照（按位置编号）', nodes: values };
    if (!pair) {
      const nodes = data.map((value, i) => nodeAt(`row${i}`, `[${i}]`, n === 2 ? 0.25 + i * 0.5 : 0.08 + i * 0.84 / (n - 1), 0.48,
        done ? 'found' : 'default', short(value), done ? undefined : `原位置 ${order[i]}`));
      return { ...graphScene(nodes, []), aux, fft: done
        ? { ...overview, kind: 'spectrum', magnitudes: data.map(z => Math.hypot(z.re, z.im)) }
        : { ...overview, kind: 'reorder' } };
    }
    const { u, v, a, b } = pair;
    const nodes = [
      nodeAt('a', 'A', 0.15, 0.20, 'active', `位置 ${u}：${short(a)}`, '更新前'),
      nodeAt('b', 'B', 0.15, 0.80, 'active', `位置 ${v}：${short(b)}`),
      nodeAt('add', '+', 0.85, 0.20, 'found', `位置 ${u}：${short(data[u])}`, '更新后'),
      nodeAt('sub', '−', 0.85, 0.80, 'found', `位置 ${v}：${short(data[v])}`),
    ];
    const edges = ['a', 'b'].flatMap(from => ['add', 'sub'].map(to => edge(from, to, undefined, 'active', true)));
    return { ...graphScene(nodes, edges), aux, fft: {
      ...overview, kind: 'butterfly', u, v, a: short(a), b: short(b), w: short(pair.w), product: short(pair.wb),
      sum: short(data[u]), difference: short(data[v]),
    } };
  }
  const bits = (i: number) => i.toString(2).padStart(Math.log2(n), '0');
  step(steps, 0, '准备', snapshot(), '位逆序 · 把下标的二进制位倒过来',
    n === 2 ? '编号只有一位，倒过来仍然是它自己。两个数都留在原位。'
      : `例如，原下标 1 写成二进制是 ${bits(1)}，倒过来是 ${bits(order[1])}，所以 ${input[1]} 移到位置 ${order[1]}。`,
    [], [fact('按这个顺序读取原数组', order.join(' → ')), ...(input.length < n ? [fact('末尾补零个数', n - input.length)] : [])]);
  for (let len = 2; len <= n; len *= 2) {
    for (let base = 0; base < n; base += len) for (let j = 0; j < len / 2; j++) {
      const u = base + j, v = u + len / 2;
      const a = data[u], b = data[v], angle = -2 * Math.PI * j / len;
      const w = { re: Math.cos(angle), im: Math.sin(angle) };
      const wb = { re: w.re * b.re - w.im * b.im, im: w.re * b.im + w.im * b.re };
      data[u] = { re: a.re + wb.re, im: a.im + wb.im };
      data[v] = { re: a.re - wb.re, im: a.im - wb.im };
      step(steps, 2, `长度 ${len}`, snapshot({ u, v, a, b, w, wb }), `第 ${Math.log2(len)} 层 · 合并位置 ${u} 和 ${v}`,
        j === 0 ? '这次旋转因子 W = 1，乘积 T 就是 B。上方求和，下方求差。'
          : `乘以 W 让 B 顺时针旋转 ${360 * j / len}° 得到 T。上方加 T，下方减 T。`,
        legend, [fact('上方 A + W × B', short(data[u])), fact('下方 A − W × B', short(data[v]))],
        { 长度: len, 上端: u, 下端: v, W: short(w), T: short(wb) });
    }
  }
  step(steps, 3, '得结论', snapshot(undefined, true), 'FFT 完成，读出各个频率的幅度',
    '每根柱子的高度是对应复数的模。编号 0 的值就是所有输入的和。', [],
    [fact('频率个数', n), fact('输入总和 X[0]', short(data[0]))]);
  return steps;
}
