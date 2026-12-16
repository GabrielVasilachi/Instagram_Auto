import { Select } from './Select';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Expand, Users, X, CalendarDays } from 'lucide-react';
import './analytics.css';

const monthlyMetrics = [
  ['views', 'Vizualizări totale'],
  ['FOLLOWER', 'Urmăritori câștigați'],
  ['NON_FOLLOWER', 'Urmăritori pierduți'],
  ['reach', 'Conturi atinse'],
  ['total_interactions', 'Interacțiuni totale'],
  ['accounts_engaged', 'Conturi care au interacționat'],
  ['likes', 'Aprecieri'],
  ['comments', 'Comentarii'],
  ['shares', 'Distribuiri'],
  ['saves', 'Salvări'],
  ['replies', 'Răspunsuri'],
  ['profile_views', 'Vizite pe profil'],
  ['profile_links_taps', 'Accesări ale linkurilor din profil'],
];
type Values = Record<string, number>;
type Point = { date: string; values: Values };
type Report = {
  months: { month: string; values: Values }[];
  followers: number | null;
  totals: Values;
  until: string;
};

const number = (value?: number) => value?.toLocaleString('ro-RO') ?? '—';
function dateLabel(date: string, short = false) {
  return new Date(date.length === 7 ? date + '-01' : date).toLocaleDateString('ro-RO', {
    timeZone: 'UTC',
    month: short ? 'short' : 'long',
    day: date.length === 7 ? undefined : 'numeric',
    year: short && date.length > 7 ? undefined : 'numeric',
  });
}

function useReport<T>(url: string) {
  const [result, setResult] = useState<{ url: string; data?: T }>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) setResult({ url, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ url });
      });
    return () => controller.abort();
  }, [url, attempt]);
  const current = result?.url === url ? result : undefined;
  const status = current ? (
    <div role="alert">
      Istoric indisponibil.{' '}
      <button
        className="secondary"
        onClick={() => {
          setResult(undefined);
          retry(attempt + 1);
        }}
      >
        Reîncearcă
      </button>
    </div>
  ) : (
    <div className="insight-loading" role="status">
      Se încarcă istoricul Instagram…
    </div>
  );
  return { data: current?.data, status };
}

export default function Analytics() {
  const { data, status } = useReport<Report>('/api/analytics');
  return data ? <History report={data} /> : status;
}

function useDailyHistory(report: Report, period: string) {
  const [archive, setArchive] = useState<Record<string, Point[]>>({});
  const [failed, setFailed] = useState<string[]>([]);
  const [attempt, retry] = useState(0);
  const months = useMemo(
    () => report.months.map((m) => m.month).filter((month) => period === 'all' || month === period),
    [report, period],
  );

  useEffect(() => {
    const controller = new AbortController();
    const queue = [...months];
    setFailed([]);
    async function load() {
      while (queue.length && !controller.signal.aborted) {
        const month = queue.pop()!;
        try {
          const response = await fetch('/api/analytics?month=' + month, {
            signal: controller.signal,
          });
          if (response.status === 429) queue.length = 0;
          if (!response.ok) throw new Error();
          const days: Point[] = await response.json();
          if (!controller.signal.aborted)
            setArchive((previous) => ({ ...previous, [month]: days }));
        } catch {
          if (!controller.signal.aborted) setFailed((previous) => [...previous, month]);
        }
      }
    }
    // Keep requests bounded even when the archive spans many months.
    void load();
    void load();
    return () => controller.abort();
  }, [months, attempt]);

  const points = useMemo(
    () =>
      months.flatMap((month) => {
        if (archive[month]) return archive[month];
        // Keep calendar positions stable while earlier months load.
        const first = new Date(month + '-01');
        const days =
          month === report.until.slice(0, 7)
            ? Number(report.until.slice(-2))
            : new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
        return Array.from({ length: days }, (_, index) => ({
          date: month + '-' + String(index + 1).padStart(2, '0'),
          values: {} as Values,
        }));
      }),
    [months, archive, report.until],
  );
  const loaded = months.filter((month) => archive[month]).length;
  const status = failed.length ? (
    <div role="alert">
      Unele zile sunt indisponibile.{' '}
      <button className="secondary" onClick={() => retry(attempt + 1)}>
        Reîncearcă
      </button>
    </div>
  ) : (
    loaded < months.length && (
      <div className="insight-loading" role="status">
        Se încarcă istoricul zilnic… {loaded} / {months.length}
      </div>
    )
  );
  return { points, status, loaded };
}

