# Fisher & Paykel

Monitor your Fisher & Paykel appliances from Gladys, through the Fisher & Paykel cloud.

## Configuration

Open the **Configuration** tab and fill in the cloud API address, the email and the password of your Fisher & Paykel account, then save. The refresh interval (60 s minimum) sets how often the cloud is read. The connection status is shown on the screen. Access is **cloud only** and works in every country.

## Usage

Each appliance of the account becomes a Gladys device with its state (running or not), door, remaining time (minutes) and current cycle. Appliances are read-only.

## Scenes and dashboards

**Triggers**: _Cycle finished_ (variables `name`, `cycle`) and _Appliance offline_ (variable `name`), each filterable by appliance. **Action**: _Refresh the appliances_ reads the cloud now and returns the number of appliances. **Widget**: _Appliances_ lists each appliance as running (with time left), idle or offline, with a refresh button.

## Known limitation

Fisher & Paykel does not publish its cloud API. The integration expects the endpoints described in `src/client.js`; they must be checked against the real service.
