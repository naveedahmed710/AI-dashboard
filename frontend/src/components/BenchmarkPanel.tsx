import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { fetchBenchmarks, fetchBenchmarkNames } from '../api/client';
import type { BenchmarkScore } from '../types';

const PROVIDER_COLORS: Record<string, string> = {
  OpenAI: '#10b981',
  Anthropic: '#f59e0b',
  Google: '#3b82f6',
  Meta: '#06b6d4',
  'Mistral AI': '#f97316',
  Cohere: '#8b5cf6',
  DeepSeek: '#06b6d4',
  Alibaba: '#ef4444',
  Microsoft: '#0ea5e9',
};

function getProviderColor(provider: string | null): string {
  return PROVIDER_COLORS[provider || ''] || '#71717a';
}

const BENCHMARK_INFO: Record<string, { description: string; scale: string }> = {
  MMLU: { description: 'Massive Multitask Language Understanding — 57-subject knowledge test', scale: 'Score (%)' },
  HumanEval: { description: 'Code generation — pass@1 on programming problems', scale: 'Score (%)' },
  'MT-Bench': { description: 'Multi-turn conversation quality rated by GPT-4', scale: 'Score (1–10)' },
  MATH: { description: 'Competition-level mathematics problems', scale: 'Score (%)' },
};

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: BenchmarkScore }>;
}

function CustomTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const entry = payload[0].payload;
  return (
    <div className="bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-xs shadow-xl">
      <p className="font-semibold text-zinc-100 mb-1">{entry.model_name}</p>
      <p className="text-zinc-400">{entry.provider}</p>
      <p className="text-emerald-400 font-mono mt-1">Score: {entry.score?.toFixed(1)}</p>
    </div>
  );
}

export default function BenchmarkPanel() {
  const [scores, setScores] = useState<BenchmarkScore[]>([]);
  const [benchmarkNames, setBenchmarkNames] = useState<string[]>([]);
  const [selectedBenchmark, setSelectedBenchmark] = useState<string>('MMLU');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [allScores, names] = await Promise.all([
        fetchBenchmarks(undefined, signal),
        fetchBenchmarkNames(signal),
      ]);
      setScores(allScores);
      setBenchmarkNames(names);
      if (names.length > 0 && !names.includes(selectedBenchmark)) {
        setSelectedBenchmark(names[0]);
      }
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load benchmark data.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [selectedBenchmark]);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const filtered = scores
    .filter((s) => s.benchmark === selectedBenchmark)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const benchInfo = BENCHMARK_INFO[selectedBenchmark];

  if (error) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <BarChart3 className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400 mb-4">{error}</p>
        <button
          onClick={() => loadData()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 animate-pulse">
        <div className="h-5 bg-zinc-800 rounded w-1/3 mb-4" />
        <div className="h-64 bg-zinc-800 rounded" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {benchmarkNames.map((name) => (
          <button
            key={name}
            onClick={() => setSelectedBenchmark(name)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedBenchmark === name
                ? 'bg-violet-600 text-white'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {benchInfo && (
        <p className="text-xs text-zinc-500">{benchInfo.description}</p>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={filtered}
              layout="vertical"
              margin={{ top: 0, right: 40, left: 4, bottom: 0 }}
            >
              <XAxis
                type="number"
                domain={[
                  (dataMin: number) => Math.floor(dataMin * 0.9),
                  (dataMax: number) => Math.ceil(dataMax * 1.02),
                ]}
                tick={{ fill: '#71717a', fontSize: 11 }}
                axisLine={{ stroke: '#3f3f46' }}
                tickLine={false}
                label={{ value: benchInfo?.scale || 'Score', position: 'insideBottomRight', offset: -5, fill: '#52525b', fontSize: 10 }}
              />
              <YAxis
                type="category"
                dataKey="model_name"
                tick={{ fill: '#a1a1aa', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={160}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={22}>
                {filtered.map((entry) => (
                  <Cell key={entry.model_name} fill={getProviderColor(entry.provider)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
