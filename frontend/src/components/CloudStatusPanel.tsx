import { useEffect, useState, useCallback, useMemo } from 'react';
import { ExternalLink, ServerCrash, AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import { fetchCloudStatus } from '../api/client';
import type { CloudStatusWithOutages, CloudComponent, OutageEvent, ParsedCloudStatus } from '../types';

const INDICATOR_STYLES: Record<string, { dot: string; bg: string; border: string; label: string }> = {
  none:        { dot: 'bg-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-500/20', label: 'Operational' },
  operational: { dot: 'bg-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-500/20', label: 'Operational' },
  minor:       { dot: 'bg-yellow-400',  bg: 'bg-yellow-400/10',  border: 'border-yellow-500/20',  label: 'Minor Issues' },
  major:       { dot: 'bg-orange-400',  bg: 'bg-orange-400/10',  border: 'border-orange-500/20',  label: 'Major Outage' },
  critical:    { dot: 'bg-red-500',     bg: 'bg-red-500/10',     border: 'border-red-500/20',     label: 'Critical' },
  unknown:     { dot: 'bg-zinc-500',    bg: 'bg-zinc-500/10',    border: 'border-zinc-600/20',    label: 'Unknown' },
};

const COMPONENT_STATUS_DOT: Record<string, string> = {
  operational: 'bg-emerald-400',
  degraded_performance: 'bg-yellow-400',
  partial_outage: 'bg-orange-400',
  major_outage: 'bg-red-500',
  under_maintenance: 'bg-blue-400',
};

const OUTAGE_INDICATOR_STYLE: Record<string, { dot: string; text: string }> = {
  minor:    { dot: 'bg-yellow-400', text: 'text-yellow-300' },
  major:    { dot: 'bg-orange-400', text: 'text-orange-300' },
  critical: { dot: 'bg-red-500',    text: 'text-red-300' },
  unknown:  { dot: 'bg-zinc-500',   text: 'text-zinc-400' },
};

function getStyle(indicator: string) {
  return INDICATOR_STYLES[indicator] || INDICATOR_STYLES.unknown;
}

function formatTime(dateStr: string | null): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatOutageTime(dateStr: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function parseComponents(raw: string | null): CloudComponent[] {
  if (!raw) return [];
  try {
    return JSON.parse(raw) as CloudComponent[];
  } catch {
    return [];
  }
}

export default function CloudStatusPanel() {
  const [rawStatuses, setRawStatuses] = useState<CloudStatusWithOutages[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await fetchCloudStatus('cloud_infra', signal);
      setRawStatuses(data);
      setError(null);
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load cloud status');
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

  const statuses: ParsedCloudStatus[] = useMemo(
    () =>
      rawStatuses.map((entry) => ({
        ...entry,
        parsedComponents: parseComponents(entry.current.components),
      })),
    [rawStatuses],
  );

  const totalOutages = useMemo(
    () => statuses.reduce((sum, s) => sum + s.outages_24h.length, 0),
    [statuses],
  );

  const providersWithOutages = useMemo(
    () => statuses.filter((s) => s.outages_24h.length > 0),
    [statuses],
  );

  if (error) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <ServerCrash className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400 mb-4">{error}</p>
        <button
          onClick={() => { setLoading(true); loadData(); }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 animate-pulse">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2.5 h-2.5 bg-zinc-800 rounded-full" />
                <div className="h-4 bg-zinc-800 rounded w-2/3" />
              </div>
              <div className="h-3 bg-zinc-800 rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (statuses.length === 0) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <ServerCrash className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400">No status data yet. Waiting for first poll...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {statuses.map((entry) => {
          const { current, outages_24h, parsedComponents } = entry;
          const style = getStyle(current.indicator);
          const isExpanded = expanded === current.provider;
          const hasOutages = outages_24h.length > 0;
          const isNonOperational = current.indicator !== 'none' && current.indicator !== 'operational';

          return (
            <div
              key={current.provider}
              className={`border rounded-xl transition-all ${style.border} ${style.bg} ${isExpanded ? 'col-span-full' : ''}`}
            >
              <button
                onClick={() => setExpanded(isExpanded ? null : current.provider)}
                className="w-full text-left p-4"
                aria-expanded={isExpanded}
                aria-controls={`cloud-${current.provider}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${style.dot} ${isNonOperational ? 'animate-pulse' : ''}`} />
                  <span className="text-sm font-semibold truncate">{current.provider}</span>
                  {hasOutages && (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 ml-auto" />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500">{style.label}</span>
                  <span className="text-[10px] text-zinc-600">{formatTime(current.checked_at)}</span>
                </div>
              </button>

              {isExpanded && (
                <div id={`cloud-${current.provider}`} className="px-4 pb-4 space-y-3 border-t border-zinc-800/50 pt-3" role="region">
                  <p className="text-xs text-zinc-400">{current.description}</p>

                  {parsedComponents.length > 0 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-zinc-600 mb-1.5 font-medium">Components</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
                        {parsedComponents.map((comp) => (
                          <div key={comp.name} className="flex items-center gap-2 text-xs py-0.5">
                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${COMPONENT_STATUS_DOT[comp.status] || 'bg-zinc-500'}`} />
                            <span className="text-zinc-400 truncate">{comp.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {hasOutages && <OutageHistory outages={outages_24h} />}

                  {current.status_url && (
                    <a
                      href={current.status_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors"
                    >
                      Visit status page <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {totalOutages > 0 ? (
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-semibold text-amber-300">
              Outages in the Last 24 Hours
            </h3>
            <span className="ml-auto text-xs text-amber-400/70 bg-amber-400/10 px-2 py-0.5 rounded-full font-medium">
              {totalOutages} event{totalOutages !== 1 ? 's' : ''} across {providersWithOutages.length} provider{providersWithOutages.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="space-y-2">
            {providersWithOutages.map((entry) => (
              <div key={entry.current.provider} className="bg-zinc-900/60 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-medium text-zinc-200">{entry.current.provider}</span>
                  <span className="text-xs text-zinc-500">{entry.outages_24h.length} incident{entry.outages_24h.length !== 1 ? 's' : ''}</span>
                </div>
                <OutageHistory outages={entry.outages_24h} compact />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-emerald-400/5 border border-emerald-500/20 rounded-xl p-4 flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="text-sm text-emerald-300/80">No outages detected in the last 24 hours across all providers</span>
        </div>
      )}
    </div>
  );
}

function OutageHistory({ outages, compact = false }: { outages: OutageEvent[]; compact?: boolean }) {
  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      {!compact && (
        <p className="text-[10px] uppercase tracking-wider text-zinc-600 mb-1.5 font-medium flex items-center gap-1">
          <Clock className="w-3 h-3" /> Outages in last 24h
        </p>
      )}
      {outages.map((outage) => {
        const oi = OUTAGE_INDICATOR_STYLE[outage.indicator] || OUTAGE_INDICATOR_STYLE.unknown;
        return (
          <div key={`${outage.provider}-${outage.indicator}-${outage.checked_at}`} className="flex items-start gap-2 text-xs">
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5 ${oi.dot}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className={`font-medium capitalize ${oi.text}`}>
                  {outage.indicator.replace(/_/g, ' ')}
                </span>
                <span className="text-zinc-600">{formatOutageTime(outage.checked_at)}</span>
              </div>
              {outage.description && (
                <p className="text-zinc-500 truncate">{outage.description}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
