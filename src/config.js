// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.

export const DEFAULT_CONFIG = {
  api_url: '',
  email: '',
  password: '',
  // Seconds between two reads of the cloud. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see sync.js).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults and force the types (a form may
 * send strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    api_url: String(raw.api_url ?? DEFAULT_CONFIG.api_url)
      .trim()
      .replace(/\/+$/, ''),
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}

/** True when the cloud account is filled in. */
export function isConfigured(config) {
  return Boolean(config.api_url && config.email && config.password);
}
