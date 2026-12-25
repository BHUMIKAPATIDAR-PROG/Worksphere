import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART_COLORS } from '../utils';

const axis = { stroke: 'var(--muted)', fontSize: 12, tickLine: false, axisLine: false };
const tip = { contentStyle: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)' }, cursor: { fill: 'rgba(99,102,241,.08)' } };
const NoData = () => <div className="center-pad muted">No data yet</div>;
const hasData = (d) => d && d.some((x) => Object.values(x).some((v) => typeof v === 'number' && v > 0));

export function Donut({ data, height = 240 }) {
  if (!hasData(data)) return <NoData />;
  const visible = data.filter((d) => d.value > 0);
  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer><PieChart>
        <Pie data={visible} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2}>{visible.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie>
        <Tooltip {...tip} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
      </PieChart></ResponsiveContainer>
    </div>
  );
}
export function Bars({ data, x = 'name', keys = ['value'], names, height = 260, horizontal = false, colors = CHART_COLORS, unit = '' }) {
  if (!hasData(data)) return <NoData />;
  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ left: horizontal ? 20 : -10, right: 10 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? <><XAxis type="number" {...axis} /><YAxis type="category" dataKey={x} width={110} {...axis} /></> : <><XAxis dataKey={x} {...axis} /><YAxis allowDecimals={false} {...axis} /></>}
          <Tooltip {...tip} formatter={(v) => `${v}${unit}`} />
          {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
          {keys.map((k, i) => <Bar key={k} dataKey={k} name={names?.[i] || k} fill={colors[i % colors.length]} radius={[5, 5, 0, 0]} maxBarSize={36} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
export function Lines({ data, x = 'month', keys = ['value'], names, height = 260, unit = '' }) {
  if (!hasData(data)) return <NoData />;
  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ left: -10, right: 10 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey={x} {...axis} /><YAxis allowDecimals={false} {...axis} />
          <Tooltip {...tip} formatter={(v) => `${v}${unit}`} />{keys.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
          {keys.map((k, i) => <Line key={k} type="monotone" dataKey={k} name={names?.[i] || k} stroke={CHART_COLORS[i]} strokeWidth={2.5} dot={{ r: 3 }} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
