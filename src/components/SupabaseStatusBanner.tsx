import { useState } from 'react';
import { AlertTriangle, Copy, Check, RefreshCw, Database, ExternalLink } from 'lucide-react';
import type { SupabaseConnectionStatus } from '../types';
import { SUPABASE_SCHEMA_SQL } from '../lib/schemaSql';
import { SUPABASE_URL } from '../lib/supabase';

interface SupabaseStatusBannerProps {
  connection: SupabaseConnectionStatus;
  onRetry: () => void;
  showSqlHelper?: boolean;
}

export function getSupabaseSqlEditorUrl(): string | null {
  try {
    const hostname = new URL(SUPABASE_URL).hostname;
    const match = hostname.match(/^([a-z0-9-]+)\.supabase\.co$/i);
    if (match && match[1]) {
      return `https://supabase.com/dashboard/project/${match[1]}/sql/new`;
    }
  } catch {
    // ignore
  }
  return null;
}

export function SupabaseStatusBanner({
  connection,
  onRetry,
  showSqlHelper = true,
}: SupabaseStatusBannerProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  if (connection.status === 'connected' || connection.status === 'checking') {
    return null;
  }

  const sqlEditorUrl = getSupabaseSqlEditorUrl();

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setExpanded(true);
    }
  };

  return (
    <div
      role="alert"
      className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6 text-amber-950 shadow-sm"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-amber-700">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display font-bold text-base text-amber-950">
              {connection.message}
            </h3>
            {connection.detail && (
              <p className="text-sm text-amber-900/90 leading-relaxed">{connection.detail}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {showSqlHelper && (connection.status === 'missing_tables' || connection.status === 'rls_error') && (
            <>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-amber-900 text-white hover:bg-amber-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{copied ? 'SQL Tersalin' : '1. Salin SQL Schema'}</span>
              </button>

              {sqlEditorUrl && (
                <a
                  href={sqlEditorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-white border border-amber-300 text-amber-950 hover:bg-amber-100/70 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>2. Buka Supabase SQL Editor</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{expanded ? 'Tutup SQL' : 'Lihat SQL'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>3. Cek Koneksi Lagi</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-amber-200/80">
          <p className="text-xs font-medium text-amber-900 mb-2">
            Klik &ldquo;1. Salin SQL Schema&rdquo;, tempel di Supabase SQL Editor, lalu klik Run:
          </p>
          <pre className="bg-[#2D1A22] text-rose-50 text-xs font-mono p-4 rounded-xl overflow-x-auto max-h-72 leading-relaxed">
            {SUPABASE_SCHEMA_SQL}
          </pre>
        </div>
      )}
    </div>
  );
}
