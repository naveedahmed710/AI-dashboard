import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, DollarSign, ArrowUpDown, CheckCircle2, XCircle } from 'lucide-react';
import { fetchPricing } from '../api/client';
import type { PricingEntry } from '../types';

type SortKey = 'provider' | 'model' | 'input_per_million' | 'output_per_million' | 'context_window';

const PROVIDER_BADGE: Record<string, string> = {
  OpenAI: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  Anthropic: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  Google: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  Meta: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  'Mistral AI': 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  Cohere: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  DeepSeek: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  xAI: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
  Alibaba: 'bg-red-500/20 text-red-300 border-red-500/30',
  Microsoft: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
};

function getProviderBadge(provider: string) {
  return PROVIDER_BADGE[provider] || 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30';
}

function formatCost(val: number | null): string {
  if (val === null) return 'Open Weights';
  if (val < 0.01) return `$${val.toFixed(4)}`;
  if (val < 1) return `$${val.toFixed(3)}`;
  return `$${val.toFixed(2)}`;
}

export default function PricingPanel() {
  const [entries, setEntries] = useState<PricingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('input_per_million');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPricing(signal);
      setEntries(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load pricing data.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const providers = [...new Set(entries.map((e) => e.provider))];

  const sorted = [...entries]
    .filter((e) => !selectedProvider || e.provider === selectedProvider)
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
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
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
        <DollarSign className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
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
                  <SortButton col="model" label="Model" />
                </th>
                <th className="text-left px-4 py-3 font-medium">Context</th>
                <th className="text-right px-4 py-3 font-medium">
                  <SortButton col="input_per_million" label="Input /1M" />
                </th>
                <th className="text-right px-4 py-3 font-medium">
                  <SortButton col="output_per_million" label="Output /1M" />
                </th>
                <th className="text-left px-4 py-3 font-medium">Modalities</th>
                <th className="text-center px-4 py-3 font-medium">API</th>
                <th className="text-left px-4 py-3 font-medium hidden xl:table-cell">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {sorted.map((entry, i) => (
                <tr
                  key={`${entry.provider}-${entry.model}`}
                  className={`hover:bg-zinc-800/30 transition-colors ${i % 2 === 0 ? '' : 'bg-zinc-900/30'}`}
                >
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getProviderBadge(entry.provider)}`}>
                      {entry.provider}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-zinc-200 whitespace-nowrap">{entry.model}</td>
                  <td className="px-4 py-3 text-zinc-400 font-mono text-xs">{entry.context_window}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    <span className={entry.input_per_million === null ? 'text-emerald-400' : 'text-zinc-300'}>
                      {formatCost(entry.input_per_million)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    <span className={entry.output_per_million === null ? 'text-emerald-400' : 'text-zinc-300'}>
                      {formatCost(entry.output_per_million)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-400 text-xs whitespace-nowrap">{entry.modalities}</td>
                  <td className="px-4 py-3 text-center">
                    {entry.api_available
                      ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" />
                      : <XCircle className="w-4 h-4 text-zinc-600 mx-auto" />
                    }
                  </td>
                  <td className="px-4 py-3 text-zinc-500 text-xs hidden xl:table-cell">{entry.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 border-t border-zinc-800 text-xs text-zinc-600">
          Prices in USD per 1M tokens. Open weights models show free self-hosted cost.
        </div>
      </div>
    </div>
  );
}
