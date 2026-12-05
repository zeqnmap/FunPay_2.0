import { useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { drawLineChart } from '../scripts/wallet/draw-line-chart.mjs';
import { analyticsPeriods, earningsChangePercent, earningsSharePercent, nearestEarningsPointIndex } from '../scripts/wallet/analytics.mjs';

type Period = keyof typeof analyticsPeriods;
type Props = { active: boolean; hideAmounts: boolean };

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const signedPercent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

export function WalletAnalytics({ active, hideAmounts }: Props) {
  const [period, setPeriod] = useState<Period>('week');
  const showCharts = active && !hideAmounts;
  const canvas = useRef<HTMLCanvasElement>(null);
  const chart = useRef<ReturnType<typeof drawLineChart>>(undefined);
  const bars = useRef<HTMLDivElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const [pointIndex, setPointIndex] = useState(-1);
  const [barIndex, setBarIndex] = useState(-1);
  const [barPosition, setBarPosition] = useState<{ left: number; top: number }>();
  const data = analyticsPeriods[period];
  const change = `+${data.change.toLocaleString('ru-RU')}%`;
  const point = showCharts ? chart.current?.points[pointIndex] : undefined;
  const activeBar = showCharts && barIndex >= 0 ? barInfo(barIndex) : undefined;
  const maximum = Math.max(1, ...data.earnings) * 1.15;

  useLayoutEffect(() => {
    const element = canvas.current;
    setPointIndex(-1);
    setBarIndex(-1);
    if (!showCharts || !element) return;
    function draw() {
      if (!element) return;
      chart.current = drawLineChart(element, data.earnings);
      setPointIndex(-1);
    }
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, [showCharts, data]);

  useLayoutEffect(() => {
    const host = bars.current;
    const tip = tooltip.current;
    const bar = host?.children.item(barIndex);
    if (!showCharts || !host || !tip || !bar) return;

    function place() {
      if (!host || !tip || !bar) return;
      const plot = host.getBoundingClientRect();
      const rect = bar.getBoundingClientRect();
      const center = rect.left - plot.left + rect.width / 2;
      const half = tip.offsetWidth / 2;
      setBarPosition({ left: Math.min(Math.max(center, half), plot.width - half), top: rect.top - plot.top - 8 });
    }
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [showCharts, barIndex, data]);

  function barInfo(index: number) {
    const label = data.labels[index];
    const revenue = `Выручка ${rubles.format(data.earnings[index])}`;
    const delta = earningsChangePercent(data.earnings, index);
    let comparison = period === 'week' ? 'Нет данных за предыдущий день' : 'Нет данных за предыдущий интервал';
    if (delta !== null) {
      comparison = `${signedPercent.format(delta)}% ${period === 'week' ? 'к предыдущему дню' : 'к предыдущему интервалу'}`;
    } else if (index > 0) {
      comparison = 'Изменение в процентах недоступно';
    }
    const tone = delta !== null && delta > 0 ? 'positive-change' : delta !== null && delta < 0 ? 'negative-change' : undefined;
    return { label, revenue, comparison, tone };
  }

  function showPoint(event: PointerEvent<HTMLCanvasElement>) {
    if (!chart.current) return;
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    setPointIndex(nearestEarningsPointIndex(chart.current.points, x));
  }

  function barButton(value: number, index: number) {
    const { label, revenue, comparison } = barInfo(index);
    const show = () => setBarIndex(index);
    function hide() {
      setBarIndex((current) => current === index ? -1 : current);
    }
    return <button key={label} type="button" className={barIndex === index ? 'wallet-bar-chart is-active' : 'wallet-bar-chart'}
      style={{ height: `${value / maximum * 100}%` }} aria-label={`${label}. ${revenue}. ${comparison}`}
      onPointerEnter={show} onFocus={show} onClick={show}
      onPointerLeave={(event) => { if (!event.currentTarget.matches(':focus-visible')) hide(); }}
      onBlur={(event) => { if (!event.currentTarget.matches(':hover')) hide(); }} />;
  }

  return (
    <>
      <article className="panel wallet-analytics-card">
        <div className="wallet-analytics-card-heading">
          <div><h2>Выручка</h2><p id="earnings-title">Последние {data.label}</p></div>
          <span id="earnings-change" className="positive-change" hidden={hideAmounts}>{change}</span>
        </div>
        <div className="chart-wrap" hidden={hideAmounts}>
          <div className="chart-plot">
            <canvas id="earnings-chart" ref={canvas} role="img" aria-label={`Линейный график выручки за последние ${data.label}`}
              aria-describedby={point ? "earnings-tooltip" : undefined} onPointerEnter={showPoint} onPointerMove={showPoint} onPointerLeave={() => setPointIndex(-1)} />
            <span id="earnings-point" className="chart-point" aria-hidden="true" hidden={!point} style={point && { left: point.x, top: point.y }}></span>
            <div id="earnings-tooltip" className="chart-tooltip" role="status" hidden={!point} style={point && { left: Math.min(Math.max(point.x, 58), chart.current!.width - 58), top: point.y - 10 }}>
              {point && <>
                <span>{data.labels[pointIndex]}</span>
                <strong>{earningsSharePercent(data.earnings, pointIndex).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%</strong>
                <small>{rubles.format(data.earnings[pointIndex])} выручки</small>
              </>}
            </div>
          </div>
          <div id="earnings-labels" className="chart-labels" aria-hidden="true">{data.labels.map((label) => <span key={label}>{label.replace(" ноября", " нояб.")}</span>)}</div>
        </div>
      </article>
      <article className="panel wallet-analytics-card">
        <div className="wallet-analytics-card-heading">
          <div><h2>Ключевые показатели</h2><p id="statistics-title">За {data.label}</p></div>
          <label className="wallet-period">
            <span className="sr-only">Период аналитики</span>
            <select id="wallet-analytics-period" value={period} onChange={(event) => setPeriod(event.currentTarget.value as Period)}>
              <option value="week">7 дней</option>
              <option value="month">30 дней</option>
              <option value="quarter">90 дней</option>
            </select>
          </label>
        </div>
        <dl className="wallet-metrics">
          <div><dt>Общая выручка</dt><dd id="wallet-sales-total" aria-label={hideAmounts ? "Сумма скрыта" : undefined}>{hideAmounts ? "•••• ₽" : rubles.format(data.total)}</dd></div>
          <div><dt>Заказы</dt><dd id="wallet-sales-orders">{data.orders}</dd></div>
          <div><dt>К прошлому периоду</dt><dd id="wallet-sales-change" className="positive-change">{hideAmounts ? "—" : change}</dd></div>
        </dl>
        <div className="chart-wrap" hidden={hideAmounts}>
          <div className="chart-plot">
            <div id="wallet-bar-chart" ref={bars} role="group" aria-label={`Столбчатая диаграмма выручки за последние ${data.label}`}>
              {data.earnings.map((value, index) => barButton(value, index))}
            </div>
            <div id="wallet-bar-chart-tooltip" className="chart-tooltip wallet-bar-chart-tooltip" ref={tooltip} aria-hidden="true" hidden={!activeBar} style={barPosition}>
              <span>{activeBar?.label}</span>
              <strong>{activeBar?.revenue}</strong>
              <small className={activeBar?.tone}>{activeBar?.comparison}</small>
            </div>
          </div>
          <div id="wallet-bar-chart-labels" className="chart-labels" aria-hidden="true">{data.labels.map((label) => <span key={label}>{label.replace(" ноября", "").replace("Нед. ", "Н")}</span>)}</div>
        </div>
      </article>
    </>
  );
}
