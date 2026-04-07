import { useEffect, useState, useCallback, useMemo } from 'react';
import { RefreshCw, TrendingUp, TrendingDown, ChevronDown, ChevronUp, BarChart3 } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { fetchStocks, fetchLatestStocks } from '../api/client';
import type { StockPrice } from '../types';
import StockChart from './StockChart';

type SortField = 'ticker' | 'close' | 'change_pct';
type SortDir = 'asc' | 'desc';

function SortIcon({ field, activeField, dir }: { field: SortField; activeField: SortField; dir: SortDir }) {
  if (activeField !== field) return null;
  return dir === 'asc'
    ? <ChevronUp className="w-3 h-3 inline ml-0.5" />
    : <ChevronDown className="w-3 h-3 inline ml-0.5" />;
}

export default function StockTrackerPanel() {
  const [allPrices, setAllPrices] = useState<StockPrice[]>([]);
  const [latestPrices, setLatestPrices] = useState<StockPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedTicker, setExpandedTicker] = useState<string | null>(null);
  const [sortField, setSortField] = useState<SortField>('ticker');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const loadData = useCallback(async (signal?: AbortSignal) => {
    try {
      const [allData, latestData] = await Promise.all([
        fetchStocks(undefined, 30, signal),
        fetchLatestStocks(signal),
      ]);
      setAllPrices(allData);
      setLatestPrices(latestData);
      setError(null);
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load stock data');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    const interval = setInterval(() => loadData(), 5 * 60 * 1000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [loadData]);

  const sparklineData = useMemo(() => {
    const grouped: Record<string, { date: string; close: number }[]> = {};
    for (const price of allPrices) {
      (grouped[price.ticker] ??= []).push({ date: price.date, close: price.close || 0 });
    }
    for (const ticker of Object.keys(grouped)) {
      grouped[ticker].sort((a, b) => a.date.localeCompare(b.date));
    }
    return grouped;
  }, [allPrices]);

  const expandedChartData = useMemo(() => {
    if (!expandedTicker) return [];
    return allPrices.filter((p) => p.ticker === expandedTicker);
  }, [allPrices, expandedTicker]);

  const sortedLatest = useMemo(() => {
    return [...latestPrices].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'ticker') cmp = a.ticker.localeCompare(b.ticker);
      else if (sortField === 'close') cmp = (a.close || 0) - (b.close || 0);
      else if (sortField === 'change_pct') cmp = (a.change_pct || 0) - (b.change_pct || 0);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [latestPrices, sortField, sortDir]);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }

  if (error) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-center">
        <BarChart3 className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
        <p className="text-zinc-400 text-sm mb-3">{error}</p>
        <button
          onClick={() => { setLoading(true); loadData(); }}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs font-medium transition-colors"
        >
          <RefreshCw className="w-3 h-3" /> Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="h-4 bg-zinc-800 rounded w-12" />
              <div className="h-4 bg-zinc-800 rounded w-16 ml-auto" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (latestPrices.length === 0) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-center">
        <BarChart3 className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
        <p className="text-zinc-400 text-sm">No stock data yet. Waiting for first fetch...</p>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-800 text-zinc-500 text-xs">
            <th
              className="text-left py-2.5 px-3 font-medium cursor-pointer hover:text-zinc-300 transition-colors"
              onClick={() => toggleSort('ticker')}
            >
              Ticker <SortIcon field="ticker" activeField={sortField} dir={sortDir} />
            </th>
            <th className="text-center py-2.5 px-2 font-medium w-20">30d</th>
            <th
              className="text-right py-2.5 px-2 font-medium cursor-pointer hover:text-zinc-300 transition-colors"
              onClick={() => toggleSort('close')}
            >
              Price <SortIcon field="close" activeField={sortField} dir={sortDir} />
            </th>
            <th
              className="text-right py-2.5 px-3 font-medium cursor-pointer hover:text-zinc-300 transition-colors"
              onClick={() => toggleSort('change_pct')}
            >
              Change <SortIcon field="change_pct" activeField={sortField} dir={sortDir} />
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedLatest.map((stock) => {
            const isExpanded = expandedTicker === stock.ticker;
            const changePct = stock.change_pct || 0;
            const isUp = changePct >= 0;
            const sparkData = sparklineData[stock.ticker] || [];
            const sparkIsUp =
              sparkData.length >= 2 && sparkData[sparkData.length - 1].close >= sparkData[0].close;

            return (
              <tr key={stock.ticker} className="border-b border-zinc-800/50 last:border-0">
                <td colSpan={4} className="p-0">
                  <button
                    onClick={() => setExpandedTicker(isExpanded ? null : stock.ticker)}
                    className="w-full flex items-center hover:bg-zinc-800/30 transition-colors"
                    aria-expanded={isExpanded}
                  >
                    <span className="text-left py-2.5 px-3 flex-shrink-0 w-[100px]">
                      <span className="font-medium text-zinc-200">{stock.ticker}</span>
                      <span className="block text-[10px] text-zinc-500 truncate">
                        {stock.company_name}
                      </span>
                    </span>
                    <span className="w-20 flex-shrink-0 px-1">
                      {sparkData.length > 1 && (
                        <ResponsiveContainer width="100%" height={30}>
                          <LineChart data={sparkData}>
                            <Line
                              type="monotone"
                              dataKey="close"
                              stroke={sparkIsUp ? '#34d399' : '#f87171'}
                              strokeWidth={1.5}
                              dot={false}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </span>
                    <span className="text-right flex-1 px-2 text-zinc-200 font-mono text-xs">
                      ${stock.close?.toFixed(2)}
                    </span>
                    <span
                      className={`text-right px-3 flex items-center gap-1 justify-end font-mono text-xs font-medium ${
                        isUp ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {isUp ? '+' : ''}
                      {changePct.toFixed(2)}%
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="px-3 pb-3">
                      <StockChart
                        data={expandedChartData}
                        ticker={stock.ticker}
                        companyName={stock.company_name || stock.ticker}
                      />
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
