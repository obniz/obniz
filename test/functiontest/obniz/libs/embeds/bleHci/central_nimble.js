const chai = require('chai');
const expect = chai.expect;
const sinon = require('sinon');

const testUtil = require('../../../../testUtil.js');

describe('ble-nimble-central (obnizOS >= 8.0.0)', function () {
  const ADDRESS = 'e5f678800700';
  const SERVICE = 'fff0';
  const CHAR = 'fff1';
  const CCCD = '2902';

  /**
   * Minimal fake of obnizOS 8 (NimBLE) ble wscommand.
   * It answers ping with pong, and ble commands with responses.
   */
  class FakeNimbleDevice {
    constructor(obniz) {
      this.obniz = obniz;
      this.handled = 0;
      this.received = [];
      this.reject = {}; // command key -> true to reply error frame
      this.readValue = [1, 2, 3];
      this.peripheralRejectsConnection = false;
      this.manualConnect = false;
      // obnizOS 8.0.0-beta.7: knows neither scan options nor connect options.
      this.beta7 = false;
      // An obnizOS that knows the options, but neither extended advertisements nor PHYs.
      this.noExtended = false;
      this.mtu = 256; // reported with "connected". null: not reported.
      this.pairing = { status: 0, authenticated: false, passkey: false };
      this.bond = null; // answer of get_bond
      this.bondSetStatus = 0;
    }

    async flushWait() {
      for (let loop = 0; loop < 20; loop++) {
        await new Promise((r) => setTimeout(r, 0));
        const args = this.obniz.socket.send.args;
        if (this.handled >= args.length) {
          continue;
        }
        while (this.handled < args.length) {
          const sent = JSON.parse(args[this.handled][0]);
          this.handled++;
          for (const one of sent) {
            this._handle(one);
          }
        }
      }
    }

    _reply(json) {
      testUtil.receiveJson(this.obniz, [json]);
    }

    _error(func) {
      this._reply({
        ble: {
          error: {
            module_error_code: 0,
            error_code: 1,
            function_code: func,
            message: 'rejected',
          },
        },
      });
    }

    _handle(one) {
      if (one.system && one.system.ping) {
        this._reply({ system: { pong: { key: one.system.ping.key } } });
        return;
      }
      if (!one.ble) {
        return;
      }
      this.received.push(one.ble);
      const ble = one.ble;
      const key = Object.keys(ble)[0];
      const funcs = {
        initialize: 41,
        deinitialize: 42,
        scan: 4,
        connect: 7,
        disconnect: 7,
        get_services: 8,
        get_characteristics: 9,
        write_characteristic: 10,
        read_characteristic: 11,
        register_notify_characteristic: 12,
        unregister_notify_characteristic: 13,
        get_descriptors: 14,
        write_descriptor: 15,
        read_descriptor: 16,
        pairing: 46,
        passkey: 47,
        get_bond: 48,
        set_bond: 49,
        delete_bond: 50,
      };
      if (
        this.beta7 &&
        ((key === 'scan' &&
          ble.scan &&
          Object.keys(ble.scan).some(
            (name) => !['duration', 'active'].includes(name)
          )) ||
          (key === 'connect' &&
            Object.keys(ble.connect).some(
              (name) => !['address', 'address_type'].includes(name)
            )) ||
          funcs[key] >= 46)
      ) {
        this._error(funcs[key]);
        return;
      }
      if (
        this.noExtended &&
        (key === 'scan' || key === 'connect') &&
        ble[key] &&
        Object.keys(ble[key]).some((name) =>
          ['extended', 'phy_1m', 'phy_coded'].includes(name)
        )
      ) {
        this._error(funcs[key]);
        return;
      }
      if (this.reject[key]) {
        this._error(key === 'scan' && ble.scan === null ? 5 : funcs[key]);
        return;
      }
      const v = ble[key];
      switch (key) {
        case 'connect':
          if (this.manualConnect) {
            return;
          }
          this._reply({
            ble: {
              status_update: Object.assign(
                {
                  address: v.address,
                  status: this.peripheralRejectsConnection
                    ? 'disconnected'
                    : 'connected',
                },
                this.peripheralRejectsConnection ||
                  this.beta7 ||
                  this.mtu === null
                  ? {}
                  : { mtu: v.mtu_exchange === false ? 23 : this.mtu }
              ),
            },
          });
          break;
        case 'pairing':
          if (this.pairing.passkey && v.io_capability === 'keyboard') {
            // The result follows the passkey.
            this._reply({
              ble: { passkey_request: { address: v.address, action: 'input' } },
            });
            break;
          }
          this.pairingResult(v.address);
          break;
        case 'passkey':
          this.pairingResult(
            v.address,
            v.passkey === this.pairing.passkey ? 0 : 5
          );
          break;
        case 'set_bond':
          this._reply({
            ble: {
              set_bond_result: {
                address: v.address,
                result: this.bondSetStatus === 0 ? 'success' : 'failed',
                status: this.bondSetStatus,
              },
            },
          });
          break;
        case 'delete_bond':
          this._reply({
            ble: {
              delete_bond_result: {
                address: v.address,
                result: 'success',
                status: 0,
              },
            },
          });
          break;
        case 'get_bond':
          this._reply({
            ble: {
              get_bond_result: Object.assign(
                {
                  address: v.address,
                  result: this.bond ? 'success' : 'failed',
                  status: this.bond ? 0 : 1,
                },
                this.bond || {}
              ),
            },
          });
          break;
        case 'disconnect':
          this._reply({
            ble: {
              status_update: { address: v.address, status: 'disconnected' },
            },
          });
          break;
        case 'get_services':
          this._reply({
            ble: {
              get_service_result: { address: v.address, service_uuid: '1800' },
            },
          });
          this._reply({
            ble: {
              get_service_result: { address: v.address, service_uuid: SERVICE },
            },
          });
          this._reply({
            ble: { get_service_result_finish: { address: v.address } },
          });
          break;
        case 'get_characteristics':
          if (v.service_uuid === SERVICE) {
            this._reply({
              ble: {
                get_characteristic_result: {
                  address: v.address,
                  service_uuid: v.service_uuid,
                  characteristic_uuid: CHAR,
                  properties: [
                    'read',
                    'write',
                    'write_without_response',
                    'notify',
                  ],
                },
              },
            });
          }
          this._reply({
            ble: {
              get_characteristic_result_finish: {
                address: v.address,
                service_uuid: v.service_uuid,
              },
            },
          });
          break;
        case 'get_descriptors':
          if (v.characteristic_uuid === CHAR) {
            this._reply({
              ble: {
                get_descriptor_result: {
                  address: v.address,
                  service_uuid: v.service_uuid,
                  characteristic_uuid: v.characteristic_uuid,
                  descriptor_uuid: CCCD,
                },
              },
            });
          }
          this._reply({
            ble: {
              get_descriptor_result_finish: {
                address: v.address,
                service_uuid: v.service_uuid,
                characteristic_uuid: v.characteristic_uuid,
              },
            },
          });
          break;
        case 'read_characteristic':
          this._reply({
            ble: {
              read_characteristic_result: {
                address: v.address,
                service_uuid: v.service_uuid,
                characteristic_uuid: v.characteristic_uuid,
                result: 'success',
                data: this.readValue,
              },
            },
          });
          break;
        case 'write_characteristic':
        case 'register_notify_characteristic':
        case 'unregister_notify_characteristic':
          this._reply({
            ble: {
              [key + '_result']: {
                address: v.address,
                service_uuid: v.service_uuid,
                characteristic_uuid: v.characteristic_uuid,
                result: 'success',
              },
            },
          });
          break;
        case 'read_descriptor':
          this._reply({
            ble: {
              read_descriptor_result: {
                address: v.address,
                service_uuid: v.service_uuid,
                characteristic_uuid: v.characteristic_uuid,
                descriptor_uuid: v.descriptor_uuid,
                result: 'success',
                data: [1, 0],
              },
            },
          });
          break;
        case 'write_descriptor':
          this._reply({
            ble: {
              write_descriptor_result: {
                address: v.address,
                service_uuid: v.service_uuid,
                characteristic_uuid: v.characteristic_uuid,
                descriptor_uuid: v.descriptor_uuid,
                result: 'success',
              },
            },
          });
          break;
      }
    }

    pairingResult(address, status = this.pairing.status) {
      this._reply({
        ble: {
          pairing_result: {
            address,
            result: status === 0 ? 'success' : 'failed',
            status,
            encrypted: status === 0,
            authenticated: status === 0 && this.pairing.authenticated,
            bonded: status === 0 && !!this.bond,
            key_size: status === 0 ? 16 : 0,
          },
        },
      });
    }

    // An extended advertisement, or the scan response to one.
    advertiseExtended(address, data, extended = {}) {
      const response = !!extended.scan_response;
      this._reply({
        ble: {
          scan_result: {
            address,
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'extended_advertising',
            rssi: -75,
            adv_data: response ? [] : data,
            flag: 0,
            scan_resp: response ? data : [],
            extended: Object.assign(
              {
                connectable: true,
                scannable: false,
                directed: false,
                scan_response: false,
                primary_phy: 'coded',
                secondary_phy: 'coded',
                sid: 1,
                tx_power: null,
              },
              extended
            ),
          },
        },
      });
    }

    advertise(address, addressType, adv, scanResp) {
      this._reply({
        ble: {
          scan_result: {
            address,
            device_type: 'ble',
            address_type: addressType,
            ble_event_type: 'connectable_advertisemnt',
            rssi: -60,
            adv_data: adv,
            flag: 0,
            scan_resp: [],
          },
        },
      });
      if (scanResp) {
        this._reply({
          ble: {
            scan_result: {
              address,
              device_type: 'ble',
              address_type: addressType,
              ble_event_type: 'scan_response',
              rssi: -60,
              adv_data: [],
              flag: 0,
              scan_resp: scanResp,
            },
          },
        });
      }
    }
  }

  // complete local name "obniz"
  const ADV_NAME = [0x06, 0x09, 0x6f, 0x62, 0x6e, 0x69, 0x7a];
  // flags
  const ADV_FLAGS = [0x02, 0x01, 0x06];

  async function runWait(device, promise) {
    let done = false;
    let error = null;
    let result;
    promise.then(
      (r) => {
        done = true;
        result = r;
      },
      (e) => {
        done = true;
        error = e;
      }
    );
    for (let i = 0; i < 20 && !done; i++) {
      await device.flushWait();
    }
    expect(done, 'promise not finished').to.be.true;
    if (error) {
      throw error;
    }
    return result;
  }

  async function connectedPeripheralWait(ctx) {
    const device = ctx.device;
    const scanPromise = ctx.obniz.ble.scan.startOneWait(
      { localName: 'obniz' },
      { duration: 10 }
    );
    await device.flushWait();
    device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    const peripheral = await runWait(device, scanPromise);
    await runWait(device, peripheral.connectWait());
    return peripheral;
  }

  beforeEach(async function () {
    await testUtil.setupObnizWait(this, null, { __firmware_ver: '8.0.0' });
    this.device = new FakeNimbleDevice(this.obniz);
    this.device.handled = this.obniz.socket.send.callCount;
    await runWait(this.device, this.obniz.ble.initWait());
  });

  afterEach(async function () {
    await testUtil.releaseObnizWait(this);
  });

  it('uses ble commands instead of HCI', function () {
    expect(this.obniz.ble.isNimble).to.be.true;
    expect(this.obniz.ble.hciProtocol).to.be.undefined;
    expect(this.device.received).to.deep.equal([{ initialize: true }]);
    expect(this.obniz.ble.hci._extended).to.be.false;
  });

  it('resets BLE through native OS commands', async function () {
    await runWait(this.device, this.obniz.ble.resetWait());
    expect(this.device.received.slice(-2)).to.deep.equal([
      { deinitialize: true },
      { initialize: true },
    ]);
  });

  it('creates and releases the host HCI protocol when switching OS generations', function () {
    const ble = this.obniz.ble;
    assertMode.call(this, '7.1.0', true);
    const hci = ble.hciProtocol;
    const legacyCallback = ble.hci.hciProtocolOnSocketData;
    expect(ble.hci.onread).to.equal(legacyCallback);
    assertMode.call(this, '8.0.0', false);
    expect(this.obniz.listeners('_close')).not.to.include(hci._onClose);
    expect(ble.hci.onread).not.to.equal(legacyCallback);
    assertMode.call(this, '7.1.0', true);

    function assertMode(firmware, legacy) {
      this.obniz.firmware_ver = firmware;
      ble._reset();
      expect(Boolean(ble.hciProtocol)).to.equal(legacy);
    }
  });

  it('also selects nimble for prerelease version', async function () {
    await testUtil.releaseObnizWait(this);
    await testUtil.setupObnizWait(this, null, {
      __firmware_ver: '8.0.0-beta.3',
    });
    expect(this.obniz.ble.isNimble).to.be.true;
  });

  it('OS 7 uses HCI', async function () {
    await testUtil.releaseObnizWait(this);
    await testUtil.setupObnizWait(this, null, { __firmware_ver: '7.1.0' });
    expect(this.obniz.ble.isNimble).to.be.false;
  });

  it('initWait throws when device rejects', async function () {
    await testUtil.releaseObnizWait(this);
    await testUtil.setupObnizWait(this, null, { __firmware_ver: '8.0.0' });
    const device = new FakeNimbleDevice(this.obniz);
    device.handled = this.obniz.socket.send.callCount;
    device.reject.initialize = true;
    let error = null;
    try {
      await runWait(device, this.obniz.ble.initWait());
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    expect(error.message).to.include('rejected by obnizOS');
    expect(this.obniz.ble.isInitialized).to.be.false;
    sinon.assert.notCalled(this.obniz.error);
  });

  it('releases startOneWait listeners when a scan ends without a match', async function () {
    const scan = this.obniz.ble.scan;
    const search = scan.startOneWait(null, { duration: null });
    await this.device.flushWait();
    await runWait(this.device, scan.endWait());
    expect(await search).to.equal(null);
    expect(scan.emitter.listenerCount('onfind')).to.equal(0);
    expect(scan.emitter.listenerCount('onfinish')).to.equal(0);
  });

  it('rejects startOneWait when BLE is reset during a scan', async function () {
    const scan = this.obniz.ble.scan;
    const search = scan
      .startOneWait(null, { duration: null })
      .catch((error) => error);
    await this.device.flushWait();
    scan._reset();
    expect(await search).to.be.instanceOf(Error);
    expect(scan.emitter.listenerCount('onfind')).to.equal(0);
  });

  it('runs long passive scans until the public scan timer stops them', async function () {
    await runWait(
      this.device,
      this.obniz.ble.scan.startWait(null, {
        duration: 700,
        activeScan: false,
      })
    );
    expect(this.device.received[1]).to.deep.equal({
      scan: {
        duration: 0,
        active: false,
        duplicate: false,
        compact: true,
        extended: true,
      },
    });
    await runWait(this.device, this.obniz.ble.scan.endWait());
  });

  it('scan', async function () {
    const onfind = sinon.stub();
    this.obniz.ble.scan.onfind = onfind;
    await runWait(
      this.device,
      this.obniz.ble.scan.startWait(null, { duration: 10 })
    );
    expect(this.device.received[1]).to.deep.equal({
      scan: {
        duration: 11,
        active: true,
        duplicate: false,
        compact: true,
        extended: true,
      },
    });

    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    sinon.assert.callCount(onfind, 1);
    const p = onfind.getCall(0).args[0];
    expect(p.address).to.equal(ADDRESS);
    expect(p.localName).to.equal('obniz');
    expect(p.rssi).to.equal(-60);
    expect(p.address_type).to.equal('random');
    expect(p.adv_data).to.deep.equal(ADV_FLAGS);
    expect(p.scan_resp).to.deep.equal(ADV_NAME);

    await runWait(this.device, this.obniz.ble.scan.endWait());
    expect(this.device.received[2]).to.deep.equal({ scan: null });
    sinon.assert.notCalled(this.obniz.error);
  });

  it('does not send hci advertisement filter', async function () {
    await runWait(
      this.device,
      this.obniz.ble.scan.startWait(
        { localName: 'obniz' },
        { duration: 10, filterOnDevice: true }
      )
    );
    const hasHci = this.device.received.slice(1).some((e) => e.hci);
    expect(hasHci).to.be.false;
    await runWait(this.device, this.obniz.ble.scan.endWait());
  });

  it('connect with address type and discover all', async function () {
    const peripheral = await connectedPeripheralWait(this);
    expect(peripheral.connected).to.be.true;
    const connect = this.device.received.find((e) => e.connect);
    expect(connect).to.deep.equal({
      connect: { address: ADDRESS, address_type: 'random' },
    });

    const service = peripheral.getService(SERVICE);
    expect(service).to.be.ok;
    expect(peripheral.getService('1800')).to.be.ok;
    const char = service.getCharacteristic(CHAR);
    expect(char).to.be.ok;
    expect(char.properties).to.include('write_without_response');
    expect(char.getDescriptor(CCCD)).to.be.ok;
    sinon.assert.notCalled(this.obniz.error);
  });

  it('read / write / descriptor', async function () {
    const peripheral = await connectedPeripheralWait(this);
    const char = peripheral.getService(SERVICE).getCharacteristic(CHAR);

    const data = await runWait(this.device, char.readWait());
    expect(data).to.deep.equal([1, 2, 3]);

    await runWait(this.device, char.writeWait([5, 6], false));
    const write = this.device.received.find((e) => e.write_characteristic);
    expect(write).to.deep.equal({
      write_characteristic: {
        address: ADDRESS,
        service_uuid: SERVICE,
        characteristic_uuid: CHAR,
        data: [5, 6],
        needResponse: false,
      },
    });

    const desc = char.getDescriptor(CCCD);
    expect(await runWait(this.device, desc.readWait())).to.deep.equal([1, 0]);
    await runWait(this.device, desc.writeWait([0, 0]));
  });

  it('parallel reads are serialized per peripheral', async function () {
    const peripheral = await connectedPeripheralWait(this);
    const char = peripheral.getService(SERVICE).getCharacteristic(CHAR);
    const before = this.device.received.length;
    const results = await runWait(
      this.device,
      Promise.all([char.readWait(), char.readWait(), char.readWait()])
    );
    expect(results).to.deep.equal([
      [1, 2, 3],
      [1, 2, 3],
      [1, 2, 3],
    ]);
    expect(this.device.received.length - before).to.equal(3);
  });

  it('notify', async function () {
    const peripheral = await connectedPeripheralWait(this);
    const char = peripheral.getService(SERVICE).getCharacteristic(CHAR);
    const onnotify = sinon.stub();
    await runWait(this.device, char.registerNotifyWait(onnotify));
    const reg = this.device.received.find(
      (e) => e.register_notify_characteristic
    );
    expect(reg).to.be.ok;

    testUtil.receiveJson(this.obniz, [
      {
        ble: {
          notify_characteristic: {
            address: ADDRESS,
            service_uuid: SERVICE,
            characteristic_uuid: CHAR,
            is_notify: true,
            data: [9, 8],
          },
        },
      },
    ]);
    sinon.assert.callCount(onnotify, 1);
    expect(onnotify.getCall(0).args[0]).to.deep.equal([9, 8]);

    await runWait(this.device, char.unregisterNotifyWait());
  });

  it('rejected command fails the operation', async function () {
    const peripheral = await connectedPeripheralWait(this);
    const char = peripheral.getService(SERVICE).getCharacteristic(CHAR);
    this.device.reject.write_characteristic = true;
    let error = null;
    try {
      await runWait(this.device, char.writeWait(new Array(100).fill(0)));
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    expect(error.message).to.include('write characteristic');
    sinon.assert.notCalled(this.obniz.error);
    // following operation still works
    this.device.reject.write_characteristic = false;
    expect(await runWait(this.device, char.readWait())).to.deep.equal([
      1,
      2,
      3,
    ]);
  });

  it('connection failure', async function () {
    const scanPromise = this.obniz.ble.scan.startOneWait(
      { localName: 'obniz' },
      { duration: 10 }
    );
    await this.device.flushWait();
    this.device.advertise(ADDRESS, 'public', ADV_FLAGS, ADV_NAME);
    const peripheral = await runWait(this.device, scanPromise);
    this.device.peripheralRejectsConnection = true;
    let error = null;
    try {
      await runWait(this.device, peripheral.connectWait());
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    expect(peripheral.connected).to.be.false;
    const connect = this.device.received.find((e) => e.connect);
    expect(connect.connect.address_type).to.equal('public');
  });

  it('disconnect from remote', async function () {
    const peripheral = await connectedPeripheralWait(this);
    const ondisconnect = sinon.stub();
    peripheral.ondisconnect = ondisconnect;
    const char = peripheral.getService(SERVICE).getCharacteristic(CHAR);
    this.device.manualConnect = true;

    // read never answered, then disconnected
    const original = this.device._handle.bind(this.device);
    this.device._handle = (one) => {
      if (one.ble && one.ble.read_characteristic) {
        this.device.received.push(one.ble);
        return;
      }
      original(one);
    };
    let error = null;
    const readPromise = char.readWait().catch((e) => {
      error = e;
    });
    await this.device.flushWait();
    testUtil.receiveJson(this.obniz, [
      { ble: { status_update: { address: ADDRESS, status: 'disconnected' } } },
    ]);
    await readPromise;
    expect(error).to.be.instanceof(Error);
    expect(peripheral.connected).to.be.false;
    sinon.assert.callCount(ondisconnect, 1);
  });

  it('disconnectWait', async function () {
    const peripheral = await connectedPeripheralWait(this);
    await runWait(this.device, peripheral.disconnectWait());
    expect(peripheral.connected).to.be.false;
    expect(this.device.received.find((e) => e.disconnect)).to.deep.equal({
      disconnect: { address: ADDRESS },
    });
  });

  it('unsupported features throw', async function () {
    const peripheral = await connectedPeripheralWait(this);
    const bindings = this.obniz.ble.centralBindings;
    const unsupported = [
      () => peripheral.readPhyWait(),
      () => bindings.updateRssiWait(ADDRESS),
      () => bindings.setPhyWait(ADDRESS, true, true, false, false, false),
      () => bindings.discoverIncludedServicesWait(ADDRESS, SERVICE, []),
      () => bindings.broadcastWait(ADDRESS, SERVICE, CHAR, true),
      () => bindings.readHandleWait(ADDRESS, 3),
      () => bindings.writeHandleWait(ADDRESS, 3, [1], false),
    ];
    for (const operation of unsupported) {
      let error = null;
      try {
        await operation();
      } catch (e) {
        error = e;
      }
      expect(error).to.be.instanceof(Error);
      expect(error.message).to.include('not supported');
    }
  });
  it('waits for the scan response when the advertisement is repeated first', async function () {
    const scan = this.obniz.ble.scan;
    const names = [];
    scan.onfind = (peer) => names.push(peer.localName);
    await runWait(this.device, scan.startWait(null, { duration: 10 }));
    // obnizOS reports every advertising packet. The scan response often arrives
    // after the advertisement was received two or more times.
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, null);
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, null);
    await this.device.flushWait();
    expect(names).to.deep.equal([]);
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    expect(names).to.deep.equal(['obniz']);
    await runWait(this.device, scan.endWait());

    // Each scan starts over.
    await runWait(this.device, scan.startWait(null, { duration: 10 }));
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    expect(names).to.deep.equal(['obniz', 'obniz']);
    await runWait(this.device, scan.endWait());
  });

  it('does not take results of a scan that is still stopping as results of the next scan', async function () {
    const OLD_NAME = [0x04, 0x09, 0x6f, 0x6c, 0x64];
    const scan = this.obniz.ble.scan;
    const names = [];
    scan.onfind = (peer) => names.push(peer.localName);
    await runWait(this.device, scan.startWait(null, { duration: 10 }));
    // The stop is not awaited, as with the deprecated end().
    const stopping = scan.endWait();
    const starting = scan.startWait(null, { duration: 10 });
    // obnizOS has not handled the stop yet and reports what it still receives.
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, OLD_NAME);
    await runWait(this.device, Promise.all([stopping, starting]));
    const start = {
      scan: {
        duration: 11,
        active: true,
        duplicate: false,
        compact: true,
        extended: true,
      },
    };
    expect(this.device.received.slice(1)).to.deep.equal([
      start,
      { scan: null },
      start,
    ]);
    expect(names).to.deep.equal([]);

    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    expect(names).to.deep.equal(['obniz']);
    expect(scan.state).to.equal('started');
    await runWait(this.device, scan.endWait());

    // Nothing is reported after a scan was stopped.
    this.device.advertise('001122334455', 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    expect(names).to.deep.equal(['obniz']);
    sinon.assert.notCalled(this.obniz.error);
  });

  it('reports every packet when duplicates are requested', async function () {
    const scan = this.obniz.ble.scan;
    const found = [];
    scan.onfind = (peer) => found.push(peer.localName);
    await runWait(
      this.device,
      scan.startWait(null, { duration: 10, duplicate: true })
    );
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    expect(found.length).to.be.at.least(2);
    expect(found[0]).to.equal('obniz');
    await runWait(this.device, scan.endWait());
  });

  it('matches binary filters within each advertising or scan response payload', async function () {
    const found = [];
    const scan = this.obniz.ble.scan;
    scan.onfind = (peer) => found.push(peer.address);
    await runWait(
      this.device,
      scan.startWait(
        {
          binary: [
            [0xf1, 0x02],
            [0x45, 0x4d],
          ],
        },
        { filterOnDevice: true, waitBothAdvertisementAndScanResponse: false }
      )
    );
    const advertise = (address, ad, response) =>
      this.device.advertise(address, 'random', ad, response);
    advertise('001122334401', [2, 0xff, 0xf1], [2, 0xff, 0]);
    advertise('001122334402', [3, 0xff, 0xf1, 2], null);
    advertise('001122334403', [2, 1, 6], [3, 0xff, 0x45, 0x4d]);
    scan.clearAdvertisementFilter();
    advertise('001122334404', [2, 0xff, 0x91], null);
    await runWait(this.device, scan.endWait());
    expect(found).to.deep.equal([
      '001122334402',
      '001122334403',
      '001122334404',
    ]);
    expect(this.device.received.slice(1).some((e) => e.hci)).to.be.false;

    await runWait(
      this.device,
      scan.startWait(
        { binary: [0x03, 0xff, 0x45] },
        { filterOnDevice: false, waitBothAdvertisementAndScanResponse: false }
      )
    );
    advertise('001122334405', [3, 0xff, 0x45, 0x4d], null);
    advertise('001122334406', [3, 0xff, 0x47, 0x4d], null);
    await runWait(this.device, scan.endWait());
    expect(found.slice(3)).to.deep.equal(['001122334405']);
  });

  // Without extended advertisements, as an obnizOS that does not know them is asked.
  const SCAN_OPTIONS = {
    duration: 11,
    active: true,
    duplicate: false,
    compact: true,
  };
  const SCAN = Object.assign({}, SCAN_OPTIONS, { extended: true });

  // The browser runner has no Buffer.
  const keysOf = (text) => JSON.parse(atob(text));
  const keysFrom = (object) => btoa(JSON.stringify(object));
  const hexOf = (bytes) =>
    bytes.map((byte) => ('0' + byte.toString(16)).slice(-2)).join('');
  const LTK = [...new Array(16).keys()].map((i) => 0xa0 + i);
  const LTK_HEX = hexOf(LTK);

  it('asks obnizOS for duplicates only when they are wanted', async function () {
    const scan = this.obniz.ble.scan;
    await runWait(
      this.device,
      scan.startWait(null, { duration: 10, duplicate: true })
    );
    expect(this.device.received[1]).to.deep.equal({
      scan: Object.assign({}, SCAN, { duplicate: true }),
    });
    await runWait(this.device, scan.endWait());
  });

  it('hands the scan target to obnizOS as device filters when filterOnDevice is set', async function () {
    const scan = this.obniz.ble.scan;
    await runWait(
      this.device,
      scan.startWait(
        {
          uuids: ['FFF0', '0000fff1-0000-1000-8000-00805f9b34fb'],
          localName: 'ob',
          localNamePrefix: ['A', 'B'],
          deviceAddress: ['E5:F6:78:80:07:00', '001122334455'],
          binary: [[0xf1, 0x02], []],
        },
        { duration: 10, filterOnDevice: true }
      )
    );
    expect(this.device.received[1]).to.deep.equal({
      scan: Object.assign({}, SCAN, {
        filters: [
          { data: [0xf0, 0xff] },
          {
            data: [
              0xfb,
              0x34,
              0x9b,
              0x5f,
              0x80,
              0x00,
              0x00,
              0x80,
              0x00,
              0x10,
              0x00,
              0x00,
              0xf1,
              0xff,
              0x00,
              0x00,
            ],
          },
          { data: [0x08, 0x6f, 0x62] },
          { data: [0x09, 0x6f, 0x62] },
          { data: [0x08, 0x41] },
          { data: [0x09, 0x41] },
          { data: [0x08, 0x42] },
          { data: [0x09, 0x42] },
          { address: 'e5f678800700' },
          { address: '001122334455' },
          { data: [0xf1, 0x02] },
        ],
      }),
    });
    // obniz.js still filters: the device reports whole packets, not peripherals.
    const found = [];
    scan.onfind = (peer) => found.push(peer.address);
    this.device.advertise('00112233440a', 'random', ADV_FLAGS, ADV_NAME);
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, [2, 9, 0x5a]);
    await this.device.flushWait();
    expect(found).to.deep.equal([ADDRESS]);
    await runWait(this.device, scan.endWait());

    // Without filterOnDevice, and without a target, nothing is filtered there.
    await runWait(
      this.device,
      scan.startWait({ localName: 'ob' }, { duration: 10 })
    );
    await runWait(this.device, scan.endWait());
    await runWait(
      this.device,
      scan.startWait(null, { duration: 10, filterOnDevice: true })
    );
    await runWait(this.device, scan.endWait());
    const starts = this.device.received.filter((e) => e.scan);
    expect(starts.slice(1)).to.deep.equal([{ scan: SCAN }, { scan: SCAN }]);
    expect(this.device.received.some((e) => e.hci)).to.be.false;
  });

  it('leaves filtering to obniz.js when obnizOS cannot hold the filters', async function () {
    const scan = this.obniz.ble.scan;
    const starts = () => this.device.received.filter((e) => e.scan);
    const startWait = async (target) => {
      await runWait(
        this.device,
        scan.startWait(target, { duration: 10, filterOnDevice: true })
      );
      await runWait(this.device, scan.endWait());
      return starts().pop().scan;
    };
    const addresses = (count) =>
      [...new Array(count).keys()].map(
        (i) => '0011223344' + ('0' + i.toString(16)).slice(-2)
      );
    // 16 filters fit, 17 do not.
    expect(
      (await startWait({ deviceAddress: addresses(16) })).filters
    ).to.have.length(16);
    expect(await startWait({ deviceAddress: addresses(17) })).to.deep.equal(
      SCAN
    );
    // 9 names are 18 patterns.
    expect(
      await startWait({ localName: addresses(9).map((e) => e.slice(-2)) })
    ).to.deep.equal(SCAN);
    // A pattern of 31 bytes can occur in an advertisement, one of 32 cannot.
    expect(
      (await startWait({ binary: [new Array(31).fill(1)] })).filters
    ).to.deep.equal([{ data: new Array(31).fill(1) }]);
    expect(
      await startWait({ binary: [new Array(32).fill(1), [1, 2]] })
    ).to.deep.equal(SCAN);
    expect(await startWait({ localName: 'x'.repeat(31) })).to.deep.equal(SCAN);
  });

  it('falls back to the plain scan start on obnizOS 8.0.0-beta.7 and remembers it', async function () {
    this.device.beta7 = true;
    const scan = this.obniz.ble.scan;
    const found = [];
    scan.onfind = (peer) => found.push(peer.address);
    await runWait(
      this.device,
      scan.startWait(
        { localName: 'obniz' },
        { duration: 10, filterOnDevice: true }
      )
    );
    const plain = { scan: { duration: 11, active: true } };
    const filters = [
      { data: [0x08, 0x6f, 0x62, 0x6e, 0x69, 0x7a] },
      { data: [0x09, 0x6f, 0x62, 0x6e, 0x69, 0x7a] },
    ];
    expect(this.device.received.slice(1)).to.deep.equal([
      { scan: Object.assign({}, SCAN, { filters }) },
      { scan: Object.assign({}, SCAN_OPTIONS, { filters }) },
      plain,
    ]);
    expect(scan.state).to.equal('started');
    this.device.advertise('00112233440a', 'random', ADV_FLAGS, [2, 9, 0x5a]);
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    expect(found).to.deep.equal([ADDRESS]);
    await runWait(this.device, scan.endWait());

    // The extended form is not tried again on this connection.
    await runWait(this.device, scan.startWait(null, { duration: 10 }));
    expect(this.device.received.filter((e) => e.scan)).to.deep.equal([
      this.device.received[1],
      this.device.received[2],
      plain,
      plain,
    ]);
    await runWait(this.device, scan.endWait());
    sinon.assert.notCalled(this.obniz.error);

    // A new connection of obniz.js asks again.
    this.obniz.ble._reset();
    this.device.beta7 = false;
    await runWait(this.device, this.obniz.ble.initWait());
    await runWait(this.device, scan.startWait(null, { duration: 10 }));
    expect(this.device.received.filter((e) => e.scan).pop()).to.deep.equal({
      scan: SCAN,
    });
  });

  it('fails the scan start when obnizOS rejects the plain form as well', async function () {
    this.device.reject.scan = true;
    let error = null;
    try {
      await runWait(
        this.device,
        this.obniz.ble.scan.startWait(null, { duration: 10 })
      );
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    expect(error.message).to.include('scan start');
    expect(this.device.received.filter((e) => e.scan)).to.deep.equal([
      { scan: SCAN },
      { scan: SCAN_OPTIONS },
      { scan: { duration: 11, active: true } },
    ]);
    expect(this.obniz.ble.scan.state).to.equal('stopped');
    // The next scan asks for the extended form again.
    this.device.reject.scan = false;
    await runWait(
      this.device,
      this.obniz.ble.scan.startWait(null, { duration: 10 })
    );
    expect(this.device.received.filter((e) => e.scan).pop()).to.deep.equal({
      scan: SCAN,
    });
  });

  it('asks an obnizOS without extended advertisements for the options it knows, and remembers it', async function () {
    this.device.noExtended = true;
    const scan = this.obniz.ble.scan;
    const found = [];
    scan.onfind = (peer) => found.push(peer.address);
    await runWait(
      this.device,
      scan.startWait(
        { deviceAddress: ADDRESS },
        { duration: 10, filterOnDevice: true }
      )
    );
    const filters = [{ address: ADDRESS }];
    expect(this.device.received.slice(1)).to.deep.equal([
      { scan: Object.assign({}, SCAN, { filters }) },
      { scan: Object.assign({}, SCAN_OPTIONS, { filters }) },
    ]);
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    expect(found).to.deep.equal([ADDRESS]);
    await runWait(this.device, scan.endWait());
    await runWait(this.device, scan.startWait(null, { duration: 10 }));
    expect(this.device.received.filter((e) => e.scan).pop()).to.deep.equal({
      scan: SCAN_OPTIONS,
    });
    await runWait(this.device, scan.endWait());
    sinon.assert.notCalled(this.obniz.error);
  });

  it('scans LE 1M and LE Coded unless one of them is not wanted', async function () {
    this.timeout(10000); // several scans: slow in the browser runner
    const scan = this.obniz.ble.scan;
    const startWait = async (settings) => {
      await runWait(
        this.device,
        scan.startWait(null, Object.assign({ duration: 10 }, settings))
      );
      const start = this.device.received.filter((e) => e.scan).pop().scan;
      await runWait(this.device, scan.endWait());
      return start;
    };
    expect(await startWait({})).to.deep.equal(SCAN);
    expect(
      await startWait({ usePhy1m: true, usePhyCoded: true })
    ).to.deep.equal(SCAN);
    expect(await startWait({ usePhyCoded: false })).to.deep.equal(
      Object.assign({}, SCAN, { phy_coded: false })
    );
    expect(await startWait({ usePhy1m: false })).to.deep.equal(
      Object.assign({}, SCAN, { phy_1m: false })
    );
    let error = null;
    try {
      await scan.startWait(null, { usePhy1m: false, usePhyCoded: false });
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    expect(scan.state).to.equal('stopped');
    sinon.assert.notCalled(this.obniz.error);
  });

  it('finds an extended advertisement with its data and its PHYs', async function () {
    const scan = this.obniz.ble.scan;
    const found = [];
    scan.onfind = (peer) => found.push(peer);
    await runWait(
      this.device,
      scan.startWait(null, {
        duration: 10,
        waitBothAdvertisementAndScanResponse: false,
      })
    );
    // Longer than an ordinary advertisement: a name and 60 bytes of the maker.
    const maker = [61, 0xff, ...new Array(60).keys()];
    const data = [...ADV_FLAGS, ...ADV_NAME, ...maker];
    this.device.advertiseExtended('001122334411', data);
    this.device.advertiseExtended('001122334411', data);
    this.device.advertiseExtended('001122334412', ADV_NAME, {
      connectable: false,
      primary_phy: '1m',
      secondary_phy: '2m',
    });
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    await this.device.flushWait();
    expect(found.map((peer) => peer.address)).to.deep.equal([
      '001122334411',
      '001122334412',
      ADDRESS,
    ]);
    const [coded, twoM, ordinary] = found;
    expect(coded.adv_data).to.deep.equal(data);
    expect(coded.localName).to.equal('obniz');
    expect(coded.rssi).to.equal(-75);
    expect(coded.address_type).to.equal('random');
    expect(coded.primary_phy).to.equal('coded');
    expect(coded.secondary_phy).to.equal('coded');
    expect(coded.ble_event_type).to.equal('connectable_advertisemnt');
    expect(twoM.primary_phy).to.equal('1m');
    expect(twoM.secondary_phy).to.equal('2m');
    expect(twoM.ble_event_type).to.equal('non_connectable_advertising');
    expect(ordinary.primary_phy).to.equal('1m');
    expect(ordinary.adv_data).to.deep.equal(ADV_FLAGS);
    await runWait(this.device, scan.endWait());
    sinon.assert.notCalled(this.obniz.error);
  });

  it('takes an extended advertisement and the scan response to it once each', async function () {
    const scan = this.obniz.ble.scan;
    const reports = sinon.spy(
      this.obniz.ble.centralBindings._gap,
      'onHciLeAdvertisingReport'
    );
    const found = [];
    scan.onfind = (peer) => found.push(peer);
    await runWait(this.device, scan.startWait(null, { duration: 10 }));
    const scannable = { connectable: false, scannable: true };
    const response = Object.assign({ scan_response: true }, scannable);
    // A scannable extended advertisement has no data of its own.
    this.device.advertiseExtended('001122334413', [], scannable);
    this.device.advertiseExtended('001122334413', ADV_NAME, response);
    this.device.advertiseExtended('001122334413', [], scannable);
    this.device.advertiseExtended('001122334413', ADV_NAME, response);
    await this.device.flushWait();
    sinon.assert.callCount(reports, 2);
    // As with the HCI-based bindings: the peripheral is found by its advertisement,
    // and the data of the response becomes its data.
    expect(found.length).to.equal(1);
    expect(found[0].adv_data).to.deep.equal(ADV_NAME);
    expect(found[0].localName).to.equal('obniz');
    expect(found[0].ble_event_type).to.equal('non_connectable_advertising');
    await runWait(this.device, scan.endWait());
    reports.restore();
  });

  it('begins the connection on LE Coded for a peripheral that was found there', async function () {
    this.timeout(10000); // several scans: slow in the browser runner
    const connectWait = async (address, extended, setting) => {
      const search = this.obniz.ble.scan.startOneWait(
        { deviceAddress: address },
        { duration: 10, waitBothAdvertisementAndScanResponse: false }
      );
      await this.device.flushWait();
      if (extended) {
        this.device.advertiseExtended(address, ADV_NAME, extended);
      } else {
        this.device.advertise(address, 'random', ADV_NAME, null);
      }
      const peripheral = await runWait(this.device, search);
      await runWait(this.device, peripheral.connectWait(setting));
      expect(peripheral.connected).to.be.true;
      const request = this.device.received.filter((e) => e.connect).pop();
      await runWait(this.device, peripheral.disconnectWait());
      return request.connect;
    };
    const base = (address) => ({ address, address_type: 'random' });
    expect(await connectWait('001122334421', {})).to.deep.equal(
      Object.assign(base('001122334421'), { phy_coded: true })
    );
    expect(
      await connectWait('001122334422', {}, { usePyh1m: false })
    ).to.deep.equal(
      Object.assign(base('001122334422'), { phy_coded: true, phy_1m: false })
    );
    // Not wanted on LE Coded: as a peripheral of LE 1M.
    expect(
      await connectWait('001122334423', {}, { usePyhCoded: false })
    ).to.deep.equal(base('001122334423'));
    // Found on LE 1M, by an extended or an ordinary advertisement.
    expect(
      await connectWait('001122334424', { primary_phy: '1m' })
    ).to.deep.equal(base('001122334424'));
    expect(await connectWait('001122334425', null)).to.deep.equal(
      base('001122334425')
    );
    expect(
      await connectWait('001122334426', null, { usePyh1m: false })
    ).to.deep.equal(
      Object.assign(base('001122334426'), { phy_coded: true, phy_1m: false })
    );
    sinon.assert.notCalled(this.obniz.error);
  });

  it('connects on LE 1M when obnizOS does not know the PHYs', async function () {
    this.device.noExtended = true;
    const bindings = this.obniz.ble.centralBindings;
    // Not found by a scan: it may advertise on either PHY.
    bindings.addPeripheralData(ADDRESS, 'random');
    expect(
      await runWait(this.device, bindings.connectExtendedWait(ADDRESS, null))
    ).to.equal(23);
    const base = { address: ADDRESS, address_type: 'random' };
    expect(this.device.received.filter((e) => e.connect)).to.deep.equal([
      {
        connect: Object.assign({ mtu_exchange: false, phy_coded: true }, base),
      },
      { connect: Object.assign({ mtu_exchange: false }, base) },
    ]);
    let error = null;
    try {
      await bindings.connectExtendedWait(
        ADDRESS,
        null,
        null,
        false,
        false,
        false
      );
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    sinon.assert.notCalled(this.obniz.error);
  });

  it('reports the negotiated MTU of a connection like the HCI bindings', async function () {
    const bindings = this.obniz.ble.centralBindings;
    bindings.addPeripheralData(ADDRESS, 'random');
    this.device.mtu = 185;
    expect(
      await runWait(this.device, bindings.connectWait(ADDRESS, 256))
    ).to.equal(185);
    expect(this.device.received.pop()).to.deep.equal({
      connect: { address: ADDRESS, address_type: 'random' },
    });

    // mtuRequest: null skips the exchange.
    const other = '001122334455';
    bindings.addPeripheralData(other, 'public');
    expect(
      await runWait(this.device, bindings.connectWait(other, null))
    ).to.equal(23);
    expect(this.device.received.pop()).to.deep.equal({
      connect: { address: other, address_type: 'public', mtu_exchange: false },
    });

    // Firmware that does not report the MTU.
    const third = '001122334466';
    bindings.addPeripheralData(third, 'public');
    this.device.mtu = null;
    expect(
      await runWait(this.device, bindings.connectExtendedWait(third, 256))
    ).to.equal(23);
  });

  it('connects without the MTU exchange through BleRemotePeripheral', async function () {
    const scanPromise = this.obniz.ble.scan.startOneWait(
      { localName: 'obniz' },
      { duration: 10 }
    );
    await this.device.flushWait();
    this.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    const peripheral = await runWait(this.device, scanPromise);
    await runWait(
      this.device,
      peripheral.connectWait({ mtuRequest: null, autoDiscovery: false })
    );
    expect(this.device.received.find((e) => e.connect)).to.deep.equal({
      connect: {
        address: ADDRESS,
        address_type: 'random',
        mtu_exchange: false,
      },
    });
    expect(peripheral.connected).to.be.true;
  });

  it('connects without the option when obnizOS 8.0.0-beta.7 rejects it', async function () {
    this.device.beta7 = true;
    const bindings = this.obniz.ble.centralBindings;
    bindings.addPeripheralData(ADDRESS, 'random');
    expect(
      await runWait(this.device, bindings.connectWait(ADDRESS, null))
    ).to.equal(23);
    expect(this.device.received.filter((e) => e.connect)).to.deep.equal([
      {
        connect: {
          address: ADDRESS,
          address_type: 'random',
          mtu_exchange: false,
        },
      },
      { connect: { address: ADDRESS, address_type: 'random' } },
    ]);
    sinon.assert.notCalled(this.obniz.error);
  });

  it('pairs without a passkey and returns keys in the container of obnizOS 7', async function () {
    const peripheral = await connectedPeripheralWait(this);
    expect(await peripheral.isPairingFinishedWait()).to.be.false;
    expect(await peripheral.getPairingKeysWait()).to.be.null;
    this.device.bond = {
      key_size: 16,
      authenticated: false,
      secure_connection: false,
      ediv: 0x1234,
      rand: [1, 2, 3, 4, 5, 6, 7, 8],
      ltk: LTK,
    };
    const paired = sinon.stub();
    const before = this.device.received.length;
    const keys = await runWait(
      this.device,
      peripheral.pairingWait({ onPairedCallback: paired })
    );
    expect(this.device.received.slice(before)).to.deep.equal([
      { pairing: { address: ADDRESS, io_capability: 'none' } },
      { get_bond: { address: ADDRESS, address_type: 'random' } },
    ]);
    expect(keysOf(keys)).to.deep.equal({
      stk: null,
      preq: null,
      pres: null,
      tk: null,
      r: null,
      pcnf: null,
      ltk: LTK_HEX,
      ediv: '3412',
      rand: '0102030405060708',
      keySize: 16,
      authenticated: false,
      sc: false,
    });
    sinon.assert.calledOnce(paired);
    sinon.assert.calledWith(paired, keys);
    expect(await peripheral.isPairingFinishedWait()).to.be.true;
    expect(await peripheral.getPairingKeysWait()).to.equal(keys);

    // Pairing runs once for a connection.
    expect(await runWait(this.device, peripheral.pairingWait())).to.equal(keys);
    expect(this.device.received.length).to.equal(before + 2);
    sinon.assert.notCalled(this.obniz.error);
  });

  it('answers the passkey request with the passkeyCallback', async function () {
    const peripheral = await connectedPeripheralWait(this);
    this.device.pairing = { status: 0, authenticated: true, passkey: 123456 };
    this.device.bond = {
      key_size: 16,
      authenticated: true,
      secure_connection: true,
      ediv: 0,
      rand: [0, 0, 0, 0, 0, 0, 0, 0],
      ltk: LTK,
    };
    const before = this.device.received.length;
    const keys = await runWait(
      this.device,
      peripheral.pairingWait({ passkeyCallback: async () => 123456 })
    );
    expect(this.device.received.slice(before)).to.deep.equal([
      { pairing: { address: ADDRESS, io_capability: 'keyboard' } },
      { passkey: { address: ADDRESS, passkey: 123456 } },
      { get_bond: { address: ADDRESS, address_type: 'random' } },
    ]);
    expect(keysOf(keys)).to.include({
      ltk: LTK_HEX,
      ediv: '0000',
      rand: '0000000000000000',
      authenticated: true,
      sc: true,
    });
  });

  it('encrypts with stored keys of obnizOS 7 and of obnizOS 8', async function () {
    // Four connections with pairing: over the default 2 s in the browser runner.
    this.timeout(10000);
    const cases = [
      {
        // legacy pairing, as protocol/central/smp.ts stores it
        keys: {
          stk: '00',
          preq: '01',
          pres: '02',
          tk: null,
          r: null,
          pcnf: null,
          ltk: LTK_HEX,
          ediv: '3412',
          rand: '0102030405060708',
        },
        bond: {
          key_size: 16,
          authenticated: false,
          secure_connection: false,
          ediv: 0x1234,
          rand: [1, 2, 3, 4, 5, 6, 7, 8],
          ltk: LTK,
        },
      },
      {
        // secure connections, as protocol/central/smp.ts stores it
        keys: { ltk: LTK_HEX, ediv: '0000', rand: '0000000000000000' },
        bond: {
          key_size: 16,
          authenticated: false,
          secure_connection: true,
          ediv: 0,
          rand: [0, 0, 0, 0, 0, 0, 0, 0],
          ltk: LTK,
        },
      },
      {
        keys: { ltk: LTK_HEX, ediv: null, rand: '' },
        bond: {
          key_size: 16,
          authenticated: false,
          secure_connection: true,
          ediv: 0,
          rand: [0, 0, 0, 0, 0, 0, 0, 0],
          ltk: LTK,
        },
      },
      {
        // written by obnizOS 8: a short authenticated key
        keys: {
          ltk: LTK_HEX.slice(0, 14),
          ediv: '0100',
          rand: '0900000000000000',
          keySize: 7,
          authenticated: true,
          sc: false,
        },
        bond: {
          key_size: 7,
          authenticated: true,
          secure_connection: false,
          ediv: 1,
          rand: [9, 0, 0, 0, 0, 0, 0, 0],
          ltk: LTK.slice(0, 7).concat(new Array(9).fill(0)),
        },
      },
    ];
    for (const one of cases) {
      const peripheral = await connectedPeripheralWait(this);
      this.device.bond = one.bond;
      const before = this.device.received.length;
      const keys = await runWait(
        this.device,
        peripheral.pairingWait({
          keys: keysFrom(one.keys),
        })
      );
      expect(this.device.received.slice(before)).to.deep.equal([
        {
          set_bond: Object.assign(
            { address: ADDRESS, address_type: 'random' },
            one.bond
          ),
        },
        { pairing: { address: ADDRESS, io_capability: 'none' } },
        { get_bond: { address: ADDRESS, address_type: 'random' } },
      ]);
      expect(keysOf(keys).ltk).to.equal(hexOf(one.bond.ltk));
      await runWait(this.device, peripheral.disconnectWait());
      await runWait(this.device, this.obniz.ble.scan.endWait());
    }
  });

  it('returns the keys in use when obnizOS pairs again for lost stored keys', async function () {
    const peripheral = await connectedPeripheralWait(this);
    // The peer refuses the stored key. obnizOS then pairs again with the same
    // io capability and the answer describes the new pairing.
    const NEW_LTK = LTK.map((v) => v ^ 0xff);
    this.device.pairing = { status: 0, authenticated: true, passkey: 2468 };
    this.device.bond = {
      key_size: 16,
      authenticated: true,
      secure_connection: true,
      ediv: 0,
      rand: [0, 0, 0, 0, 0, 0, 0, 0],
      ltk: NEW_LTK,
    };
    const paired = sinon.stub();
    const before = this.device.received.length;
    const keys = await runWait(
      this.device,
      peripheral.pairingWait({
        keys: keysFrom({
          ltk: LTK_HEX,
          ediv: '3412',
          rand: '0102030405060708',
        }),
        passkeyCallback: async () => 2468,
        onPairedCallback: paired,
      })
    );
    expect(
      this.device.received.slice(before).map((e) => Object.keys(e)[0])
    ).to.deep.equal(['set_bond', 'pairing', 'passkey', 'get_bond']);
    expect(this.device.received[before + 1]).to.deep.equal({
      pairing: { address: ADDRESS, io_capability: 'keyboard' },
    });
    expect(keysOf(keys)).to.include({
      ltk: hexOf(NEW_LTK),
      ediv: '0000',
      authenticated: true,
      sc: true,
    });
    sinon.assert.calledWith(paired, keys);
    expect(await peripheral.getPairingKeysWait()).to.equal(keys);
  });

  it('rejects keys that hold no usable long term key', async function () {
    const peripheral = await connectedPeripheralWait(this);
    const before = this.device.received.length;
    for (const keys of [
      'not base64 json',
      keysFrom({ ltk: null, ediv: '0000', rand: '00' }),
      keysFrom({ ltk: 'a0a1a2', ediv: '0000', rand: '00' }),
      keysFrom({ ltk: LTK_HEX + '00', ediv: '0000', rand: '00' }),
      keysFrom({ ltk: LTK_HEX, ediv: '000000', rand: '00' }),
    ]) {
      let error = null;
      try {
        await runWait(this.device, peripheral.pairingWait({ keys }));
      } catch (e) {
        error = e;
      }
      expect(error).to.be.instanceof(Error);
      expect(error.message).to.equal('invalid keys');
    }
    expect(this.device.received.length).to.equal(before);
  });

  it('reports a failed pairing and lets it be tried again', async function () {
    const peripheral = await connectedPeripheralWait(this);
    this.device.pairing.status = 13;
    let error = null;
    try {
      await runWait(this.device, peripheral.pairingWait());
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    expect(error.message).to.include('pairing');
    expect(error.message).to.include('status=13');
    expect(await peripheral.isPairingFinishedWait()).to.be.false;

    // The peer does not bond: the link is encrypted but there are no keys to store.
    this.device.pairing.status = 0;
    const keys = await runWait(this.device, peripheral.pairingWait());
    expect(keysOf(keys)).to.include({ ltk: null, ediv: null, rand: null });
    expect(await peripheral.isPairingFinishedWait()).to.be.true;

    // The keys of a stored bond that obnizOS refuses are an error.
    await runWait(this.device, peripheral.disconnectWait());
    await runWait(this.device, this.obniz.ble.scan.endWait());
    const again = await connectedPeripheralWait(this);
    this.device.bondSetStatus = 3;
    error = null;
    try {
      await runWait(
        this.device,
        again.pairingWait({ keys: keysFrom({ ltk: LTK_HEX }) })
      );
    } catch (e) {
      error = e;
    }
    expect(error.message).to.include('set bond');
    expect(error.message).to.include('status=3');
    expect(this.device.received.pop().set_bond).to.be.ok;

    // obnizOS keeps the keys of at most 7 peripherals.
    this.device.bondSetStatus = 27;
    error = null;
    try {
      await runWait(
        this.device,
        again.pairingWait({ keys: keysFrom({ ltk: LTK_HEX }) })
      );
    } catch (e) {
      error = e;
    }
    expect(error.message).to.include('7 peripherals');
    expect(error.message).to.include('status=27');
  });

  const BOND = {
    key_size: 16,
    authenticated: false,
    secure_connection: true,
    ediv: 0,
    rand: [0, 0, 0, 0, 0, 0, 0, 0],
    ltk: LTK,
  };
  const STORED_KEYS = keysFrom({
    ltk: LTK_HEX,
    ediv: '0000',
    rand: '0000000000000000',
  });

  async function foundPeripheralWait(ctx) {
    const scanPromise = ctx.obniz.ble.scan.startOneWait(
      { localName: 'obniz' },
      { duration: 10 }
    );
    await ctx.device.flushWait();
    ctx.device.advertise(ADDRESS, 'random', ADV_FLAGS, ADV_NAME);
    return await runWait(ctx.device, scanPromise);
  }

  const commandsAfterScan = (device) =>
    device.received
      .map((e) => Object.keys(e)[0])
      .filter((key) => key !== 'scan' && key !== 'initialize');

  it('pairs while connecting and tells obnizOS that a passkey can be entered', async function () {
    const peripheral = await foundPeripheralWait(this);
    this.device.bond = BOND;
    const paired = sinon.stub();
    await runWait(
      this.device,
      peripheral.connectWait({
        waitUntilPairing: true,
        pairingOption: {
          onPairedCallback: paired,
          passkeyCallback: async () => 4321,
        },
      })
    );
    expect(this.device.received.find((e) => e.connect)).to.deep.equal({
      connect: {
        address: ADDRESS,
        address_type: 'random',
        passkey_input: true,
      },
    });
    expect(commandsAfterScan(this.device).slice(0, 4)).to.deep.equal([
      'connect',
      'pairing',
      'get_bond',
      'get_services',
    ]);
    expect(this.device.received.find((e) => e.pairing)).to.deep.equal({
      pairing: { address: ADDRESS, io_capability: 'keyboard' },
    });
    sinon.assert.calledOnce(paired);
    expect(await peripheral.isPairingFinishedWait()).to.be.true;
    sinon.assert.notCalled(this.obniz.error);
  });

  it('gives stored keys to obnizOS before connecting and does not give them twice', async function () {
    const peripheral = await foundPeripheralWait(this);
    this.device.bond = BOND;
    await runWait(
      this.device,
      peripheral.connectWait({
        mtuRequest: null,
        waitUntilPairing: true,
        pairingOption: { keys: STORED_KEYS },
      })
    );
    expect(commandsAfterScan(this.device).slice(0, 5)).to.deep.equal([
      'set_bond',
      'connect',
      'pairing',
      'get_bond',
      'get_services',
    ]);
    expect(this.device.received.find((e) => e.set_bond)).to.deep.equal({
      set_bond: Object.assign(
        { address: ADDRESS, address_type: 'random' },
        BOND
      ),
    });
    expect(this.device.received.find((e) => e.connect)).to.deep.equal({
      connect: {
        address: ADDRESS,
        address_type: 'random',
        mtu_exchange: false,
      },
    });

    // Other keys given later are new to obnizOS.
    await runWait(this.device, peripheral.disconnectWait());
    await runWait(
      this.device,
      peripheral.connectWait({ autoDiscovery: false })
    );
    const before = this.device.received.length;
    await runWait(this.device, peripheral.pairingWait({ keys: STORED_KEYS }));
    expect(
      this.device.received.slice(before).map((e) => Object.keys(e)[0])
    ).to.deep.equal(['set_bond', 'pairing', 'get_bond']);
    // The options of one connection are not those of the next.
    expect(this.device.received[before - 1]).to.deep.equal({
      connect: { address: ADDRESS, address_type: 'random' },
    });
    sinon.assert.notCalled(this.obniz.error);
  });

  it('takes the keys back from obnizOS when the connection is not made', async function () {
    const peripheral = await foundPeripheralWait(this);
    this.device.peripheralRejectsConnection = true;
    let error = null;
    try {
      await runWait(
        this.device,
        peripheral.connectWait({ pairingOption: { keys: STORED_KEYS } })
      );
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    await this.device.flushWait();
    expect(commandsAfterScan(this.device)).to.deep.equal([
      'set_bond',
      'connect',
      'delete_bond',
    ]);
    expect(this.device.received.pop()).to.deep.equal({
      delete_bond: { address: ADDRESS, address_type: 'random' },
    });
    sinon.assert.notCalled(this.obniz.error);
  });

  it('connects on obnizOS 8.0.0-beta.7 when pairing options are given', async function () {
    this.device.beta7 = true;
    const peripheral = await foundPeripheralWait(this);
    await runWait(
      this.device,
      peripheral.connectWait({
        pairingOption: { keys: STORED_KEYS, passkeyCallback: async () => 1 },
      })
    );
    expect(peripheral.connected).to.be.true;
    expect(commandsAfterScan(this.device).slice(0, 4)).to.deep.equal([
      'set_bond',
      'connect',
      'connect',
      'get_services',
    ]);
    // Pairing itself is what that firmware cannot do.
    let error = null;
    try {
      await runWait(this.device, peripheral.pairingWait());
    } catch (e) {
      error = e;
    }
    expect(error).to.be.instanceof(Error);
    expect(error.message).to.include('set bond');
    sinon.assert.notCalled(this.obniz.error);
  });

  it('serves a pairing that the peripheral starts', async function () {
    const peripheral = await foundPeripheralWait(this);
    const paired = sinon.stub();
    const failed = sinon.stub();
    const passkey = sinon.stub().resolves(4321);
    const connecting = peripheral.connectWait({
      autoDiscovery: false,
      pairingOption: {
        onPairedCallback: paired,
        onPairingFailed: failed,
        passkeyCallback: passkey,
      },
    });
    // The peripheral asks for security at once: the passkey request comes in
    // the message that reports the connection.
    this.device.manualConnect = true;
    await this.device.flushWait();
    testUtil.receiveJson(this.obniz, [
      {
        ble: {
          status_update: { address: ADDRESS, status: 'connected', mtu: 64 },
        },
      },
      { ble: { passkey_request: { address: ADDRESS, action: 'input' } } },
    ]);
    this.device.pairing = { status: 0, authenticated: true, passkey: 4321 };
    this.device.bond = BOND;
    await runWait(this.device, connecting);
    await this.device.flushWait();
    sinon.assert.calledOnce(passkey);
    // obnizOS reports the encryption though nobody called pairingWait().
    expect(commandsAfterScan(this.device)).to.deep.equal([
      'connect',
      'passkey',
      'get_bond',
    ]);
    sinon.assert.calledOnce(paired);
    const keys = paired.getCall(0).args[0];
    expect(keysOf(keys).ltk).to.equal(LTK_HEX);
    expect(await peripheral.isPairingFinishedWait()).to.be.true;
    expect(await peripheral.getPairingKeysWait()).to.equal(keys);

    // pairingWait() has nothing left to do.
    const before = this.device.received.length;
    expect(await runWait(this.device, peripheral.pairingWait())).to.equal(keys);
    expect(this.device.received.length).to.equal(before);
    sinon.assert.calledTwice(paired);

    // The keys are read again when the link is encrypted again.
    const NEW_LTK = LTK.map((v) => v ^ 0xff);
    this.device.bond = Object.assign({}, BOND, { ltk: NEW_LTK });
    this.device.pairingResult(ADDRESS, 0);
    await this.device.flushWait();
    expect(this.device.received.slice(before)).to.deep.equal([
      { get_bond: { address: ADDRESS, address_type: 'random' } },
    ]);
    expect(keysOf(await peripheral.getPairingKeysWait()).ltk).to.equal(
      hexOf(NEW_LTK)
    );
    sinon.assert.calledThrice(paired);

    // A pairing of the peripheral that fails is reported, not thrown.
    sinon.assert.notCalled(failed);
    this.device.pairingResult(ADDRESS, 8);
    await this.device.flushWait();
    sinon.assert.calledOnce(failed);
    expect(failed.getCall(0).args[0].message).to.include('status=8');
    expect(this.device.received.length).to.equal(before + 1);
    sinon.assert.notCalled(this.obniz.error);
  });

  it('lets pairingWait join a pairing that the peripheral started', async function () {
    const peripheral = await connectedPeripheralWait(this);
    this.device.bond = BOND;
    const paired = sinon.stub();
    const before = this.device.received.length;
    // The result arrives first, the keys are being read.
    this.device.pairingResult(ADDRESS, 0);
    const keys = await runWait(
      this.device,
      peripheral.pairingWait({ onPairedCallback: paired })
    );
    expect(this.device.received.slice(before)).to.deep.equal([
      { get_bond: { address: ADDRESS, address_type: 'random' } },
    ]);
    expect(keysOf(keys).ltk).to.equal(LTK_HEX);
    sinon.assert.calledOnce(paired);

    // Results without options or for unknown peripherals are ignored.
    this.device.pairingResult('001122334455', 0);
    this.device.pairingResult('001122334455', 5);
    testUtil.receiveJson(this.obniz, [
      {
        ble: { passkey_request: { address: '001122334455', action: 'input' } },
      },
      { ble: { passkey_request: { address: ADDRESS, action: 'input' } } },
    ]);
    await this.device.flushWait();
    this.device.pairingResult(ADDRESS, 5);
    await this.device.flushWait();
    expect(this.device.received.length).to.equal(before + 1);
    sinon.assert.notCalled(this.obniz.error);
  });

  it('fails a pairing when the peripheral disconnects and forgets its state', async function () {
    const peripheral = await connectedPeripheralWait(this);
    this.device.pairing = { status: 0, authenticated: true, passkey: 1 };
    let passkeyAsked = false;
    const pairing = peripheral
      .pairingWait({
        passkeyCallback: () =>
          new Promise(() => {
            passkeyAsked = true;
          }),
      })
      .catch((e) => e);
    await this.device.flushWait();
    expect(passkeyAsked).to.be.true;
    // obnizOS answers the pairing before it reports the disconnection.
    const failed = sinon.stub();
    this.obniz.ble.centralBindings.setPairingOption(ADDRESS, {
      onPairingFailed: failed,
    });
    this.device.pairingResult(ADDRESS, 7);
    testUtil.receiveJson(this.obniz, [
      { ble: { status_update: { address: ADDRESS, status: 'disconnected' } } },
    ]);
    const error = await pairing;
    expect(error).to.be.instanceof(Error);
    expect(error.message).to.include('disconnected while pairing (status=7)');
    sinon.assert.notCalled(failed);
    expect(peripheral.connected).to.be.false;
    let unknown = null;
    try {
      await peripheral.isPairingFinishedWait();
    } catch (e) {
      unknown = e;
    }
    expect(unknown).to.be.instanceof(Error);

    // The answer may be lost. The disconnection alone ends the pairing too.
    const again = await connectedPeripheralWait(this);
    const lost = again
      .pairingWait({ passkeyCallback: () => new Promise(() => undefined) })
      .catch((e) => e);
    await this.device.flushWait();
    testUtil.receiveJson(this.obniz, [
      { ble: { status_update: { address: ADDRESS, status: 'disconnected' } } },
    ]);
    expect(await lost).to.be.instanceof(Error);
  });
});
