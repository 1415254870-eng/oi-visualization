import type { Scene } from '../engine/types';
import { useTranslate } from '../i18n';
import './DftDiagram.css';

export function DftDiagram({ data, nodes }: { data: NonNullable<Scene['dft']>; nodes: Scene['nodes'] }) {
  const t = useTranslate();
  const { input, sample } = data;
  const peak = Math.max(1, ...input.map(Math.abs));

  return <div className="dft-diagram">
    <div className="dft-heading"><strong>{t('输入样本')} x[j]</strong><span>{t('下标')} j</span></div>
    <div className="dft-samples">
      {input.map((value, j) => {
        const y = 20 - value / peak * 16;
        return <div key={j} className={j === sample ? 'dft-reading' : undefined}>
          <b>{value}</b>
          <svg viewBox="0 0 48 40" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 20H48" stroke="#B5C5DB" />
            <rect x="14" y={value ? Math.min(20, y) : 19} width="20" height={value ? Math.abs(y - 20) : 2}
              rx="2" fill="currentColor" />
          </svg>
          <span>[{j}]</span>
        </div>;
      })}
    </div>
    <div className="dft-heading"><strong>{t('频率结果')} X[k]</strong><span>{t('实部与虚部保留两位小数')}</span></div>
    <div className="dft-grid">
      {nodes.map(({ id, value, state }, k) => {
        const [real, sign, imaginary] = value.split(' ');
        return <div key={id} className="dft-bin" data-state={state}>
          <div className="dft-label"><strong>X[{k}]</strong>
            <span>{t(state === 'sorted' ? '已完成' : state === 'active' ? '累加中' : '待计算')}</span>
          </div>
          <div className="dft-value"><span>{real}</span>{' '}<span>{sign} {imaginary}</span></div>
        </div>;
      })}
    </div>
  </div>;
}
