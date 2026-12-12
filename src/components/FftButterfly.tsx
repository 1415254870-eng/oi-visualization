import type { SceneFft } from '../engine/types';
import { useTranslate } from '../i18n';
import './FftButterfly.css';

function Reorder({ input, order }: Extract<SceneFft, { kind: 'reorder' }>) {
  const t = useTranslate();
  const x = (i: number) => (i + 0.5) * 100 / order.length;
  const row = (after: boolean) => <div className="fft-positions">
    {order.map((original, index) => {
      const source = after ? original : index;
      return <div key={index} className={source === 1 ? 'fft-example' : undefined}>
        <span>[{index}]</span>
        <b className={source >= input.length ? 'fft-padding' : undefined}>{input[source] ?? 0}</b>
      </div>;
    })}
  </div>;
  return <div className="fft-reorder">
    <strong>{t('原位置')}</strong>
    {row(false)}
    <svg viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true">
      {order.map((from, to) => <path key={to} d={`M${x(from)} 0 C${x(from)} 28 ${x(to)} 36 ${x(to)} 64`} />)}
      <path className="fft-trace" d={`M${x(1)} 0 C${x(1)} 28 ${x(order.indexOf(1))} 36 ${x(order.indexOf(1))} 64`} />
    </svg>
    {row(true)}
    <strong>{t('新位置')}</strong>
  </div>;
}

function Butterfly({ u, v, a, b, w, product, sum, difference }: Extract<SceneFft, { kind: 'butterfly' }>) {
  const t = useTranslate();
  return <div className="fft-flow">
    <strong>{t('更新前')}</strong>
    <div className="fft-factor">W {w.includes('.') ? '≈' : '='} {w}</div>
    <strong>{t('更新后')}</strong>
    <div className="fft-inputs">
      <div className="fft-upper"><span>A　[{u}]</span><b>{a}</b></div>
      <div className="fft-lower"><span>B　[{v}]</span><b>{b}</b></div>
    </div>
    <div className="fft-links">
      <svg viewBox="0 0 180 160" preserveAspectRatio="none" aria-hidden="true">
        <g className="fft-upper">
          <path d="M0 32 H172 M42 32 C82 32 103 118 172 118"/>
          <path fill="currentColor" stroke="none" d="M171 28 l9 4 -9 4 Z M171 114 l9 4 -9 4 Z"/>
        </g>
        <g className="fft-lower">
          <path d="M0 128 H172"/>
          <path className="fft-bridge" d="M42 128 C82 128 103 42 172 42"/>
          <path d="M42 128 C82 128 103 42 172 42"/>
          <path fill="currentColor" stroke="none" d="M171 124 l9 4 -9 4 Z M171 38 l9 4 -9 4 Z"/>
        </g>
      </svg>
      <b className="fft-multiply">× W</b>
      <strong className="fft-product">T {product.includes('.') ? '≈' : '='} {product}</strong>
    </div>
    <div className="fft-outputs">
      <div><span>A + T　[{u}]</span><b>{sum}</b></div>
      <div><span>A − T　[{v}]</span><b>{difference}</b></div>
    </div>
  </div>;
}

function Spectrum({ magnitudes }: Extract<SceneFft, { kind: 'spectrum' }>) {
  const t = useTranslate();
  const peak = Math.max(...magnitudes) || 1;
  return <div className="fft-spectrum">
    <strong>{t('幅度')} |X[k]|</strong>
    <div className="fft-bars">
      {magnitudes.map((m, k) => <div key={k}>
        <b>{Number(m.toFixed(2))}</b>
        <i style={{ height: `${m * 100 / peak}%` }} />
        <span>[{k}]</span>
      </div>)}
    </div>
    <strong>{t('频率编号')} k</strong>
  </div>;
}

export function FftButterfly({ data }: { data: SceneFft }) {
  return <div className="fft-diagram">
    {data.kind === 'reorder' ? <Reorder {...data} /> : data.kind === 'spectrum' ? <Spectrum {...data} />
      : <Butterfly key={`${data.u}-${data.v}`} {...data} />}
  </div>;
}
