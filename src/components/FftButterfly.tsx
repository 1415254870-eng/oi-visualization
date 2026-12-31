import type { SceneFft } from '../engine/types';
import { useTranslate } from '../i18n';
import './FftButterfly.css';
import { FrequencySpectrum } from './Fourier';
import { useState } from 'react';

function Reorder({ input, order }: Extract<SceneFft, { kind: 'reorder' }>) {
  const t = useTranslate();
  const [picked, pick] = useState(1);
  const selected = Math.min(picked, order.length - 1);
  const bits = (i: number) => i.toString(2).padStart(Math.log2(order.length), '0');
  const x = (i: number) => (i + 0.5) * 100 / order.length;
  const row = (after: boolean) => <div className="fft-positions">
    {order.map((original, index) => {
      const source = after ? original : index;
      return <button type="button" key={index} className={source === selected ? 'fft-example' : undefined} onClick={() => pick(source)} aria-pressed={source === selected}>
        <span>[{index}]</span>
        <b className={source >= input.length ? 'fft-padding' : undefined}>{input[source] ?? 0}</b>
      </button>;
    })}
  </div>;
  return <div className="fft-reorder">
    <strong>{t('原位置')} · {t('点选数字查看位逆序')}</strong>
    {row(false)}
    <svg viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true">
      {order.map((from, to) => <path key={to} d={`M${x(from)} 0 C${x(from)} 28 ${x(to)} 36 ${x(to)} 64`} />)}
      <path className="fft-trace" d={`M${x(selected)} 0 C${x(selected)} 28 ${x(order.indexOf(selected))} 36 ${x(order.indexOf(selected))} 64`} />
    </svg>
    {row(true)}
    <strong>[{selected}]　{bits(selected)} → {bits(order[selected])}　{t('新位置')} [{order[selected]}]</strong>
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

type Props = { data: SceneFft; onSeek?: (step: number) => void };
function Network({data, onSeek}: Props) {
  const t = useTranslate();
  const n = data.order.length, levels = Math.log2(n);
  const layers = Array.from({length:levels+1}, (_,i) => i);
  const pitch = n === 8 ? 28 : 38;
  const x = (layer: number) => 60 + 360*layer/levels;
  const y = (i: number) => 36 + pitch*i;
  const pairIndex = (layer: number, row: number) => {
    if (!layer) return 0;
    const half = 1 << (layer-1);
    return (layer-1)*n/2 + Math.floor(row/(2*half))*half + row%half + 1;
  };
  const state = (step: number) => step === data.progress && data.kind === 'butterfly' ? 'current'
    : step <= data.progress ? 'done' : 'future';
  return <div className="fft-overview">
    <div className="frequency-title">
      <strong>{t('蝶形网络')} · {data.progress} / {n*levels/2}</strong>
      {onSeek && <span>{t('点选节点查看对应运算')}</span>}
    </div>
    <svg viewBox={`0 0 480 ${y(n-1)+18}`} aria-label={t('蝶形网络')}>
      {layers.slice(1).flatMap(layer => data.order.map((_, i) => {
        const j = i ^ (1 << (layer-1));
        if (i > j) return null;
        const step = pairIndex(layer,i);
        const a = x(layer-1), b = x(layer);
        return <g key={step} data-pair={step} data-progress={state(step)}>
          {[i,j].map(row => <path key={row} className={row===i ? 'fft-upper' : 'fft-lower'}
            d={`M${a} ${y(row)}L${b} ${y(i)}M${a} ${y(row)}L${b} ${y(j)}`}/>)}
        </g>;
      }))}
      {layers.map(layer => <g key={layer}>
        <text x={x(layer)} y={13} textAnchor="middle">{layer ? 'L'+layer+' · N='+2**layer : t('位逆序')}</text>
        {data.order.map((source,i) => {
          const step = pairIndex(layer,i);
          const active = layer < levels && state(pairIndex(layer+1,i)) === 'current';
          const seek = () => onSeek?.(step);
          return <g key={i} transform={`translate(${x(layer)} ${y(i)})`} data-progress={active ? 'input' : state(step)}
            data-leg={active && data.kind === 'butterfly' && data.v === i ? 'lower' : undefined}
            role={onSeek ? 'button' : undefined} tabIndex={onSeek ? 0 : undefined} onClick={seek}
            aria-label={`L${layer} [${i}]`} onKeyDown={e => {
              if (onSeek && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); seek(); }
            }}>
            {!layer && <text x="-16" y="5" textAnchor="end">x[{source}]</text>}
            {layer === levels && <text x="16" y="5">X[{i}]</text>}
            <circle r="11"/><text y="5" textAnchor="middle">{i}</text>
          </g>;
        })}
      </g>)}
    </svg>
  </div>;
}

export function FftButterfly({ data, onSeek }: Props) {
  return <div className="fft-diagram">
    <Network data={data} onSeek={onSeek}/>
    {data.kind === 'reorder' ? <Reorder {...data} /> : data.kind === 'spectrum' ? <FrequencySpectrum values={data.values} />
      : <Butterfly key={`${data.u}-${data.v}`} {...data} />}
  </div>;
}
