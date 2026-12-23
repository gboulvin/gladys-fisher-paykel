import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig, isConfigured } from '../src/config.js';
import { FisherPaykelClient, CloudError } from '../src/client.js';
import { createSession } from '../src/sync.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS, APPLIANCES_WIDGET } from '../src/widgets.js';
import { registerHandlers } from '../src/app.js';
import { CYCLE_FINISHED_TRIGGER, APPLIANCE_OFFLINE_TRIGGER } from '../src/appliances.js';

const config = normalizeConfig({
  api_url: 'https://cloud.test/',
  email: 'a@b.c',
  password: 'pw',
  poll_frequency: 60,
});

const washer = (over = {}) => ({
  id: 'W1',
  name: 'Washer',
  model: 'WH1060',
  online: true,
  running: true,
  cycle: 'Cottons',
  remaining_minutes: 42,
  door_open: false,
  ...over,
});

// A fake cloud: records the calls, serves the current `appliances`.
function fakeCloud() {
  const cloud = { appliances: [washer()], calls: [], loginStatus: 200, listStatuses: [] };
  cloud.fetch = async (url, init = {}) => {
    cloud.calls.push({
      url,
      method: init.method ?? 'GET',
      headers: init.headers,
      signal: init.signal,
    });
    if (url.endsWith('/auth/login')) {
      return {
        ok: cloud.loginStatus === 200,
        status: cloud.loginStatus,
        json: async () => ({ token: 't1' }),
      };
    }
    const status = cloud.listStatuses.shift() ?? 200;
    return { ok: status === 200, status, json: async () => ({ appliances: cloud.appliances }) };
  };
  return cloud;
}

test('config is normalized and completeness is detected', () => {
  assert.equal(config.api_url, 'https://cloud.test');
  assert.equal(isConfigured(config), true);
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(normalizeConfig({ poll_frequency: '120' }).poll_frequency, 120);
});

test('the client logs in once, reuses the token and logs in again after a 401', async () => {
  const cloud = fakeCloud();
  const client = new FisherPaykelClient(config, cloud.fetch);
  const [a] = await client.listAppliances();
  assert.equal(a.remainingMinutes, 42);
  await client.listAppliances();
  assert.equal(cloud.calls.filter((c) => c.url.endsWith('/auth/login')).length, 1);
  cloud.listStatuses.push(401);
  await client.listAppliances();
  assert.equal(cloud.calls.filter((c) => c.url.endsWith('/auth/login')).length, 2);
});

test('a refused login throws a CloudError without leaking the password', async () => {
  const cloud = fakeCloud();
  cloud.loginStatus = 403;
  await assert.rejects(new FisherPaykelClient(config, cloud.fetch).listAppliances(), (err) => {
    assert.ok(err instanceof CloudError);
    assert.ok(!err.message.includes('pw'));
    return true;
  });
});

test('discovery publishes one valid device per appliance', async () => {
  const gladys = createFakeGladys();
  const cloud = fakeCloud();
  const session = createSession(cloud.fetch);
  session.reset(config);
  await session.discover(gladys);
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(device.name, 'Washer');
  assert.equal(device.features.length, 4);
});

test('discovery fails clearly when the configuration is empty', async () => {
  const session = createSession(fakeCloud().fetch);
  session.reset(normalizeConfig());
  await assert.rejects(session.discover(createFakeGladys()), /Fill in/);
});

test('sync publishes states and respects the refresh interval', async () => {
  const gladys = createFakeGladys();
  const session = createSession(fakeCloud().fetch);
  session.reset(config);
  await session.sync(gladys, config);
  const ids = gladys.externalIds('appliance', 'W1');
  assert.equal(gladys.fake.lastState(ids.feature('remaining')), 42);
  assert.equal(gladys.fake.lastState(ids.feature('running')), 1);
  assert.equal(await session.sync(gladys, config), null, 'second read skipped: not due');
  assert.notEqual(await session.sync(gladys, config, { force: true }), null);
});

test('cycle_finished fires on the running -> idle transition only', async () => {
  const gladys = createFakeGladys();
  const cloud = fakeCloud();
  const session = createSession(cloud.fetch);
  session.reset(config);
  await session.sync(gladys, config, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first sight fires nothing');
  cloud.appliances = [washer({ running: false, remaining_minutes: 0 })];
  await session.sync(gladys, config, { force: true });
  await session.sync(gladys, config, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, CYCLE_FINISHED_TRIGGER);
});

test('appliance_offline fires when the appliance goes offline', async () => {
  const gladys = createFakeGladys();
  const cloud = fakeCloud();
  const session = createSession(cloud.fetch);
  session.reset(config);
  await session.sync(gladys, config, { force: true });
  cloud.appliances = [washer({ online: false })];
  await session.sync(gladys, config, { force: true });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [APPLIANCE_OFFLINE_TRIGGER],
  );
});

test('the refresh_appliances scene action returns the appliance count', async () => {
  const gladys = createFakeGladys();
  const session = createSession(fakeCloud().fetch);
  session.reset(config);
  assert.deepEqual(await SCENE_ACTIONS.refresh_appliances(gladys, { session, config }), {
    appliances: 1,
  });
});

test('the widget content is valid, empty or filled, and its button refreshes', async () => {
  const gladys = createFakeGladys();
  const cloud = fakeCloud();
  const session = createSession(cloud.fetch);
  session.reset(config);
  const widget = WIDGETS[APPLIANCES_WIDGET];
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { session, config })), []);
  await widget.action(gladys, { actionKey: 'refresh', session, config });
  const content = await widget.get(gladys, { session, config });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'status');
  cloud.appliances = [washer({ online: false })];
  await widget.action(gladys, { actionKey: 'refresh', session, config });
  assert.equal(
    (await widget.get(gladys, { session, config })).components[0].items[0].color,
    'danger',
  );
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', session, config }), /Unknown/);
});

test('every cloud request carries a deadline', async () => {
  const cloud = fakeCloud();
  const client = new FisherPaykelClient(config, cloud.fetch);
  await client.listAppliances();
  assert.equal(cloud.calls.length, 2); // login, list
  for (const call of cloud.calls) {
    assert.ok(call.signal instanceof AbortSignal);
  }
});

test('a Gladys error right after the connection does not escape the listener', async () => {
  const cloud = fakeCloud();
  const gladys = createFakeGladys({ config });
  registerHandlers(gladys, { fetchImpl: cloud.fetch });
  const read = gladys.getConfig.bind(gladys);
  let reads = 0;
  gladys.getConfig = async () => {
    reads += 1;
    if (reads > 1) throw new Error('GET /config failed (503)');
    return read();
  };
  await gladys.connect();
  assert.equal(reads, 2);
  // The configuration the SDK read on connection was used: the appliances were published.
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('a refused connection status does not escape the connected listener', async () => {
  const gladys = createFakeGladys();
  registerHandlers(gladys, { fetchImpl: fakeCloud().fetch });
  let calls = 0;
  gladys.setConnectionStatus = async () => {
    calls += 1;
    throw new Error('POST /status failed (503)');
  };
  await gladys.connect();
  assert.equal(calls, 1); // not configured: reported, refused, logged
});
