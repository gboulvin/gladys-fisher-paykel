// -----------------------------------------------------------------------------
// Appliances: discovery payloads, state publication and scene triggers.
// One Gladys device per appliance of the account, built from the cloud list.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'appliance';
export const CYCLE_FINISHED_TRIGGER = 'cycle_finished';
export const APPLIANCE_OFFLINE_TRIGGER = 'appliance_offline';
export const SCENE_TRIGGER_KEYS = [CYCLE_FINISHED_TRIGGER, APPLIANCE_OFFLINE_TRIGGER];

const FEATURE = { RUNNING: 'running', DOOR: 'door', REMAINING: 'remaining', CYCLE: 'cycle' };

/** Discovery payload of one appliance. */
export function buildDevice(gladys, appliance) {
  const ids = gladys.externalIds(DEVICE_TYPE, appliance.id);
  return {
    name: appliance.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Running',
        external_id: ids.feature(FEATURE.RUNNING),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Door',
        external_id: ids.feature(FEATURE.DOOR),
        category: DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
        min: 0,
        max: 1,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Remaining time',
        external_id: ids.feature(FEATURE.REMAINING),
        category: DEVICE_FEATURE_CATEGORIES.DURATION,
        type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
        unit: DEVICE_FEATURE_UNITS.MINUTES,
        min: 0,
        max: 1440,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Cycle',
        external_id: ids.feature(FEATURE.CYCLE),
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        min: 0,
        max: 0,
        read_only: true,
        has_feedback: false,
        keep_history: false,
      },
    ],
  };
}

/**
 * Publish the states of the appliances and fire the scene triggers on
 * TRANSITIONS only (one event per change, never per poll).
 * @param previous Map id -> last known appliance, updated in place
 */
export async function publishAppliances(gladys, appliances, previous) {
  for (const a of appliances) {
    const ids = gladys.externalIds(DEVICE_TYPE, a.id);
    await gladys.publishChangedStates([
      { device_feature_external_id: ids.feature(FEATURE.RUNNING), state: a.running ? 1 : 0 },
      { device_feature_external_id: ids.feature(FEATURE.DOOR), state: a.doorOpen ? 1 : 0 },
      { device_feature_external_id: ids.feature(FEATURE.REMAINING), state: a.remainingMinutes },
      { device_feature_external_id: ids.feature(FEATURE.CYCLE), text: a.cycle },
    ]);
    const before = previous.get(a.id);
    // Never fire on the very first sight of an appliance: nothing "happened".
    if (before) {
      const base = { device: ids.device, name: a.name };
      if (before.running && !a.running && a.online) {
        await gladys.publishSceneEvent(CYCLE_FINISHED_TRIGGER, { ...base, cycle: before.cycle });
      }
      if (before.online && !a.online) {
        await gladys.publishSceneEvent(APPLIANCE_OFFLINE_TRIGGER, base);
      }
    }
    previous.set(a.id, a);
  }
}
