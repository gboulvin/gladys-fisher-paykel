// Dashboard widget: the state of every appliance, from the last cloud read.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'widgets' });

export const APPLIANCES_WIDGET = 'appliances_status';
const REFRESH_ACTION = 'refresh';

const T = {
  none: {
    en: 'No appliance found yet.',
    fr: "Aucun appareil trouvé pour l'instant.",
    de: 'Noch kein Gerät gefunden.',
    es: 'Aún no se ha encontrado ningún aparato.',
  },
  offline: { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' },
  running: { en: 'Running', fr: 'En cours', de: 'Läuft', es: 'En marcha' },
  idle: { en: 'Idle', fr: 'Au repos', de: 'Bereit', es: 'En reposo' },
  refresh: {
    en: 'Refresh',
    fr: 'Rafraîchir',
    de: 'Aktualisieren',
    es: 'Actualizar',
  },
};

function statusOf(appliance) {
  if (!appliance.online) {
    return { value: T.offline, color: WIDGET_COLORS.DANGER };
  }
  if (appliance.running) {
    const minutes = appliance.remainingMinutes;
    const suffix = minutes > 0 ? ` · ${minutes} min` : '';
    // Multi-language object: keep each language, add the remaining time.
    const value = Object.fromEntries(Object.entries(T.running).map(([l, s]) => [l, s + suffix]));
    return { value, color: WIDGET_COLORS.INFO };
  }
  return { value: T.idle, color: WIDGET_COLORS.SUCCESS };
}

export const WIDGETS = {
  [APPLIANCES_WIDGET]: {
    async get(gladys, { session }) {
      logger.debug(`onWidgetGet <- ${APPLIANCES_WIDGET}`);
      const appliances = session.appliances();
      const components =
        appliances.length === 0
          ? [{ type: 'text', text: T.none }]
          : [
              {
                type: 'status',
                items: appliances.slice(0, 20).map((a) => ({
                  label: a.name,
                  icon: 'activity',
                  ...statusOf(a),
                })),
              },
            ];
      components.push({
        type: 'button',
        label: T.refresh,
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: REFRESH_ACTION },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, session, config }) {
      logger.info(`onWidgetAction <- ${APPLIANCES_WIDGET}.${actionKey}`);
      if (actionKey === REFRESH_ACTION) {
        await session.sync(gladys, config, { force: true });
        return undefined;
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (fire-and-forget, rate-limited). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
