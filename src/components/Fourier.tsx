import { useState } from 'react';
import type { Phasor } from '../engine/types';
import { useTranslate } from '../i18n';
import './Fourier.css';

export const round = (x: number) => Number(x.toFixed(2));
export function complex({re, im}: Phasor) {
  const a = round(re), b = round(im);
  return !b ? String(a) : (a || '') + (b < 0 ? ' − ' : a ? ' + ' : '') + Math.abs(b) + 'i';
}

const origin = {re: 0, im: 0};
function Arrow({from = origin, to, scale, color}: {from?: Phasor; to: Phasor; scale: number; color: string}) {
  const dx = (to.re - from.re) * scale, dy = (from.im - to.im) * scale;
  const length = Math.hypot(dx, dy);
  const head = Math.min(8, length / 2);
  return <g transform={`translate(${from.re*scale} ${-from.im*scale}) rotate(${Math.atan2(dy,dx)*180/Math.PI})`} fill={color}>
    {length < .5 ? <circle r="3" /> : <>
      <path d={`M0 0 H${length-head*.7}`} pathLength="1" stroke={color} strokeWidth="3" strokeLinecap="round"/>
      <path d={`M${length} 0 l${-head} ${head*.54} v${-head*1.08} Z`}/>
    </>}
  </g>;
}

export function Plane({value, before, unit, count = 0}: {value: Phasor; before?: Phasor; unit?: boolean; count?: number}) {
  const scale = 54 / (unit ? 1 : Math.max(1, Math.hypot(value.re,value.im), before ? Math.hypot(before.re, before.im) : 0));
  const x = value.re * scale, y = -value.im * scale;
  // Collinear arrows share a line. Move the resultant slightly so both terms remain visible.
  const aligned = before && Math.abs(before.re * value.im - before.im * value.re) < 1e-8
    && Math.hypot(before.re,before.im) * scale > 4 && Math.hypot(x,y) > 4;
  const offset = aligned ? `translate(${-y*7/Math.hypot(x,y)} ${x*7/Math.hypot(x,y)})` : undefined;
  return <svg className="fourier-plane" viewBox="-84 -75 168 150" aria-hidden="true">
    {[18,36,54].map(r => <circle key={r} r={r} fill="none" stroke={r===54 ? '#bfcee5' : '#e5edf8'} />)}
    <path d="M-70 0H70m-4 -3 4 3-4 3 M0 66V-66m-3 4 3-4 3 4" fill="none" stroke="#94a9c4"/>
    <g fill="#536784" fontSize="10"><text x="64" y="14">Re</text><text x="6" y="-59">Im</text></g>
    {Array.from({length: count}, (_,i) => <circle key={i} r="3" cx={54*Math.cos(2*Math.PI*i/count)} cy={54*Math.sin(2*Math.PI*i/count)} fill="#90a8cd"/>)}
    <path d={`M${x} 0V${y}H0`} stroke="#7193bc" strokeDasharray="3 3" fill="none"/>
    {before && <Arrow to={before} color="#6880a2" scale={scale}/>}
    {before && <g className="vector-term">
      <Arrow from={before} to={value} color="#cb670c" scale={scale}/>
      <circle cx={before.re*scale} cy={-before.im*scale} r="2.5" fill="#6880a2" stroke="white"/>
    </g>}
    <g className={before ? 'vector-sum' : undefined}>
      <g transform={offset}>
        <Arrow to={value} color={unit ? '#b65a05' : '#225efc'} scale={scale}/>
      </g>
      <circle cx={x} cy={y} r="3" stroke="white" strokeWidth="1" fill={unit ? '#b65a05' : '#225efc'}/>
    </g>
  </svg>;
}

export function FrequencySpectrum({values}: {values: Phasor[]}) {
  const t = useTranslate();
  const [selected, select] = useState(0);
  const k = Math.min(selected, values.length - 1);
  const z = values[k];
  const magnitudes = values.map(v => Math.hypot(v.re, v.im));
  const peak = Math.max(...magnitudes) || 1;
  const phase = magnitudes[k] < 1e-9 ? '—' : round(Math.atan2(Math.abs(z.im)<1e-9 ? 0 : z.im,z.re)*180/Math.PI) + '°';
  return <div className="frequency-spectrum">
    <div className="frequency-title"><strong>{t('幅度')} |X[k]|</strong><span>{t('点选柱子查看复数与相位')}</span></div>
    <div className="fft-bars">
      {magnitudes.map((m,i) => <button key={i} type="button" aria-pressed={k===i} onClick={() => select(i)}>
        <b>{round(m)}</b><i style={{height: (m / peak * 76) + '%'}}/><span>k={i}</span>
      </button>)}
    </div>
    <div className="frequency-readout">
      <Plane value={z}/>
      <div><strong>X[{k}] = {complex(z)}</strong>
        <div>{t('幅度')}　{round(magnitudes[k])}　 {t('相位角')}　{phase}</div>
      </div>
    </div>
  </div>;
}
