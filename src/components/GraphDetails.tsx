import { HuffmanMerge } from './GreedyDiagram';
import { useTranslate } from '../i18n';
import type { Scene } from '../engine/types';

// 按根顶点的固定编号取色，合并后其它分量不会跟着换色。
const palette = ['#2162C7', '#A74283', '#00816C', '#7444BD', '#BA5707', '#047698'];
export function componentColors(scene: Scene) {
  const colors = new Map<string, string>();
  for (const { root, members } of scene.disjointSet?.groups ?? []) {
    const color = palette[scene.nodes.findIndex(n => n.value === root)];
    for (const member of members) colors.set(member, color);
  }
  return colors;
}

/** 图旁的教学状态面板：只读取当前步骤快照，回退时无需额外维护状态。 */
export function GraphDetails({ scene }: { scene: Scene }) {
  const t = useTranslate();
  if (scene.huffmanQueue) {
    const rows = scene.huffmanQueue;
    const [a, b] = rows;
    const picking = scene.nodes.some(n => n.id === a.id && n.state === 'active');
    return <div className="graph-details huffman-queue">
      <table>
        <caption>{t('根节点按权值升序排列')}</caption>
        <thead><tr><th scope="col">{t('节点')}</th><th scope="col">{t('权值')}</th><th scope="col">{t('状态')}</th></tr></thead>
        <tbody>{rows.map(({ id, name, weight, fresh }, i) =>
          <tr key={id} className={fresh ? 'fresh' : i < 2 ? 'pair' : undefined}>
            <th scope="row">{name}</th><td>{weight}</td>
            <td>{fresh ? t('新入队') : i < 2 ? t(picking ? '本轮取出' : '待取出') : '—'}</td>
          </tr>)}</tbody>
      </table>
      {scene.huffmanMerge && <HuffmanMerge data={scene.huffmanMerge} position={rows.findIndex(r=>r.fresh)+1}/>}
      <div className="huffman-sum">{b ? <>
        {t(picking ? '本轮合并' : '下一次合并')}
        <strong>{a.weight} + {b.weight} = {a.weight + b.weight}</strong>
      </> : <strong>{t('根权值')} = {a.weight}</strong>}</div>
      {b && <p className="graph-detail-note">{t('同权时，先创建的节点排在前面。')}</p>}
    </div>;
  }
  if (scene.distanceMatrix) {
    const { labels, values, i, j, k, updated } = scene.distanceMatrix;
    const comparing = i !== null && j !== null && k !== null;
    return <div className="graph-details floyd-details">
      <table aria-label={t("完整距离矩阵 D")}>
        <caption>{t("完整距离矩阵 D · 行为起点，列为终点")}</caption>
        <thead><tr><th scope="col">D</th>{labels.map((label, col) => <th key={label} scope="col" className={col === k ? 'matrix-mid' : undefined}>{t(label)}</th>)}</tr></thead>
        <tbody>{values.map((row, r) => <tr key={labels[r]}><th scope="row" className={r === k ? 'matrix-mid' : undefined}>{t(labels[r])}</th>
          {row.map((value, c) => {
            const role = comparing ? r === i && c === j ? 'target' : r === i && c === k ? 'left' : r === k && c === j ? 'right' : '' : '';
            return <td key={c} data-row={labels[r]} data-col={labels[c]} data-role={role}
              className={`matrix-${role || 'plain'}${role === 'target' && updated ? ' matrix-updated' : ''}`}>{t(value)}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>;
  }
  if (scene.primTable) {
    const best = Math.min(...scene.primTable.filter((row) => !row.selected).map((row) => row.lowcost ?? Infinity));
    return <div className="graph-details prim-details">
      <table aria-label={t("Prim 候选连接表")}><caption>{t("Prim 候选连接表")}</caption>
        <thead><tr><th scope="col">{t("顶点")}</th><th scope="col">lowcost</th><th scope="col">{t("连接点")}</th><th scope="col">{t("已加入")}</th></tr></thead>
        <tbody>{scene.primTable.map((row) => <tr key={row.vertex} data-vertex={row.vertex} className={row.changed ? 'detail-updated' : undefined}>
          <th scope="row">{t(row.vertex)}</th><td className={!row.selected && row.lowcost !== null && row.lowcost === best ? 'candidate-min' : undefined}>{row.lowcost ?? '∞'}</td>
          <td>{t(row.candidate ?? '—')}</td><td>{t(row.selected ? '是' : '否')}</td>
        </tr>)}</tbody>
      </table>
      <p className="graph-detail-note">{t("连接点属于已选集合 U。黄色数值为当前最小候选，绿色行表示本轮刷新；已加入的顶点记为 0，不再参与比较。")}</p>
    </div>;
  }
  if (scene.disjointSet) {
    const { groups, parents, current } = scene.disjointSet;
    const colors = componentColors(scene);
    return <div className="graph-details kruskal-details">
      <h3>{t("连通分量（")}{groups.length}）</h3>
      <div className="component-groups" aria-label={t("并查集分组")}>
        {groups.map((group) => {
          const involved = current && (group.members.includes(current.from) || group.members.includes(current.to));
          return <div className={`component-card${involved ? ` component-${current.action}` : ''}`} key={group.root} data-root={group.root}
            style={{ color: colors.get(group.root), borderColor: colors.get(group.root) }}>
            <span className="component-root">{t("根：")}{t(group.root)}</span>
            <div>{group.members.map((member) => <span className="component-member" key={member}>{t(member)}</span>)}</div>
          </div>;
        })}
      </div>
      <h3>{t("父指针 parent")}</h3>
      <div className="parent-grid" aria-label={t("并查集父指针")}>
        {parents.map((row) => <span key={row.vertex} data-vertex={row.vertex} style={{ borderLeft: '5px solid ' + colors.get(row.vertex) }}>{t(row.vertex)} → {t(row.parent)}</span>)}
      </div>
      <div className="graph-detail-note">
        {t(current ? <>{t("考察边 ")}{t(current.from)}—{t(current.to)}{t("，考察前的根为 ")}{t(current.roots[0])}、{t(current.roots[1])}。<br />
          {t(current.action === 'union' ? '根不同，选入该边并合并分量。' : current.action === 'reject' ? '根相同，加入会成环，丢弃该边。' : current.roots[0] === current.roots[1] ? '两端已在同一分量，加入会成环。' : '两端分属不同分量，可以合并。')}</>
          : '每个框表示一个连通分量；沿父指针可以找到该分量的根。')}
      </div>
    </div>;
  }
  return null;
}
