import { useEffect, useState, useCallback } from 'react';
import {
  Brain, Activity, TrendingUp, Users, GraduationCap,
  Sun, Moon, Package, GitBranch, BarChart3, DollarSign, Cpu, Layers, Zap,
  ChevronDown, ChevronUp, RefreshCw,
} from 'lucide-react';
import ErrorBoundary from './ErrorBoundary';
import AINewsPanel from './AINewsPanel';
import CloudStatusPanel from './CloudStatusPanel';
import StockTrackerPanel from './StockTrackerPanel';
import LLMStatusPanel from './LLMStatusPanel';
import FrameworkPanel from './FrameworkPanel';
import TrendingReposPanel from './TrendingReposPanel';
import BenchmarkPanel from './BenchmarkPanel';
import PricingPanel from './PricingPanel';
import GPUPanel from './GPUPanel';
import ModelComparisonPanel from './ModelComparisonPanel';
import AITooltip from './AITooltip';
import { recordVisit, fetchVisitorStats } from '../api/client';
import type { VisitorStats } from '../types';

interface SectionProps {
  id: string;
  icon: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  accentColor?: string;
}

function Section({ id, icon, title, subtitle, badge, defaultOpen = false, children, accentColor = 'text-violet-400' }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border border-zinc-800 rounded-2xl overflow-hidden transition-all">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-5 py-4 bg-zinc-900/60 hover:bg-zinc-900/90 transition-colors text-left group"
        aria-expanded={open}
        aria-controls={`section-${id}`}
      >
        <span className={accentColor}>{icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-zinc-100">{title}</span>
            {badge && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-500/20 text-violet-300 border border-violet-500/30">
                {badge}
              </span>
            )}
            {subtitle && (
              <span className="text-xs text-zinc-500 hidden sm:inline">{subtitle}</span>
            )}
          </div>
        </div>
        <span className="text-zinc-500 group-hover:text-zinc-300 transition-colors flex-shrink-0">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div id={`section-${id}`} className="p-5 border-t border-zinc-800">
          {children}
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [visitors, setVisitors] = useState<VisitorStats | null>(null);
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem('theme');
    if (stored) return stored === 'dark';
    return true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      root.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    recordVisit()
      .then(setVisitors)
      .catch(() => {
        fetchVisitorStats()
          .then(setVisitors)
          .catch(() => {});
      });
  }, []);

  const bg = darkMode ? 'bg-zinc-950 text-zinc-100' : 'bg-zinc-50 text-zinc-900';
  const headerBg = darkMode ? 'border-zinc-800 bg-zinc-950/80' : 'border-zinc-200 bg-white/80';
  const footerBg = darkMode ? 'border-zinc-800 bg-zinc-950/90' : 'border-zinc-200 bg-white/90';

  return (
    <div className={`min-h-screen ${bg} flex flex-col transition-colors duration-200`}>
      <header className={`border-b ${headerBg} backdrop-blur-sm sticky top-0 z-50`}>
        <div className="max-w-[1920px] mx-auto px-6 py-4 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Brain className="w-8 h-8 text-violet-400" />
            <h1 className="text-2xl font-bold tracking-tight">AI Intelligence Dashboard</h1>
          </div>
          <div className="ml-auto flex items-center gap-4 text-sm text-zinc-500">
            <span className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" />
              Live
            </span>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg transition-colors ${darkMode ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300' : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600'}`}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1920px] mx-auto p-6 flex-1 w-full space-y-3">

        <Section
          id="news"
          icon={<Brain className="w-5 h-5" />}
          title="AI Release News"
          subtitle="from official company blogs"
          badge="Live"
          defaultOpen={true}
          accentColor="text-violet-400"
        >
          <ErrorBoundary fallbackTitle="News panel failed to load">
            <AINewsPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="benchmarks"
          icon={<BarChart3 className="w-5 h-5" />}
          title={<><AITooltip term="LLM">Model</AITooltip> Benchmarks</>}
          subtitle={<><AITooltip term="MMLU">MMLU</AITooltip> · <AITooltip term="HumanEval">HumanEval</AITooltip> · MT-Bench · MATH</>}
          defaultOpen={true}
          accentColor="text-violet-400"
        >
          <ErrorBoundary fallbackTitle="Benchmark panel failed to load">
            <BenchmarkPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="models"
          icon={<Layers className="w-5 h-5" />}
          title="Model Comparison"
          subtitle="capabilities, context & licensing"
          defaultOpen={false}
          accentColor="text-sky-400"
        >
          <ErrorBoundary fallbackTitle="Model comparison panel failed to load">
            <ModelComparisonPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="pricing"
          icon={<DollarSign className="w-5 h-5" />}
          title="API Pricing"
          subtitle={<>cost per 1M <AITooltip term="Token">tokens</AITooltip></>}
          defaultOpen={false}
          accentColor="text-emerald-400"
        >
          <ErrorBoundary fallbackTitle="Pricing panel failed to load">
            <PricingPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="llm-status"
          icon={<Zap className="w-5 h-5" />}
          title="LLM API Status"
          subtitle="OpenAI · Anthropic · Groq · HuggingFace · more"
          badge="5 min"
          defaultOpen={true}
          accentColor="text-amber-400"
        >
          <ErrorBoundary fallbackTitle="LLM API status failed to load">
            <LLMStatusPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="cloud-status"
          icon={<Activity className="w-5 h-5" />}
          title="Cloud Provider Status"
          subtitle="AWS · Azure · GCP · and 11 more"
          badge="5 min"
          defaultOpen={false}
          accentColor="text-emerald-400"
        >
          <ErrorBoundary fallbackTitle="Cloud status failed to load">
            <CloudStatusPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="gpu"
          icon={<Cpu className="w-5 h-5" />}
          title="GPU Compute Pricing"
          subtitle={<><AITooltip term="H100">H100</AITooltip> · <AITooltip term="A100">A100</AITooltip> · spot & on-demand</>}
          defaultOpen={false}
          accentColor="text-pink-400"
        >
          <ErrorBoundary fallbackTitle="GPU pricing panel failed to load">
            <GPUPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="frameworks"
          icon={<Package className="w-5 h-5" />}
          title="AI Framework Versions"
          subtitle="latest releases from GitHub"
          badge="6 hr"
          defaultOpen={true}
          accentColor="text-blue-400"
        >
          <ErrorBoundary fallbackTitle="Framework panel failed to load">
            <FrameworkPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="repos"
          icon={<GitBranch className="w-5 h-5" />}
          title="Trending AI Repos"
          subtitle="top starred AI/ML projects on GitHub"
          badge="6 hr"
          defaultOpen={false}
          accentColor="text-zinc-400"
        >
          <ErrorBoundary fallbackTitle="Trending repos panel failed to load">
            <TrendingReposPanel />
          </ErrorBoundary>
        </Section>

        <Section
          id="stocks"
          icon={<TrendingUp className="w-5 h-5" />}
          title="Stock Tracker"
          subtitle="AI & cloud companies · OHLCV"
          defaultOpen={false}
          accentColor="text-blue-400"
        >
          <ErrorBoundary fallbackTitle="Stock tracker failed to load">
            <StockTrackerPanel />
          </ErrorBoundary>
        </Section>

      </main>

      <footer className={`border-t ${footerBg} mt-4`}>
        <div className="max-w-[1920px] mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-zinc-500">
          <div className="flex items-center gap-2">
            <GraduationCap className={`w-4 h-4 ${darkMode ? 'text-violet-400/70' : 'text-violet-500/70'}`} />
            <span>
              For <strong className={darkMode ? 'text-zinc-400' : 'text-zinc-600'}>educational purposes</strong> only.
              Data sourced from official company websites & public APIs.
            </span>
          </div>
          {visitors && (
            <span className="flex items-center gap-1.5 flex-shrink-0">
              <Users className={`w-4 h-4 ${darkMode ? 'text-violet-400/70' : 'text-violet-500/70'}`} />
              <strong className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>{visitors.monthly_count.toLocaleString()}</strong>
              <span>visitors this month</span>
            </span>
          )}
        </div>
      </footer>
    </div>
  );
}
