import type { AppSettings, IndicatorMeta, LayoutSettings } from '../types';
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

export const DEFAULT_LAYOUT_SETTINGS: LayoutSettings = {
  logo_order: 'himpunan-first',
  logo_placement: 'left',
  logo_size: 'sm',
  hero_image_layout: 'right',
  hero_image_focus: 'center',
  hero_image_fit: 'cover',
  thankyou_image_layout: 'right',
  thankyou_image_focus: 'center',
  thankyou_image_fit: 'cover',
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  org_name: 'HMP PG-PAUD UNESA',
  cabinet_name: '',
  period: '2025–2026',
  logo_url: '',
  cabinet_logo_url: '',
  hero_image_url: '',
  thankyou_image_url: '',
  layout_settings: { ...DEFAULT_LAYOUT_SETTINGS },
  department_indicators: DEPARTMENT_INDICATORS.map((item) => ({ ...item })),
  personal_indicators: PERSONAL_INDICATORS.map((item) => ({ ...item })),
  score_labels: { ...SCORE_LABELS },
};

function mergeLayoutSettings(incoming: unknown): LayoutSettings {
  const base: LayoutSettings = { ...DEFAULT_LAYOUT_SETTINGS };
  if (!incoming || typeof incoming !== 'object') return base;
  const raw = incoming as Partial<LayoutSettings>;

  if (raw.logo_order === 'himpunan-first' || raw.logo_order === 'cabinet-first') {
    base.logo_order = raw.logo_order;
  }
  if (raw.logo_placement === 'left' || raw.logo_placement === 'right' || raw.logo_placement === 'split') {
    base.logo_placement = raw.logo_placement;
  }
  if (raw.logo_size === 'sm' || raw.logo_size === 'md' || raw.logo_size === 'lg') {
    base.logo_size = raw.logo_size;
  }
  if (raw.hero_image_layout === 'right' || raw.hero_image_layout === 'left' || raw.hero_image_layout === 'top') {
    base.hero_image_layout = raw.hero_image_layout;
  }
  if (
    raw.hero_image_focus === 'center' ||
    raw.hero_image_focus === 'top' ||
    raw.hero_image_focus === 'bottom' ||
    raw.hero_image_focus === 'left' ||
    raw.hero_image_focus === 'right'
  ) {
    base.hero_image_focus = raw.hero_image_focus;
  }
  if (raw.hero_image_fit === 'cover' || raw.hero_image_fit === 'contain') {
    base.hero_image_fit = raw.hero_image_fit;
  }
  if (
    raw.thankyou_image_layout === 'right' ||
    raw.thankyou_image_layout === 'left' ||
    raw.thankyou_image_layout === 'top'
  ) {
    base.thankyou_image_layout = raw.thankyou_image_layout;
  }
  if (
    raw.thankyou_image_focus === 'center' ||
    raw.thankyou_image_focus === 'top' ||
    raw.thankyou_image_focus === 'bottom' ||
    raw.thankyou_image_focus === 'left' ||
    raw.thankyou_image_focus === 'right'
  ) {
    base.thankyou_image_focus = raw.thankyou_image_focus;
  }
  if (raw.thankyou_image_fit === 'cover' || raw.thankyou_image_fit === 'contain') {
    base.thankyou_image_fit = raw.thankyou_image_fit;
  }

  return base;
}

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
    layout_settings: { ...DEFAULT_LAYOUT_SETTINGS },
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
        cabinet_name: parsed.cabinet_name || '',
        period: parsed.period || DEFAULT_APP_SETTINGS.period,
        logo_url: parsed.logo_url || '',
        cabinet_logo_url: parsed.cabinet_logo_url || '',
        hero_image_url: parsed.hero_image_url || '',
        thankyou_image_url: parsed.thankyou_image_url || '',
        layout_settings: mergeLayoutSettings(parsed.layout_settings),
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
        'org_name, cabinet_name, period, logo_url, cabinet_logo_url, hero_image_url, thankyou_image_url, layout_settings, department_indicators, personal_indicators, score_labels'
      )
      .eq('id', 'default')
      .maybeSingle();

    if (!error && data) {
      const merged: AppSettings = {
        org_name: data.org_name || DEFAULT_APP_SETTINGS.org_name,
        cabinet_name: data.cabinet_name || '',
        period: data.period || DEFAULT_APP_SETTINGS.period,
        logo_url: data.logo_url || '',
        cabinet_logo_url: data.cabinet_logo_url || '',
        hero_image_url: data.hero_image_url || '',
        thankyou_image_url: data.thankyou_image_url || '',
        layout_settings: mergeLayoutSettings(data.layout_settings),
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
      const { data: v2Data, error: v2Err } = await supabase
        .from('app_settings')
        .select(
          'org_name, period, logo_url, cabinet_logo_url, hero_image_url, thankyou_image_url, layout_settings, department_indicators, personal_indicators, score_labels'
        )
        .eq('id', 'default')
        .maybeSingle();

      if (!v2Err && v2Data) {
        return {
          ...cached,
          org_name: v2Data.org_name || cached.org_name,
          period: v2Data.period || cached.period,
          logo_url: v2Data.logo_url || '',
          cabinet_logo_url: v2Data.cabinet_logo_url || '',
          hero_image_url: v2Data.hero_image_url || '',
          thankyou_image_url: v2Data.thankyou_image_url || '',
          layout_settings: mergeLayoutSettings(v2Data.layout_settings),
          department_indicators: mergeIndicators(
            DEPARTMENT_INDICATORS,
            v2Data.department_indicators
          ),
          personal_indicators: mergeIndicators(
            PERSONAL_INDICATORS,
            v2Data.personal_indicators
          ),
          score_labels: mergeScoreLabels(v2Data.score_labels),
        };
      }

      const { data: legacyData, error: legacyErr } = await supabase
        .from('app_settings')
        .select(
          'org_name, period, logo_url, hero_image_url, thankyou_image_url, department_indicators, personal_indicators, score_labels'
        )
        .eq('id', 'default')
        .maybeSingle();

      if (!legacyErr && legacyData) {
        return {
          ...cached,
          org_name: legacyData.org_name || cached.org_name,
          period: legacyData.period || cached.period,
          logo_url: legacyData.logo_url || '',
          hero_image_url: legacyData.hero_image_url || '',
          thankyou_image_url: legacyData.thankyou_image_url || '',
          department_indicators: mergeIndicators(
            DEPARTMENT_INDICATORS,
            legacyData.department_indicators
          ),
          personal_indicators: mergeIndicators(
            PERSONAL_INDICATORS,
            legacyData.personal_indicators
          ),
          score_labels: mergeScoreLabels(legacyData.score_labels),
        };
      }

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

export async function saveAppSettings(next: AppSettings): Promise<{
  savedToSupabase: boolean;
  missingColumns?: boolean;
  errorMessage?: string;
}> {
  const clean: AppSettings = {
    org_name: next.org_name.trim() || DEFAULT_APP_SETTINGS.org_name,
    cabinet_name: (next.cabinet_name || '').trim(),
    period: next.period.trim() || DEFAULT_APP_SETTINGS.period,
    logo_url: next.logo_url.trim(),
    cabinet_logo_url: next.cabinet_logo_url.trim(),
    hero_image_url: next.hero_image_url.trim(),
    thankyou_image_url: next.thankyou_image_url.trim(),
    layout_settings: mergeLayoutSettings(next.layout_settings),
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
    cabinet_name: clean.cabinet_name,
    period: clean.period,
    logo_url: clean.logo_url,
    cabinet_logo_url: clean.cabinet_logo_url,
    hero_image_url: clean.hero_image_url,
    thankyou_image_url: clean.thankyou_image_url,
    layout_settings: clean.layout_settings,
    department_indicators: clean.department_indicators,
    personal_indicators: clean.personal_indicators,
    score_labels: clean.score_labels,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    const lowerMsg = error.message.toLowerCase();
    const isMissingColumn =
      error.code === '42703' ||
      error.code === 'PGRST204' ||
      lowerMsg.includes('column') ||
      lowerMsg.includes('cabinet_name') ||
      lowerMsg.includes('cabinet_logo_url') ||
      lowerMsg.includes('layout_settings');

    if (isMissingColumn) {
      // Try persisting v2 columns (without cabinet_name) first, then legacy columns
      const { error: v2Err } = await supabase.from('app_settings').upsert({
        id: 'default',
        org_name: clean.org_name,
        period: clean.period,
        logo_url: clean.logo_url,
        cabinet_logo_url: clean.cabinet_logo_url,
        hero_image_url: clean.hero_image_url,
        thankyou_image_url: clean.thankyou_image_url,
        layout_settings: clean.layout_settings,
        department_indicators: clean.department_indicators,
        personal_indicators: clean.personal_indicators,
        score_labels: clean.score_labels,
        updated_at: new Date().toISOString(),
      });

      if (v2Err) {
        const { error: fallbackErr } = await supabase.from('app_settings').upsert({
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

        if (fallbackErr) {
          await supabase.from('app_settings').upsert({
            id: 'default',
            org_name: clean.org_name,
            period: clean.period,
            logo_url: clean.logo_url,
            updated_at: new Date().toISOString(),
          });
        }
      }

      return {
        savedToSupabase: false,
        missingColumns: true,
        errorMessage: error.message,
      };
    }

    return {
      savedToSupabase: false,
      errorMessage: error.message,
    };
  }

  return { savedToSupabase: true };
}
