import { useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { drawLineChart } from '../scripts/sales/draw-line-chart.mjs';
import { demoSales, earningsChangePercent, earningsSharePercent, nearestEarningsPointIndex } from '../scripts/sales/sales.mjs';

export type SalesPeriod = keyof typeof demoSales.periods;
type Props = {
  active: boolean;
  period: SalesPeriod;
  setPeriod: (period: SalesPeriod) => void;
  balance: string;
  onFeedback: (message: string) => void;
};

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const signedPercent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

export function SalesAnalytics({ active, period, setPeriod, balance, onFeedback }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const chart = useRef<ReturnType<typeof drawLineChart>>(undefined);
  const bars = useRef<HTMLDivElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const [pointIndex, setPointIndex] = useState(-1);
  const [barIndex, setBarIndex] = useState(-1);
  const [barPosition, setBarPosition] = useState<{ left: number; top: number }>();
  const data = demoSales.periods[period];
  const change = `+${data.change.toLocaleString('ru-RU')}%`;
  const point = active ? chart.current?.points[pointIndex] : undefined;
  const activeBar = active && barIndex >= 0 ? barInfo(barIndex) : undefined;
  const maximum = Math.max(1, ...data.earnings) * 1.15;

  useLayoutEffect(() => {
    const element = canvas.current;
    if (!active || !element) return;
    setPointIndex(-1);
    setBarIndex(-1);
    function draw() {
      if (!element) return;
      chart.current = drawLineChart(element, data.earnings);
      setPointIndex(-1);
    }
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, [active, data]);

  useLayoutEffect(() => {
    const host = bars.current;
    const tip = tooltip.current;
    const bar = host?.children.item(barIndex);
    if (!active || !host || !tip || !bar) return;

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
  }, [active, barIndex, data]);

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
    return <button key={label} type="button" className={barIndex === index ? 'sales-bar is-active' : 'sales-bar'}
      style={{ height: `${value / maximum * 100}%` }} aria-label={`${label}. ${revenue}. ${comparison}`}
      onPointerEnter={show} onFocus={show} onClick={show}
      onPointerLeave={(event) => { if (!event.currentTarget.matches(':focus-visible')) hide(); }}
      onBlur={(event) => { if (!event.currentTarget.matches(':hover')) hide(); }} />;
  }

  return (
    <section id="sales-overview" className="sales-overview" aria-label="Сводка" hidden={!active}>
      <article className="panel sales-card balance-card">
        <h2>Доступный баланс</h2>
        <strong id="sales-balance" className="balance-value">{balance}</strong>
        <p>Средства доступны для выплаты</p>
        <div className="balance-actions">
          <button id="withdraw" onClick={() => onFeedback("Заявка на выплату будет доступна после подключения платежного контура.")} className="button button-primary" type="button">Вывести</button>
          <button id="add-funds" onClick={() => onFeedback("Пополнение доступно после подключения тестового платежного контура.")} className="button button-quiet" type="button">Пополнить</button>
        </div>
      </article>
      <article className="panel sales-card chart-card" data-sales-only="">
        <div className="sales-card-heading">
          <div><h2>Выручка</h2><p id="earnings-title">Последние {data.label}</p></div>
          <span id="earnings-change" className="positive-change">{change}</span>
        </div>
        <div className="chart-wrap">
          <div className="chart-plot">
            <canvas id="earnings-chart" ref={canvas} role="img" aria-label={`Линейный график выручки за последние ${data.label}`}
                    aria-describedby={point ? "earnings-tooltip" : undefined} onPointerEnter={showPoint} onPointerMove={showPoint} onPointerLeave={() => setPointIndex(-1)} />
            <span id="earnings-point" className="chart-point" aria-hidden="true" hidden={!point} style={point && { left: point.x, top: point.y }}></span>
            <div id="earnings-tooltip" className="chart-tooltip" role="status" hidden={!point} style={point && { left: Math.min(Math.max(point.x, 58), chart.current!.width - 58), top: point.y - 10 }}>
                    {point && <><span>{data.labels[pointIndex]}</span><strong>{earningsSharePercent(data.earnings, pointIndex).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%</strong><small>{rubles.format(data.earnings[pointIndex])} выручки</small></>}
                  </div>
          </div>
          <div id="earnings-labels" className="chart-labels" aria-hidden="true">{data.labels.map((label) => <span key={label}>{label.replace(" ноября", " нояб.")}</span>)}</div>
        </div>
      </article>
      <article className="panel sales-card chart-card metrics-card" data-sales-only="">
        <div className="sales-card-heading">
          <div><h2>Ключевые показатели</h2><p id="statistics-title">За {data.label}</p></div>
          <label className="sales-select">
            <span className="sr-only">Период аналитики</span>
            <select id="sales-period" value={period} onChange={(event) => setPeriod(event.currentTarget.value as SalesPeriod)} className="sales-field">
              <option value="week">7 дней</option>
              <option value="month">30 дней</option>
              <option value="quarter">90 дней</option>
            </select>
          </label>
        </div>
        <dl className="sales-metrics">
          <div><dt>Общая выручка</dt><dd id="sales-total">{rubles.format(data.total)}</dd></div>
          <div><dt>Заказы</dt><dd id="sales-orders">{data.orders}</dd></div>
          <div><dt>К прошлому периоду</dt><dd id="sales-change" className="positive-change">{change}</dd></div>
        </dl>
        <div className="chart-wrap">
          <div className="chart-plot">
            <div id="sales-bar-chart" ref={bars} role="group" aria-label={`Столбчатая диаграмма выручки за последние ${data.label}`}>
                    {data.earnings.map((value, index) => barButton(value, index))}
                  </div>
            <div id="sales-bar-tooltip" className="chart-tooltip sales-bar-tooltip" ref={tooltip} aria-hidden="true" hidden={!activeBar} style={barPosition}>
              <span>{activeBar?.label}</span>
                  <strong>{activeBar?.revenue}</strong>
                  <small className={activeBar?.tone}>{activeBar?.comparison}</small>
            </div>
          </div>
          <div id="sales-bar-labels" className="chart-labels" aria-hidden="true">{data.labels.map((label) => <span key={label}>{label.replace(" ноября", "").replace("Нед. ", "Н")}</span>)}</div>
        </div>
      </article>
    </section>
  );
}
