import type { AppSettings, IndicatorMeta } from '../types';
import {
  DEPARTMENT_INDICATORS,
  PERSONAL_INDICATORS,
  SCORE_LABELS,
} from './constants';
import { supabase } from './supabase';

const LOCAL_SETTINGS_KEY = 'hmp_pgpaud_app_settings';

export const DEFAULT_HERO_IMAGE_URL =
  '/src/assets/images/hero_pgpaud_welcome_1797187659872.jpg';
export const DEFAULT_THANKYOU_IMAGE_URL =
  '/src/assets/images/thankyou_pgpaud_appreciation_1797187660059.jpg';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  org_name: 'HMP PG-PAUD UNESA',
  period: '2025–2026',
  logo_url: '',
  hero_image_url: '',
  thankyou_image_url: '',
  department_indicators: DEPARTMENT_INDICATORS.map((item) => ({ ...item })),
  personal_indicators: PERSONAL_INDICATORS.map((item) => ({ ...item })),
  score_labels: { ...SCORE_LABELS },
};

function mergeIndicators(
  defaults: IndicatorMeta[],
  incoming: unknown
): IndicatorMeta[] {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return defaults.map((item) => ({ ...item }));
  }
  const byKey = new Map<string, Partial<IndicatorMeta>>();
  incoming.forEach((item) => {
    if (item && typeof item === 'object' && 'key' in item) {
      const typed = item as Partial<IndicatorMeta>;
      if (typed.key) byKey.set(typed.key, typed);
    }
  });
  return defaults.map((def) => {
    const custom = byKey.get(def.key);
    return {
      key: def.key,
      label: custom?.label?.trim() || def.label,
      shortLabel: custom?.shortLabel?.trim() || def.shortLabel,
      description: custom?.description?.trim() || def.description,
    };
  });
}

function mergeScoreLabels(incoming: unknown): Record<number, string> {
  const result: Record<number, string> = { ...SCORE_LABELS };
  if (incoming && typeof incoming === 'object') {
    const record = incoming as Record<string, unknown>;
    [1, 2, 3, 4, 5].forEach((star) => {
      const val = record[String(star)] ?? record[star as unknown as string];
      if (typeof val === 'string' && val.trim().length > 0) {
        result[star] = val.trim();
      }
    });
  }
  return result;
}

export async function loadAppSettings(): Promise<AppSettings> {
  let cached: AppSettings = {
    ...DEFAULT_APP_SETTINGS,
    department_indicators: DEFAULT_APP_SETTINGS.department_indicators.map((i) => ({ ...i })),
    personal_indicators: DEFAULT_APP_SETTINGS.personal_indicators.map((i) => ({ ...i })),
    score_labels: { ...DEFAULT_APP_SETTINGS.score_labels },
  };

  try {
    const raw = window.localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      cached = {
        org_name: parsed.org_name || DEFAULT_APP_SETTINGS.org_name,
        period: parsed.period || DEFAULT_APP_SETTINGS.period,
        logo_url: parsed.logo_url || '',
        hero_image_url: parsed.hero_image_url || '',
        thankyou_image_url: parsed.thankyou_image_url || '',
        department_indicators: mergeIndicators(
          DEPARTMENT_INDICATORS,
          parsed.department_indicators
        ),
        personal_indicators: mergeIndicators(
          PERSONAL_INDICATORS,
          parsed.personal_indicators
        ),
        score_labels: mergeScoreLabels(parsed.score_labels),
      };
    }
  } catch {
    // Ignore storage parse issues
  }

  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select(
        'org_name, period, logo_url, hero_image_url, thankyou_image_url, department_indicators, personal_indicators, score_labels'
      )
      .eq('id', 'default')
      .maybeSingle();

    if (!error && data) {
      const merged: AppSettings = {
        org_name: data.org_name || DEFAULT_APP_SETTINGS.org_name,
        period: data.period || DEFAULT_APP_SETTINGS.period,
        logo_url: data.logo_url || '',
        hero_image_url: data.hero_image_url || '',
        thankyou_image_url: data.thankyou_image_url || '',
        department_indicators: mergeIndicators(
          DEPARTMENT_INDICATORS,
          data.department_indicators
        ),
        personal_indicators: mergeIndicators(
          PERSONAL_INDICATORS,
          data.personal_indicators
        ),
        score_labels: mergeScoreLabels(data.score_labels),
      };
      try {
        window.localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(merged));
      } catch {
        // Ignore
      }
      return merged;
    }

    // Fallback query if new columns haven't been migrated yet
    if (error) {
      const { data: basicData, error: basicErr } = await supabase
        .from('app_settings')
        .select('org_name, period, logo_url')
        .eq('id', 'default')
        .maybeSingle();

      if (!basicErr && basicData) {
        return {
          ...cached,
          org_name: basicData.org_name || cached.org_name,
          period: basicData.period || cached.period,
          logo_url: basicData.logo_url || '',
        };
      }
    }
  } catch {
    // Fallback to cached settings
  }

  return cached;
}

export async function saveAppSettings(
  next: AppSettings
): Promise<{ savedToSupabase: boolean; errorMessage?: string }> {
  const clean: AppSettings = {
    org_name: next.org_name.trim() || DEFAULT_APP_SETTINGS.org_name,
    period: next.period.trim() || DEFAULT_APP_SETTINGS.period,
    logo_url: next.logo_url.trim(),
    hero_image_url: next.hero_image_url.trim(),
    thankyou_image_url: next.thankyou_image_url.trim(),
    department_indicators: mergeIndicators(DEPARTMENT_INDICATORS, next.department_indicators),
    personal_indicators: mergeIndicators(PERSONAL_INDICATORS, next.personal_indicators),
    score_labels: mergeScoreLabels(next.score_labels),
  };

  try {
    window.localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(clean));
  } catch {
    // Ignore
  }

  const { error } = await supabase.from('app_settings').upsert({
    id: 'default',
    org_name: clean.org_name,
    period: clean.period,
    logo_url: clean.logo_url,
    hero_image_url: clean.hero_image_url,
    thankyou_image_url: clean.thankyou_image_url,
    department_indicators: clean.department_indicators,
    personal_indicators: clean.personal_indicators,
    score_labels: clean.score_labels,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    // If newer columns (hero_image_url, thankyou_image_url, department_indicators, etc.)
    // haven't been added via SQL migration yet, still persist core branding fields.
    if (
      error.code === '42703' ||
      error.code === 'PGRST204' ||
      error.message.toLowerCase().includes('column')
    ) {
      await supabase.from('app_settings').upsert({
        id: 'default',
        org_name: clean.org_name,
        period: clean.period,
        logo_url: clean.logo_url,
        updated_at: new Date().toISOString(),
      });
    }
    return {
      savedToSupabase: false,
      errorMessage: error.message,
    };
  }

  return { savedToSupabase: true };
}
