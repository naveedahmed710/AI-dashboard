import axios from 'axios';
import type {
  NewsArticle, CloudStatusWithOutages, StockPrice, VisitorStats,
  FrameworkRelease, TrendingRepo, BenchmarkScore, PricingEntry, GPUPrice, ModelInfo,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

export function fetchNews(
  company?: string,
  category?: string,
  limit = 50,
  signal?: AbortSignal,
): Promise<NewsArticle[]> {
  const params: Record<string, string | number> = { limit };
  if (company) params.company = company;
  if (category) params.category = category;
  return api.get<NewsArticle[]>('/news', { params, signal }).then((r) => r.data);
}

export function fetchNewsCompanies(signal?: AbortSignal): Promise<string[]> {
  return api.get<string[]>('/news/companies', { signal }).then((r) => r.data);
}

export function fetchNewsCategories(signal?: AbortSignal): Promise<string[]> {
  return api.get<string[]>('/news/categories', { signal }).then((r) => r.data);
}

export function fetchCloudStatus(category?: string, signal?: AbortSignal): Promise<CloudStatusWithOutages[]> {
  const params: Record<string, string> = {};
  if (category) params.category = category;
  return api.get<CloudStatusWithOutages[]>('/cloud-status', { params, signal }).then((r) => r.data);
}

export function fetchStocks(
  ticker?: string,
  days = 30,
  signal?: AbortSignal,
): Promise<StockPrice[]> {
  const params: Record<string, string | number> = { days };
  if (ticker) params.ticker = ticker;
  return api.get<StockPrice[]>('/stocks', { params, signal }).then((r) => r.data);
}

export function fetchLatestStocks(signal?: AbortSignal): Promise<StockPrice[]> {
  return api.get<StockPrice[]>('/stocks/latest', { signal }).then((r) => r.data);
}

export function recordVisit(): Promise<VisitorStats> {
  return api.post<VisitorStats>('/visitors/record').then((r) => r.data);
}

export function fetchVisitorStats(signal?: AbortSignal): Promise<VisitorStats> {
  return api.get<VisitorStats>('/visitors/stats', { signal }).then((r) => r.data);
}

export function fetchFrameworks(signal?: AbortSignal): Promise<FrameworkRelease[]> {
  return api.get<FrameworkRelease[]>('/frameworks', { signal }).then((r) => r.data);
}

export function fetchTrendingRepos(limit = 30, signal?: AbortSignal): Promise<TrendingRepo[]> {
  return api.get<TrendingRepo[]>('/trending-repos', { params: { limit }, signal }).then((r) => r.data);
}

export function fetchBenchmarks(benchmark?: string, signal?: AbortSignal): Promise<BenchmarkScore[]> {
  const params: Record<string, string> = {};
  if (benchmark) params.benchmark = benchmark;
  return api.get<BenchmarkScore[]>('/benchmarks', { params, signal }).then((r) => r.data);
}

export function fetchBenchmarkNames(signal?: AbortSignal): Promise<string[]> {
  return api.get<string[]>('/benchmarks/names', { signal }).then((r) => r.data);
}

export function fetchPricing(signal?: AbortSignal): Promise<PricingEntry[]> {
  return api.get<PricingEntry[]>('/pricing', { signal }).then((r) => r.data);
}

export function fetchGPUPricing(signal?: AbortSignal): Promise<GPUPrice[]> {
  return api.get<GPUPrice[]>('/gpu-pricing', { signal }).then((r) => r.data);
}

export function fetchModelsInfo(signal?: AbortSignal): Promise<ModelInfo[]> {
  return api.get<ModelInfo[]>('/models-info', { signal }).then((r) => r.data);
}
