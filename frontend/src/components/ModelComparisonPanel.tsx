import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Layers, ExternalLink, CheckCircle2, XCircle, Unlock, Lock } from 'lucide-react';
import { fetchModelsInfo } from '../api/client';
import type { ModelInfo } from '../types';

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

export default function ModelComparisonPanel() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [filterOpenOnly, setFilterOpenOnly] = useState(false);
  const [filterAPIOnly, setFilterAPIOnly] = useState(false);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchModelsInfo(signal);
      setModels(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load model data.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const providers = [...new Set(models.map((m) => m.provider))];

  const filtered = models.filter((m) => {
    if (selectedProvider && m.provider !== selectedProvider) return false;
    if (filterOpenOnly && !m.open_weights) return false;
    if (filterAPIOnly && !m.api_available) return false;
    return true;
  });

  if (error) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <Layers className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400 mb-4">{error}</p>
        <button onClick={() => loadData()} className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-colors">
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 animate-pulse">
            <div className="h-4 bg-zinc-800 rounded w-1/3 mb-3" />
            <div className="h-5 bg-zinc-800 rounded w-2/3 mb-4" />
            <div className="h-3 bg-zinc-800 rounded w-full mb-2" />
            <div className="h-3 bg-zinc-800 rounded w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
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
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setFilterOpenOnly(!filterOpenOnly)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterOpenOnly ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-600/50' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            <Unlock className="w-3.5 h-3.5" /> Open Weights
          </button>
          <button
            onClick={() => setFilterAPIOnly(!filterAPIOnly)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterAPIOnly ? 'bg-blue-600/30 text-blue-300 border border-blue-600/50' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> API Available
          </button>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs text-zinc-500 uppercase tracking-wider">
                <th className="text-left px-4 py-3 font-medium">Provider</th>
                <th className="text-left px-4 py-3 font-medium">Model</th>
                <th className="text-left px-4 py-3 font-medium">Context</th>
                <th className="text-left px-4 py-3 font-medium">Params</th>
                <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Modalities</th>
                <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Strengths</th>
                <th className="text-center px-4 py-3 font-medium">API</th>
                <th className="text-center px-4 py-3 font-medium">Open</th>
                <th className="text-left px-4 py-3 font-medium hidden xl:table-cell">License</th>
                <th className="text-center px-4 py-3 font-medium">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {filtered.map((model, i) => (
                <tr key={`${model.provider}-${model.model_name}`} className={`hover:bg-zinc-800/30 transition-colors ${i % 2 === 0 ? '' : 'bg-zinc-900/30'}`}>
                  <td className="px-4 py-2.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getProviderBadge(model.provider)}`}>
                      {model.provider}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="text-sm font-medium text-zinc-200 whitespace-nowrap">{model.model_name}</span>
                    <span className="text-[10px] text-zinc-600 block">{model.release_date}</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-zinc-300 whitespace-nowrap">{model.context_window}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-zinc-400 whitespace-nowrap">{model.parameters}</td>
                  <td className="px-4 py-2.5 hidden md:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {model.modalities.map((m) => (
                        <span key={m} className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-400 border border-zinc-700/50 whitespace-nowrap">{m}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 hidden lg:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {model.strengths.slice(0, 3).map((s) => (
                        <span key={s} className="px-1.5 py-0.5 bg-violet-500/10 rounded text-[10px] text-violet-400 border border-violet-500/20 whitespace-nowrap">{s}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {model.api_available ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /> : <XCircle className="w-4 h-4 text-zinc-700 mx-auto" />}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {model.open_weights ? <Unlock className="w-4 h-4 text-sky-400 mx-auto" /> : <Lock className="w-4 h-4 text-zinc-700 mx-auto" />}
                  </td>
                  <td className="px-4 py-2.5 text-zinc-500 text-xs hidden xl:table-cell whitespace-nowrap">{model.license}</td>
                  <td className="px-4 py-2.5 text-center">
                    <a href={model.api_url} target="_blank" rel="noopener noreferrer" className="text-zinc-600 hover:text-violet-400 transition-colors inline-flex">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
