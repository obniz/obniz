const expect = require('chai').expect;
const sinon = require('sinon');
const testUtil = require('../../../../testUtil.js');

describe('BLE compatibility through obnizOS 7', function () {
  afterEach(async function () {
    await testUtil.releaseObnizWait(this);
  });

  for (const firmware of [
    '3.2.0',
    '4.1.0',
    '5.0.0',
    '6.0.0',
    '7.0.0',
    '7.1.0',
  ]) {
    it(`uses HCI reset, scan filters and resetWait on ${firmware}`, async function () {
      await testUtil.setupObnizWait(this, null, {
        __firmware_ver: firmware,
        __hw: 'esp32w',
      });
      const ble = this.obniz.ble;
      const hci = ble.hciProtocol;
      const init = sinon.stub(hci, 'initWait').resolves();
      const reset = sinon.stub(hci, 'resetWait').resolves();
      await ble.initWait();
      await ble.initWait();
      sinon.assert.calledOnce(init);
      const start = sinon
        .stub(ble.centralBindings, 'startScanningWait')
        .resolves();
      const stop = sinon
        .stub(ble.centralBindings, 'stopScanningWait')
        .resolves();
      await ble.scan.startWait(
        { deviceAddress: '01:23:45:67:89:ab' },
        { filterOnDevice: true, activeScan: false, duration: null }
      );
      expect(this.obniz).send([
        {
          ble: {
            hci: {
              advertisement_filter: [
                {
                  range: { index: 2, length: 6 },
                  value: [0xab, 0x89, 0x67, 0x45, 0x23, 0x01],
                },
              ],
            },
          },
        },
      ]);
      sinon.assert.calledWith(start, [], false, false);
      await ble.scan.endWait();
      sinon.assert.calledOnce(stop);
      await ble.resetWait();
      sinon.assert.calledOnce(reset);
      expect(ble.hciProtocol).to.equal(hci);
      expect(ble.isInitialized).to.equal(true);
      expect(this.obniz).to.be.finished;
    });
  }

  it('resolves startOneWait before the controller acknowledges scan stop', async function () {
    await testUtil.setupObnizWait(this, null, { __firmware_ver: '7.1.0' });
    const ble = this.obniz.ble;
    ble._initialized = true;
    sinon.stub(ble.centralBindings, 'startScanningWait').resolves();
    let stopped;
    const stop = new Promise((resolve) => {
      stopped = resolve;
    });
    sinon.stub(ble.centralBindings, 'stopScanningWait').returns(stop);
    const found = ble.scan.startOneWait(
      {},
      { activeScan: false, duration: null }
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    const peer = { address: '0123456789ab' };
    ble.scan.notifyFromServer('onfind', peer);
    const result = await Promise.race([
      found,
      new Promise((resolve) => setTimeout(resolve, 0)),
    ]);
    stopped();
    await found;
    expect(result).to.equal(peer);
  });

  it('keeps local services, descriptors and notifications on the HCI host', async function () {
    await testUtil.setupObnizWait(this, null, { __firmware_ver: '7.1.0' });
    const ble = this.obniz.ble;
    ble._initialized = true;
    const service = new ble.service({
      uuid: 'fff0',
      characteristics: [
        {
          uuid: 'fff1',
          properties: ['read', 'write', 'notify'],
          permissions: ['read'], // ignored by the legacy host
          data: [1],
          descriptors: [{ uuid: '2901', data: [2] }],
        },
      ],
    });
    ble.peripheral.addService(service);
    const attr = service.getCharacteristic('fff1');
    const desc = attr.getDescriptor('2901');
    const notify = sinon.stub();
    attr.emit('subscribe', 20, notify);
    await attr.writeWait([3]);
    attr.notify();
    expect(Array.from(notify.firstCall.args[0])).to.deep.equal([3]);
    expect(await attr.readWait()).to.deep.equal([3]);
    await desc.writeWait([4]);
    expect(await desc.readWait()).to.deep.equal([4]);
    expect(this.obniz).to.be.finished;
  });

  it('preserves HCI properties for definitions with unused security options', async function () {
    await testUtil.setupObnizWait(this, null, { __firmware_ver: '7.1.0' });
    const ble = this.obniz.ble;
    ble._initialized = true;
    const services = sinon.spy(ble.peripheralBindings, 'setServices');
    ble.peripheral.addService({
      uuid: 'fff0',
      characteristics: [
        {
          uuid: 'fff1',
          properties: ['read'],
          secure: ['read'],
          permissions: 'read',
        },
      ],
    });
    const value = services.firstCall.args[0][0].characteristics[0];
    expect(value.properties).to.deep.equal(['read']);
    expect(value.secure).to.deep.equal([]);
    expect(this.obniz).to.be.finished;
  });

  it('restores BLE 5 advertising when the same board reconnects with OS 7', async function () {
    await testUtil.setupObnizWait(this, null, {
      __firmware_ver: '7.1.0',
      __hw: 'blewifi_gw2',
    });
    const ble = this.obniz.ble;
    expect(ble.extendedAdvertisement).to.exist;
    this.obniz.firmware_ver = '8.0.0-beta.7';
    ble._reset();
    this.obniz.firmware_ver = '7.1.0';
    ble._reset();
    expect(ble.hci._extended).to.equal(true);
    expect(ble.extendedAdvertisement).to.exist;
    expect(ble.hci.onread).to.equal(ble.hci.hciProtocolOnSocketData);
  });
});
