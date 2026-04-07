export interface NewsArticle {
  id: number;
  company: string;
  model_family: string | null;
  title: string;
  url: string;
  summary: string | null;
  category: string | null;
  published_at: string | null;
  scraped_at: string | null;
}

export interface CloudStatusCurrent {
  id: number;
  provider: string;
  category: string | null;
  status_url: string | null;
  indicator: string;
  description: string | null;
  components: string | null;
  checked_at: string | null;
}

export interface OutageEvent {
  provider: string;
  indicator: string;
  description: string | null;
  checked_at: string | null;
}

export interface CloudStatusWithOutages {
  current: CloudStatusCurrent;
  outages_24h: OutageEvent[];
}

export interface CloudComponent {
  name: string;
  status: string;
}

export interface ParsedCloudStatus {
  current: CloudStatusCurrent;
  outages_24h: OutageEvent[];
  parsedComponents: CloudComponent[];
}

export interface StockPrice {
  id: number;
  ticker: string;
  company_name: string | null;
  date: string;
  open: number | null;
  close: number | null;
  high: number | null;
  low: number | null;
  volume: number | null;
  change_pct: number | null;
}

export interface VisitorStats {
  monthly_count: number;
  total_count: number;
}

export interface TooltipPayloadEntry {
  payload: Record<string, number | string>;
}

export interface FrameworkRelease {
  id: number;
  name: string;
  display_name: string | null;
  version: string | null;
  release_date: string | null;
  release_url: string | null;
  description: string | null;
  category: string | null;
  scraped_at: string | null;
}

export interface TrendingRepo {
  id: number;
  owner: string;
  name: string;
  full_name: string;
  description: string | null;
  stars: number | null;
  forks: number | null;
  language: string | null;
  url: string | null;
  topics: string | null;
  scraped_at: string | null;
}

export interface BenchmarkScore {
  id: number;
  model_name: string;
  provider: string | null;
  benchmark: string;
  score: number | null;
  rank: number | null;
  scraped_at: string | null;
}

export interface PricingEntry {
  provider: string;
  model: string;
  context_window: string;
  input_per_million: number | null;
  output_per_million: number | null;
  modalities: string;
  api_available: boolean;
  notes: string | null;
}

export interface GPUPrice {
  provider: string;
  gpu_model: string;
  vram_gb: number | null;
  price_per_hour: number | null;
  availability: string;
  region: string | null;
  scraped_at: string | null;
}

export interface ModelInfo {
  model_name: string;
  provider: string;
  release_date: string;
  context_window: string;
  modalities: string[];
  api_available: boolean;
  open_weights: boolean;
  license: string;
  parameters: string;
  strengths: string[];
  api_url: string;
}
