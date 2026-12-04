// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js. The scene TRIGGERS are fired by src/appliances.js.

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the cloud right now, whatever the refresh interval.
  async refresh_appliances(gladys, { session, config }) {
    logger.info('Scene action refresh_appliances');
    const appliances = await session.sync(gladys, config, { force: true });
    return { appliances: appliances.length };
  },
};
