import type { Scene } from '../engine/types';
import { useTranslate } from '../i18n';
import './DftDiagram.css';
import { complex, FrequencySpectrum, Plane, round } from './Fourier';

export function DftDiagram({ data, nodes, onSeek }: { data: NonNullable<Scene['dft']>; nodes: Scene['nodes']; onSeek?: (i: number) => void }) {
  const t = useTranslate();
  const { input, sample, addition, k, values } = data;
  const w = addition && { re: Math.cos(addition.angle), im: Math.sin(addition.angle) };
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
    {addition && w && sample !== null ? <div className="dft-work">
      <div><strong>{t('旋转因子')} W</strong>
        <Plane value={w} unit count={input.length}/>
        <b>θ = {round(addition.angle*180/Math.PI)}°</b>
      </div>
      <div><strong>{t('向量累加')} X[{k}]</strong>
        <Plane key={k+'-'+sample} value={values[k]} before={addition.before}/>
        <b>|X[{k}]| ≈ {round(Math.hypot(values[k].re,values[k].im))}</b>
      </div>
      <div className="dft-math">
        <div>θ = −360° × {k} × {sample} / {input.length}</div>
        <div>W ≈ {complex(w)}</div>
        <div className="prior">{t('上一步')} <b>{complex(addition.before)}</b></div>
        <div className="term">{input[sample]} × W <b>{complex(addition.term)}</b></div>
        <div className="result">{t('累加后')} <b>{complex(values[k])}</b></div>
      </div>
    </div> : <FrequencySpectrum values={values}/>}
    <div className="dft-heading"><strong>{t('频率结果')} X[k]</strong><span>{t(onSeek ? '点击频率，从首个样本重算' : '实部与虚部保留两位小数')}</span></div>
    <div className="dft-grid">
      {nodes.map(({ id, value, state }, k) => {
        const [real, sign, imaginary] = value.split(' ');
        return <button key={id} className="dft-bin" type="button" disabled={!onSeek} data-state={state} onClick={() => onSeek?.(k*input.length)}>
          <span className="dft-label"><strong>X[{k}]</strong>
            <span>{t(state === 'sorted' || (state === 'active' && sample === input.length-1) ? '已完成' : state === 'active' ? '累加中' : '待计算')}</span>
          </span>
          <span className="dft-value"><span>{real}</span>{' '}<span>{sign} {imaginary}</span></span>
        </button>;
      })}
    </div>
  </div>;
}