function History({ report }: { report: Report }) {
  const [period, setPeriod] = useState(report.until.slice(0, 7));
  const [expanded, setExpanded] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = report.months.find((m) => m.month === period);
  const { points, status, loaded } = useDailyHistory(report, period);
  const totals = selected?.values ?? report.totals;
  const metrics = monthlyMetrics.filter(
    ([key]) => totals[key] != null || points.some((p) => p.values[key] != null),
  );
  const range = selected
    ? dateLabel(period)
    : dateLabel(report.months[0].month + '-01') + ' – ' + dateLabel(report.until);
  useEffect(() => {
    if (expanded) dialog.current?.showModal();
  }, [expanded]);
  const chart = (key: string, large = false) => (
    <LineChart
      metric={key}
      points={points}
      title={monthlyMetrics.find(([id]) => id === key)![1]}
      total={totals[key]}
      large={large}
    />
  );
  return (
    <section className="insights">
      <div className="insight-toolbar">
        <label>
          <CalendarDays size={17} />
          <Select aria-label="Perioada" value={period} onValueChange={(selectedValue) => setPeriod(selectedValue)}>
            <option value="all">Toată perioada</option>
            {[...report.months].reverse().map((m) => (
              <option key={m.month} value={m.month}>
                {dateLabel(m.month)}
              </option>
            ))}
          </Select>
        </label>
        <span>{range}</span>
        {report.followers != null && (
          <span className="insight-followers">
            <Users size={17} /> <b>{number(report.followers)}</b> urmăritori acum
          </span>
        )}
      </div>
      {status}
      {loaded > 0 && (
        <div className="insight-grid">
          {metrics.map(([key, title]) => (
            <button
              type="button"
              key={period + key}
              className="insight-card"
              aria-label={'Mărește graficul · ' + title + ' · ' + number(totals[key])}
              onClick={() => setExpanded(key)}
            >
              <Expand className="insight-expand" size={17} />
              {chart(key)}
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className="insight-dialog"
        aria-label="Grafic mărit"
        onClose={() => setExpanded('')}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <button
            className="insight-close"
            aria-label="Închide"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
          <span>{range}</span>
          {expanded && chart(expanded, true)}
        </div>
      </dialog>
    </section>
  );
}

type ChartProps = {
  metric: string;
  title: string;
  points: Point[];
  total?: number;
  large: boolean;
};
function LineChart({ metric, title, points, total, large }: ChartProps) {
  const gradient = useId();
  const reduced = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const values = points.map((p) => p.values[metric]);
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  const step = 10 ** Math.floor(Math.log10(max));
  const top = (Math.ceil((max / step) * 2) * step) / 2;
  const x = (i: number) => (points.length === 1 ? 50 : (100 * i) / (points.length - 1));
  const y = (v: number) => 100 - (v / top) * 100;
  const measured = values.flatMap((value, index) =>
    Number.isFinite(value) ? [{ x: x(index), y: y(value) }] : [],
  );
  const line = measured.map((point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = measured[index - 1];
    const middle = (previous.x + point.x) / 2;
    return `C ${middle} ${previous.y} ${middle} ${point.y} ${point.x} ${point.y}`;
  }).join(' ');
  const area = measured.length
    ? `${line} L ${measured[measured.length - 1].x} 100 L ${measured[0].x} 100 Z`
    : '';
  const plot = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!plot.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, [points]);
  const monthStarts = points.flatMap((point, index) => (point.date.endsWith('-01') ? [index] : []));
  const monthlyAxis = monthStarts.length > 1;
  const candidates = monthlyAxis ? monthStarts : points.map((_, index) => index);
  const ticks = Math.min(
    candidates.length,
    Math.max(2, Math.floor(width / (monthlyAxis ? 86 : 60))),
    10,
  );
  const focus = active == null ? null : points[active];
  const peak = values.indexOf(Math.max(...values.filter(Number.isFinite)));
  return (
    <span className="insight-content">
      <span className="insight-title">{title}</span>
      <strong>{number(total)}</strong>
      {peak >= 0 && values[peak] > 0 && (
        <span className="insight-peak">
          Maxim zilnic · {number(values[peak])} în {dateLabel(points[peak].date, !monthlyAxis)}
        </span>
      )}
      {peak < 0 ? (
        <span>Istoric indisponibil</span>
      ) : (
        <span
          className="insight-plot"
          ref={plot}
          tabIndex={large ? 0 : undefined}
          role={large ? 'slider' : undefined}
          aria-label={large ? title : undefined}
          aria-valuemin={0}
          aria-valuemax={points.length - 1}
          aria-valuenow={active ?? 0}
          aria-valuetext={
            dateLabel((focus ?? points[0]).date) + ' · ' + number(values[active ?? 0])
          }
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              setActive(
                Math.min(
                  points.length - 1,
                  Math.max(0, (active ?? 0) + (e.key === 'ArrowLeft' ? -1 : 1)),
                ),
              );
            }
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setActive(
              Math.max(
                0,
                Math.min(
                  points.length - 1,
                  Math.round(((e.clientX - rect.left) / rect.width) * (points.length - 1)),
                ),
              ),
            );
          }}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setActive(
              Math.round(
                Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) *
                  (points.length - 1),
              ),
            );
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setActive(null);
          }}
        >
          {[0, 0.5, 1].map((t) => (
            <span className="insight-rule" key={t} style={{ top: t * 100 + '%' }}>
              <span>{number(top * (1 - t))}</span>
            </span>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".21" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
              </linearGradient>
            </defs>
            <path d={area} fill={'url(#' + gradient + ')'} />
            <motion.path
              key={points[0]?.date}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
              d={line}
              strokeLinecap="round"
              strokeLinejoin="round"
              stroke="currentColor"
              fill="none"
              strokeWidth="2.6"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {values.map(
            (v, i) =>
              v != null &&
              (values.length <= 8 ||
                i === active ||
                i === peak ||
                i === values.length - 1 ||
                (values[i - 1] == null && values[i + 1] == null)) && (
                <i key={i} style={{ left: x(i) + '%', top: y(v) + '%' }} />
              ),
          )}
          {Array.from({ length: ticks }, (_, i) => {
            const index =
              candidates[Math.round((i * (candidates.length - 1)) / Math.max(1, ticks - 1))];
            return (
              <span
                key={index}
                className="insight-tick"
                style={{ left: x(index) + '%', transform: 'translateX(-' + x(index) + '%)' }}
              >
                {dateLabel(monthlyAxis ? points[index].date.slice(0, 7) : points[index].date, true)}
              </span>
            );
          })}
          {focus && active != null && (
            <>
              <span className="insight-guide" style={{ left: x(active) + '%' }} />
              <span
                className="insight-tooltip"
                style={{ left: 'clamp(65px,' + x(active) + '%,100% - 65px)' }}
              >
                {dateLabel(focus.date)}
                <b>{values[active] == null ? 'Fără date' : number(values[active])}</b>
              </span>
            </>
          )}
        </span>
      )}
    </span>
  );
}
