import { useEffect, useState, useCallback } from 'react';
import { ExternalLink, RefreshCw, Package, Tag } from 'lucide-react';
import { fetchFrameworks } from '../api/client';
import type { FrameworkRelease } from '../types';

const CATEGORY_COLORS: Record<string, string> = {
  'Training Framework': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'Model Library': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
  'LLM Framework': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'Local Inference': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Inference Engine': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  'Compiler': 'bg-red-500/20 text-red-300 border-red-500/30',
  'Fine-tuning': 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  'Generative AI': 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  'AI Agents': 'bg-teal-500/20 text-teal-300 border-teal-500/30',
};

function getCategoryStyle(cat: string | null) {
  return CATEGORY_COLORS[cat || ''] || 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30';
}

function formatReleaseDate(dateStr: string | null): string {
  if (!dateStr) return 'Unknown';
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 1) return 'Today';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function FrameworkPanel() {
  const [frameworks, setFrameworks] = useState<FrameworkRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchFrameworks(signal);
      setFrameworks(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load framework data.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    const interval = setInterval(() => loadData(), 6 * 60 * 60 * 1000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [loadData]);

  const categories = [...new Set(frameworks.map((f) => f.category).filter(Boolean))] as string[];
  const filtered = selectedCategory
    ? frameworks.filter((f) => f.category === selectedCategory)
    : frameworks;

  if (error) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <Package className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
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
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {Array.from({ length: 15 }).map((_, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 animate-pulse">
            <div className="h-3 bg-zinc-800 rounded w-2/3 mb-2" />
            <div className="h-5 bg-zinc-800 rounded w-1/2 mb-3" />
            <div className="h-3 bg-zinc-800 rounded w-1/3" />
          </div>
        ))}
      </div>
    );
  }

  if (frameworks.length === 0) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <Package className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400">No framework data yet. Data will appear after the first fetch.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Tag className="w-4 h-4 text-zinc-500 flex-shrink-0" />
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            !selectedCategory ? 'bg-violet-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedCategory === cat ? 'bg-violet-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
        {filtered.map((fw) => (
          <a
            key={fw.id}
            href={fw.release_url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="group bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all flex items-center justify-between gap-2"
          >
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-zinc-200 group-hover:text-violet-300 transition-colors truncate">
                {fw.display_name || fw.name}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-[10px] font-mono font-medium ${getCategoryStyle(fw.category).split(' ').find(c => c.startsWith('text-')) || 'text-zinc-400'}`}>
                  {fw.version || '—'}
                </span>
                {fw.release_date && (
                  <span className="text-[10px] text-zinc-600">· {formatReleaseDate(fw.release_date)}</span>
                )}
              </div>
            </div>
            <ExternalLink className="w-3 h-3 text-zinc-700 group-hover:text-violet-400 flex-shrink-0 transition-colors" />
          </a>
        ))}
      </div>
    </div>
  );
}
