// -----------------------------------------------------------------------------
// Cloud session: one client, the last known appliances, and the throttled
// synchronization shared by the poll, the scene action and the widget.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { FisherPaykelClient } from './client.js';
import { isConfigured } from './config.js';
import { buildDevice, publishAppliances } from './appliances.js';

// Gladys' poll ticks drift by a few ms: a read due within half a minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export const NOT_CONFIGURED_MESSAGE = {
  en: 'Fill in the cloud address, email and password in the configuration.',
  fr: "Renseignez l'adresse du cloud, l'e-mail et le mot de passe dans la configuration.",
  de: 'Geben Sie Cloud-Adresse, E-Mail und Passwort in der Konfiguration ein.',
  es: 'Introduzca la dirección de la nube, el correo y la contraseña en la configuración.',
};

export const CLOUD_ERROR_MESSAGE = {
  en: 'Cannot reach the Fisher & Paykel cloud, check the configuration.',
  fr: 'Impossible de joindre le cloud Fisher & Paykel, vérifiez la configuration.',
  de: 'Die Fisher & Paykel-Cloud ist nicht erreichbar, prüfen Sie die Konfiguration.',
  es: 'No se puede acceder a la nube de Fisher & Paykel, revise la configuración.',
};

export function createSession(fetchImpl = fetch) {
  let client = null;
  let lastSync = 0;
  const known = new Map(); // appliance id -> last known appliance

  return {
    /** Last known appliances (what the widget shows). */
    appliances: () => [...known.values()],

    /** Drop the cloud login: call it when the configuration changes. */
    reset(config) {
      client = isConfigured(config) ? new FisherPaykelClient(config, fetchImpl) : null;
      lastSync = 0;
    },

    async list() {
      if (!client) {
        throw new Error(NOT_CONFIGURED_MESSAGE.en);
      }
      return client.listAppliances();
    },

    async discover(gladys) {
      const appliances = await this.list();
      await gladys.publishDiscoveredDevices(appliances.map((a) => buildDevice(gladys, a)));
      return appliances;
    },

    /**
     * Read the cloud and publish. Without `force`, skips when the user's
     * refresh interval has not elapsed. Resolves the appliances, or null when
     * skipped.
     */
    async sync(gladys, config, { force = false } = {}) {
      const now = Date.now();
      if (!force && now - lastSync < config.poll_frequency * 1000 - POLL_TOLERANCE_MS) {
        return null;
      }
      const appliances = await this.list();
      await publishAppliances(gladys, appliances, known);
      lastSync = now;
      return appliances;
    },
  };
}
