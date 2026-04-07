import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { StockPrice, TooltipPayloadEntry } from '../types';

interface StockChartProps {
  data: StockPrice[];
  ticker: string;
  companyName: string;
}

interface ChartDataPoint {
  date: string;
  close: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as unknown as ChartDataPoint;
  return (
    <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="font-medium text-zinc-200 mb-1">{label}</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
        <span className="text-zinc-400">Open</span>
        <span className="text-right text-zinc-200">${d.open?.toFixed(2)}</span>
        <span className="text-zinc-400">Close</span>
        <span className="text-right text-zinc-200">${d.close?.toFixed(2)}</span>
        <span className="text-zinc-400">High</span>
        <span className="text-right text-zinc-200">${d.high?.toFixed(2)}</span>
        <span className="text-zinc-400">Low</span>
        <span className="text-right text-zinc-200">${d.low?.toFixed(2)}</span>
        <span className="text-zinc-400">Volume</span>
        <span className="text-right text-zinc-200">
          {d.volume ? (d.volume / 1_000_000).toFixed(1) + 'M' : '-'}
        </span>
      </div>
    </div>
  );
}

export default function StockChart({ data, ticker, companyName }: StockChartProps) {
  const chartData: ChartDataPoint[] = [...data]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({
      date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      close: d.close || 0,
      open: d.open || 0,
      high: d.high || 0,
      low: d.low || 0,
      volume: d.volume || 0,
    }));

  if (chartData.length === 0) {
    return (
      <div className="text-center text-zinc-500 text-sm py-8">
        No price data available
      </div>
    );
  }

  const prices = chartData.map((d) => d.close);
  const minPrice = Math.floor(Math.min(...prices) * 0.995);
  const maxPrice = Math.ceil(Math.max(...prices) * 1.005);
  const isUp = chartData[chartData.length - 1].close >= chartData[0].close;

  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4 mt-2">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-sm font-semibold text-zinc-200">{ticker}</span>
          <span className="text-xs text-zinc-500 ml-2">{companyName}</span>
        </div>
        <span className="text-xs text-zinc-500">30-day chart</span>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: '#71717a' }}
            axisLine={{ stroke: '#3f3f46' }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[minPrice, maxPrice]}
            tick={{ fontSize: 10, fill: '#71717a' }}
            axisLine={{ stroke: '#3f3f46' }}
            tickLine={false}
            tickFormatter={(v: number) => `$${v}`}
            width={60}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="close"
            stroke={isUp ? '#34d399' : '#f87171'}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: isUp ? '#34d399' : '#f87171' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
