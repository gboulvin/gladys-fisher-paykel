// -----------------------------------------------------------------------------
// Entry point of the Fisher & Paykel integration: SDK wiring only. Handlers
// are registered BEFORE connect(); the logic lives in src/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig, isConfigured } from './src/config.js';
import { createSession, NOT_CONFIGURED_MESSAGE, CLOUD_ERROR_MESSAGE } from './src/sync.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const session = createSession();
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

gladys.on('connected', async () => {
  config = normalizeConfig(await gladys.getConfig());
  await initialize();
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Fisher & Paykel integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
