import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Cpu, ArrowUpDown } from 'lucide-react';
import { fetchGPUPricing } from '../api/client';
import type { GPUPrice } from '../types';

type SortKey = 'provider' | 'gpu_model' | 'price_per_hour' | 'vram_gb';

const PROVIDER_BADGE: Record<string, string> = {
  'Lambda Labs': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
  'RunPod': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'AWS (On-Demand)': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Google Cloud': 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  'Microsoft Azure': 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  'CoreWeave': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
};

function getProviderBadge(provider: string) {
  return PROVIDER_BADGE[provider] || 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30';
}

function getAvailabilityStyle(avail: string) {
  if (avail === 'available') return 'bg-emerald-400 animate-pulse';
  if (avail === 'unavailable') return 'bg-red-500';
  return 'bg-zinc-500';
}

export default function GPUPanel() {
  const [prices, setPrices] = useState<GPUPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('price_per_hour');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGPUPricing(signal);
      setPrices(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load GPU pricing.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    const interval = setInterval(() => loadData(), 30 * 60 * 1000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [loadData]);

  const providers = [...new Set(prices.map((p) => p.provider))];

  const sorted = [...prices]
    .filter((p) => !selectedProvider || p.provider === selectedProvider)
    .sort((a, b) => {
      let aVal: string | number | null = a[sortKey] ?? null;
      let bVal: string | number | null = b[sortKey] ?? null;
      if (aVal === null) aVal = sortAsc ? Infinity : -Infinity;
      if (bVal === null) bVal = sortAsc ? Infinity : -Infinity;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  }

  function SortButton({ col, label }: { col: SortKey; label: string }) {
    return (
      <button
        onClick={() => handleSort(col)}
        className="flex items-center gap-1 hover:text-zinc-200 transition-colors whitespace-nowrap"
      >
        {label}
        <ArrowUpDown className={`w-3 h-3 ${sortKey === col ? 'text-violet-400' : 'text-zinc-600'}`} />
      </button>
    );
  }

  if (error) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <Cpu className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400 mb-4">{error}</p>
        <button onClick={() => loadData()} className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-colors">
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 animate-pulse">
        <div className="h-8 bg-zinc-800 rounded mb-4 w-1/2" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 bg-zinc-800 rounded mb-2" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setSelectedProvider(null)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            !selectedProvider ? 'bg-violet-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
          }`}
        >
          All Providers
        </button>
        {providers.map((p) => (
          <button
            key={p}
            onClick={() => setSelectedProvider(selectedProvider === p ? null : p)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedProvider === p ? 'bg-violet-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs text-zinc-500 uppercase tracking-wider">
                <th className="text-left px-4 py-3 font-medium">
                  <SortButton col="provider" label="Provider" />
                </th>
                <th className="text-left px-4 py-3 font-medium">
                  <SortButton col="gpu_model" label="GPU" />
                </th>
                <th className="text-right px-4 py-3 font-medium">
                  <SortButton col="vram_gb" label="VRAM" />
                </th>
                <th className="text-right px-4 py-3 font-medium">
                  <SortButton col="price_per_hour" label="$/hr" />
                </th>
                <th className="text-center px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Region</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {sorted.map((entry, i) => (
                <tr
                  key={`${entry.provider}-${entry.gpu_model}-${i}`}
                  className={`hover:bg-zinc-800/30 transition-colors ${i % 2 === 0 ? '' : 'bg-zinc-900/30'}`}
                >
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getProviderBadge(entry.provider)}`}>
                      {entry.provider}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-zinc-200 whitespace-nowrap">{entry.gpu_model}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-zinc-400">
                    {entry.vram_gb ? `${entry.vram_gb} GB` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-sm font-semibold">
                    {entry.price_per_hour !== null
                      ? <span className="text-emerald-400">${entry.price_per_hour.toFixed(2)}</span>
                      : <span className="text-zinc-600">—</span>
                    }
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${getAvailabilityStyle(entry.availability)}`} />
                      <span className="text-xs text-zinc-500 capitalize">{entry.availability}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-zinc-500 text-xs">{entry.region || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 border-t border-zinc-800 text-xs text-zinc-600">
          Lambda Labs prices fetched live. AWS/GCP/Azure show per-GPU on-demand pricing. Prices may vary.
        </div>
      </div>
    </div>
  );
}
