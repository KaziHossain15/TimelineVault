type ConfigKey = 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY' | 'VITE_VAULT_PHRASE_HASH';

declare global {
  interface Window {
    __VAULT_CONFIG__?: Partial<Record<ConfigKey, string>>;
  }
}

export interface VaultConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  phraseHash: string;
}

export class ConfigError extends Error {
  readonly missing: ConfigKey[];

  constructor(missing: ConfigKey[]) {
    super(`Missing settings: ${missing.join(', ')}. Run scripts/setup.sh to create .env.local.`);
    this.name = 'ConfigError';
    this.missing = missing;
  }
}

function read(key: ConfigKey): string {
  const runtime = typeof window !== 'undefined' ? window.__VAULT_CONFIG__?.[key] : undefined;
  const value = runtime || (import.meta.env[key] as string | undefined) || '';
  return value.trim();
}

let cached: VaultConfig | null = null;

export function getConfig(): VaultConfig {
  if (cached) return cached;
  const values: Record<ConfigKey, string> = {
    VITE_SUPABASE_URL: read('VITE_SUPABASE_URL'),
    VITE_SUPABASE_ANON_KEY: read('VITE_SUPABASE_ANON_KEY'),
    VITE_VAULT_PHRASE_HASH: read('VITE_VAULT_PHRASE_HASH'),
  };
  const missing = (Object.keys(values) as ConfigKey[]).filter((key) => !values[key]);
  if (missing.length > 0) throw new ConfigError(missing);
  cached = {
    supabaseUrl: values.VITE_SUPABASE_URL,
    supabaseAnonKey: values.VITE_SUPABASE_ANON_KEY,
    phraseHash: values.VITE_VAULT_PHRASE_HASH.toLowerCase(),
  };
  return cached;
}
