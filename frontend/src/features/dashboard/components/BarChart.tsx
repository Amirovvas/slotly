import styles from "./BarChart.module.scss";

export interface BarDatum {
  label: string;
  value: number;
}

interface BarChartProps {
  data: BarDatum[];
  /** Formats values for axis, tooltip and table. */
  format: (value: number) => string;
  /** Accessible name of the chart (the card title names the single series). */
  label: string;
  ticks?: number;
}

/**
 * Single-series vertical bar chart (CSS, no chart lib).
 * Single series → no legend; brand green; 4px rounded tops on the baseline;
 * recessive grid; per-bar hover tooltip; visually hidden table for screen readers.
 */
export function BarChart({ data, format, label, ticks = 4 }: BarChartProps) {
  const max = Math.max(...data.map((d) => d.value));
  const step = Math.ceil(max / ticks / 1000) * 1000 || 1;
  const top = step * ticks;
  const gridValues = Array.from({ length: ticks + 1 }, (_, i) => step * (ticks - i));

  return (
    <figure className={styles.figure} aria-label={label}>
      <div className={styles.plot}>
        <div className={styles.axis} aria-hidden="true">
          {gridValues.map((v) => (
            <span key={v}>{format(v)}</span>
          ))}
        </div>
        <div className={styles.area}>
          {gridValues.map((v) => (
            <span key={v} className={styles.grid} style={{ bottom: `${(v / top) * 100}%` }} aria-hidden="true" />
          ))}
          <div className={styles.bars} aria-hidden="true">
            {data.map((d) => (
              <div key={d.label} className={styles.slot}>
                <div className={styles.bar} style={{ height: `${(d.value / top) * 100}%` }}>
                  <span className={styles.tooltip}>
                    <strong>{format(d.value)}</strong>
                    {d.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className={styles.labels} aria-hidden="true">
          {data.map((d) => (
            <span key={d.label}>{d.label}</span>
          ))}
        </div>
      </div>
      <table className={styles.srTable}>
        <caption>{label}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Ranked horizontal bars with direct value labels (top-N lists). */
export function RankedBars({ data, format }: { data: BarDatum[]; format: (value: number) => string }) {
  const max = Math.max(...data.map((d) => d.value));
  return (
    <ul className={styles.ranked}>
      {data.map((d) => (
        <li key={d.label}>
          <div className={styles.rankedHead}>
            <span>{d.label}</span>
            <span className={styles.rankedValue}>{format(d.value)}</span>
          </div>
          <div className={styles.track}>
            <span style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
