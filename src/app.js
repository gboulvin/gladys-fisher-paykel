// -----------------------------------------------------------------------------
// SDK wiring of the Fisher & Paykel integration: every handler, registered on
// the given client BEFORE connect(). Kept out of index.js so the tests can run
// it against the SDK's fake Gladys.
// -----------------------------------------------------------------------------

import { logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig, isConfigured } from './config.js';
import { createSession, NOT_CONFIGURED_MESSAGE, CLOUD_ERROR_MESSAGE } from './sync.js';
import { SCENE_ACTIONS } from './scenes.js';
import { WIDGETS, refreshWidgets } from './widgets.js';

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ fetchImpl?: typeof fetch }} [options] injectable, for the tests
 */
export function registerHandlers(gladys, { fetchImpl = fetch } = {}) {
  const session = createSession(fetchImpl);
  let config = normalizeConfig();

  // Run a cloud read and report the connection status accordingly.
  async function syncAndReport({ force = false } = {}) {
    try {
      await session.sync(gladys, config, { force });
      await gladys.setConnectionStatus(true);
      refreshWidgets(gladys);
    } catch (err) {
      logger.error('Cloud synchronization failed', err.message);
      await gladys.setConnectionStatus(false, CLOUD_ERROR_MESSAGE).catch(() => {});
      throw err;
    }
  }

  gladys.onScanRequest(async () => {
    logger.info('onScanRequest -> publishing the appliances of the account');
    await session.discover(gladys);
  });

  // Appliances are read-only: a command has nothing to act on.
  gladys.onSetValue(async (device) => {
    throw new Error(`${device.external_id} is read-only`);
  });

  // Gladys polls once a minute; the user's interval is applied by `sync`.
  gladys.onPoll(async () => {
    await syncAndReport();
  });

  for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
    gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, session, config }));
  }

  for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
    gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, session, config }));
    if (typeof widget.action === 'function') {
      gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
        widget.action(gladys, { actionKey, params, settings, session, config }),
      );
    }
  }

  gladys.onConfigUpdated(async (newConfig) => {
    logger.info('onConfigUpdated -> new configuration received');
    config = normalizeConfig(newConfig);
    await initialize();
  });

  async function initialize() {
    session.reset(config);
    if (!isConfigured(config)) {
      await gladys.setConnectionStatus(false, NOT_CONFIGURED_MESSAGE);
      return;
    }
    try {
      await session.discover(gladys);
      await syncAndReport({ force: true });
    } catch (err) {
      // The status was reported by syncAndReport, or the discovery failed.
      logger.error('Initialization failed', err.message);
      await gladys.setConnectionStatus(false, CLOUD_ERROR_MESSAGE).catch(() => {});
    }
  }

  // Nobody awaits this listener: an error escaping it would stop the container.
  // When Gladys refuses the read, the SDK still holds the configuration it read
  // just before emitting 'connected'.
  const onConnected = async () => {
    config = normalizeConfig(await gladys.getConfig().catch(() => gladys.config));
    await initialize();
  };
  gladys.on('connected', () =>
    onConnected().catch((err) => logger.error(`Start failed: ${err.message}`)),
  );
}
