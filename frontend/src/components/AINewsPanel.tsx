import { useEffect, useState, useCallback, useRef } from 'react';
import { ExternalLink, RefreshCw, Newspaper, Filter, Tag } from 'lucide-react';
import { fetchNews, fetchNewsCompanies, fetchNewsCategories } from '../api/client';
import type { NewsArticle } from '../types';

const COMPANY_COLORS: Record<string, string> = {
  'OpenAI': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'Anthropic': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Google DeepMind': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'Meta AI': 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  'xAI': 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
  'Cohere': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  'Mistral AI': 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  'Alibaba (Qwen)': 'bg-red-500/20 text-red-300 border-red-500/30',
  'DeepSeek': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  'Microsoft': 'bg-blue-600/20 text-blue-300 border-blue-600/30',
  'Inflection AI': 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  '01.AI': 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  'NVIDIA': 'bg-green-500/20 text-green-300 border-green-500/30',
  'TII': 'bg-teal-500/20 text-teal-300 border-teal-500/30',
  'AI21 Labs': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
};

const CATEGORY_STYLES: Record<string, string> = {
  research: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  product: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  safety: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  general: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
};

function getCompanyBadge(company: string) {
  const colors = COMPANY_COLORS[company] || 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30';
  return `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors}`;
}

function getCategoryBadge(category: string | null) {
  const key = category || 'general';
  const colors = CATEGORY_STYLES[key] || CATEGORY_STYLES.general;
  return `inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border capitalize ${colors}`;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'Recently';
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AINewsPanel() {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [companies, setCompanies] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string | undefined>();
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const metaLoaded = useRef(false);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const fetches: [Promise<NewsArticle[]>, Promise<string[]>?, Promise<string[]>?] = [
        fetchNews(selectedCompany, selectedCategory, 50, signal),
      ];
      if (!metaLoaded.current) {
        fetches.push(fetchNewsCompanies(signal));
        fetches.push(fetchNewsCategories(signal));
      }
      const results = await Promise.all(fetches);
      setArticles(results[0]);
      if (results[1]) {
        setCompanies(results[1]);
      }
      if (results[2]) {
        setCategories(results[2]);
        metaLoaded.current = true;
      }
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load news. Backend may not be running.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [selectedCompany, selectedCategory]);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    const interval = setInterval(() => loadData(), 30 * 60 * 1000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [loadData]);

  if (error) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <Newspaper className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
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

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-zinc-500 flex-shrink-0" />
          <button
            onClick={() => setSelectedCompany(undefined)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              !selectedCompany
                ? 'bg-violet-600 text-white'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            All Sources
          </button>
          {companies.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCompany(selectedCompany === c ? undefined : c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedCompany === c
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        {categories.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <Tag className="w-4 h-4 text-zinc-500 flex-shrink-0" />
            <button
              onClick={() => setSelectedCategory(undefined)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                !selectedCategory
                  ? 'bg-zinc-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(selectedCategory === cat ? undefined : cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                  selectedCategory === cat
                    ? 'bg-zinc-600 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-zinc-800 rounded w-1/4 mb-3" />
              <div className="h-5 bg-zinc-800 rounded w-3/4 mb-2" />
              <div className="h-3 bg-zinc-800 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
          <Newspaper className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <p className="text-zinc-400">No news articles yet. Data will appear after the first scrape completes.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {articles.map((article) => (
            <a
              key={article.id}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                  <span className={getCompanyBadge(article.company)}>
                    {article.company}
                  </span>
                  {article.category && article.category !== 'general' && (
                    <span className={getCategoryBadge(article.category)}>
                      {article.category}
                    </span>
                  )}
                  <span className="text-[11px] text-zinc-600 ml-auto flex-shrink-0">
                    {formatDate(article.published_at || article.scraped_at)}
                  </span>
                </div>
                <p className="text-sm font-medium text-zinc-200 group-hover:text-violet-300 transition-colors line-clamp-1">
                  {article.title}
                </p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-zinc-600 group-hover:text-violet-400 flex-shrink-0 mt-1 transition-colors" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
