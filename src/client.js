// -----------------------------------------------------------------------------
// Fisher & Paykel cloud client.
//
// IMPORTANT: Fisher & Paykel publishes no documentation of its cloud API (the
// connected appliances run on the SmartHQ platform). The contract below is the
// one this integration expects from the endpoint set in `api_url`; it is the
// ONLY place to adapt once the real API is confirmed:
//   POST {api_url}/auth/login   { email, password }  -> { token }
//   GET  {api_url}/appliances   (Bearer token)       -> { appliances: [...] }
// An appliance: { id, name, model, online, running, cycle, remaining_minutes,
// door_open }.
// The token lives in memory only; the password is never logged.
// -----------------------------------------------------------------------------

// `fetch` alone waits up to 5 minutes for a silent server: every request gives
// up after this delay.
export const REQUEST_TIMEOUT_MS = 15_000;

export class CloudError extends Error {}

export class FisherPaykelClient {
  /**
   * @param {{ api_url: string, email: string, password: string }} config
   * @param {typeof fetch} [fetchImpl] injectable, so tests never touch the network
   */
  constructor(config, fetchImpl = fetch) {
    this.config = config;
    this.fetch = fetchImpl;
    this.token = null;
  }

  async login() {
    const response = await this.fetch(`${this.config.api_url}/auth/login`, {
      method: 'POST',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: this.config.email, password: this.config.password }),
    });
    if (!response.ok) {
      throw new CloudError(`Login refused (HTTP ${response.status})`);
    }
    const body = await response.json();
    if (!body.token) {
      throw new CloudError('Login answered without a token');
    }
    this.token = body.token;
  }

  async #get(path, retry = true) {
    if (!this.token) {
      await this.login();
    }
    const response = await this.fetch(`${this.config.api_url}${path}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Authorization: `Bearer ${this.token}` },
    });
    if (response.status === 401 && retry) {
      // Expired token: log in again once.
      this.token = null;
      return this.#get(path, false);
    }
    if (!response.ok) {
      throw new CloudError(`Request ${path} failed (HTTP ${response.status})`);
    }
    return response.json();
  }

  /** The appliances of the account, normalized. */
  async listAppliances() {
    const body = await this.#get('/appliances');
    return (body.appliances ?? []).map((a) => ({
      id: String(a.id),
      name: String(a.name ?? a.model ?? a.id),
      model: a.model ? String(a.model) : '',
      online: a.online !== false,
      running: a.running === true,
      cycle: String(a.cycle ?? ''),
      remainingMinutes: Math.max(0, Math.round(Number(a.remaining_minutes) || 0)),
      doorOpen: a.door_open === true,
    }));
  }
}
