const assert = require('assert');
const testUtil = require('../../../../testUtil.js');

describe('OS 8 peripheral GATT', function () {
  // addService() is synchronous. The table is sent right after it.
  const sentWait = () => new Promise((resolve) => setTimeout(resolve, 0));
  // The browser runner's assert has no rejects().
  const rejectsWait = async (promise, pattern) => {
    let error = null;
    try {
      await promise;
    } catch (e) {
      error = e;
    }
    assert.ok(error, 'expected a rejection matching ' + pattern);
    assert.ok(pattern.test(String(error.message)), String(error.message));
  };

  beforeEach(async function () {
    await testUtil.setupObnizWait(this, null, {
      __firmware_ver: '8.0.0',
      binary: true,
    });
    this.ble = this.obniz.ble;
    this.ble._initialized = true;
  });

  afterEach(async function () {
    await testUtil.releaseObnizWait(this);
  });

  it('keeps native and legacy GATT encoding independent of the last connected board', function () {
    const manager = this.obniz.wsCommandManager;
    const services = [
      { uuid: 'aa01', characteristics: [{ uuid: 'aa02', data: [9] }] },
    ];
    for (const firmware of ['7.1.0', '8.0.0']) {
      manager.setHw({ hw: 'iekilo1', firmware });
      const native = manager.binary2frame(
        manager.compress({ ble: { set_services: services } })
      );
      assert.strictEqual(native.length, 1);
      assert.strictEqual(native[0].func, 20);
      assert.strictEqual(native[0].payload[0], 1);
      const legacy = manager.binary2frame(
        manager.compress({ ble: { peripheral: { services } } })
      );
      assert.ok(legacy.some((frame) => frame.func === 22));
      assert.deepStrictEqual(
        Array.from(manager.compress({ ble: { set_services: [] } })),
        [11, 20, 1, 0]
      );
      assert.deepStrictEqual(
        Array.from(manager.compress({ ble: { peripheral: null } })),
        [11, 20, 1, 1]
      );
    }
  });

  it('registers the database atomically and dispatches peer reads, writes and notifications', async function () {
    const ble = this.ble;
    const wire = [];
    this.obniz.send = (request) => {
      const frame = this.obniz.wsCommandManager.compress(request);
      wire.push(Array.from(frame));
      const op = frame[1];
      let reply;
      if (op === 20 || op === 3) reply = [11, op, 1, 0];
      if (op === 0) reply = [11, 2, 1, 0];
      if (op === 25) reply = [11, 25, 37, ...frame.slice(3, 39), 0];
      if (reply) {
        const rows = this.obniz.wsCommandManager.binary2Json(
          Uint8Array.from(reply)
        );
        assert.ok(testUtil.isValidCommandResponseJson(rows).valid);
        for (const row of rows) ble.notifyFromObniz(row.ble);
      }
    };
    const attr = new ble.characteristic({
      uuid: 'fff1',
      data: [7, 8],
      properties: ['read', 'write_without_response', 'write', 'notify'],
    });
    const srv = new ble.service({ uuid: 'fff0', characteristics: [attr] });
    ble.peripheral.addService(srv);
    ble.advertisement.setAdvDataRaw([2, 1, 6]);
    await ble.advertisement.startWait();
    const table = wire[0];
    assert.deepStrictEqual(table.slice(0, 8), [11, 20, 45, 1, 0, 2, 240, 255]);
    assert.strictEqual(table[22], 1);
    assert.deepStrictEqual(table.slice(-7), [17, 0, 30, 2, 0, 7, 8]);
    assert.deepStrictEqual(wire[1], [11, 0, 3, 2, 1, 6, 11, 1, 0, 11, 2, 0]);

    const peer = 'c0ffee330011';
    const events = [];
    const tuple = {
      service_uuid: 'fff0',
      characteristic_uuid: 'fff1',
      address: peer,
    };
    ble.peripheral.onconnectionupdates = (e) => events.push(e.status);
    attr.onreadfromremote = (address) => events.push(address);
    attr.onwritefromremote = (address, value) => events.push([address, value]);
    ble.notifyFromObniz({
      peripheral: { connection_status: { address: peer, status: 'connected' } },
    });
    const write = attr.writeFromRemoteWait();
    ble.notifyFromObniz({ peripheral: { notify_read_characteristic: tuple } });
    ble.notifyFromObniz({
      peripheral: {
        notify_write_characteristic: Object.assign({}, tuple, { data: [5] }),
      },
    });
    assert.deepStrictEqual(await write, [5]);
    assert.deepStrictEqual(await attr.readWait(), [5]);
    await attr.writeWait([9]);
    attr.notify();
    assert.deepStrictEqual(wire[2].slice(-1), [9]);
    assert.strictEqual(wire[3][1], 33);
    ble.notifyFromObniz({
      peripheral: {
        connection_status: { address: peer, status: 'disconnected' },
      },
    });
    assert.deepStrictEqual(events, [
      'connected',
      peer,
      [peer, [5]],
      'disconnected',
    ]);
    await ble.advertisement.endWait();
    assert.deepStrictEqual(wire[4], [11, 3, 0]);
  });

  it('encodes the requested permissions and rejects unsafe definitions in the wire codec', function () {
    const events = this.obniz.wsCommandManager.events;
    const before = events.listenerCount('binaryGenerated');
    const encode = (properties, permissions) => {
      const attr = { uuid: 'aa02', properties };
      if (permissions !== undefined) attr.permissions = permissions;
      return this.obniz.wsCommandManager.compress({
        ble: {
          set_services: [{ uuid: 'aa01', characteristics: [attr] }],
        },
      })[41];
    };
    assert.strictEqual(encode(['read'], ['read']), 1);
    assert.strictEqual(encode(['write_without_response'], ['write']), 16);
    assert.strictEqual(encode(['notify'], []), 0);
    assert.strictEqual(encode(['write'], undefined), 16);
    assert.throws(
      () => encode(['read', 'write'], ['read']),
      /permissions must match/
    );
    assert.throws(() => encode(['write'], []), /permissions must match/);
    assert.throws(
      () => encode(['read'], ['read_encrypted']),
      /Only read and write/
    );
    assert.strictEqual(events.listenerCount('binaryGenerated'), before);
  });

  it('validates high-level permissions before addService can send an incomplete definition', function () {
    const ble = this.ble;
    const make = (permissions) =>
      new ble.characteristic({
        uuid: 'aa02',
        properties: ['read', 'write'],
        permissions,
      });
    const add = (attr) =>
      ble.peripheral.addService(
        new ble.service({ uuid: 'aa01', characteristics: [attr] })
      );
    assert.throws(() => add(make(['read_encrypted'])), /Only read and write/);
    assert.throws(() => add(make(['read'])), /permissions must match/);
    assert.throws(() => add(make([])), /permissions must match/);
    assert.throws(
      () =>
        add(
          new ble.characteristic({
            uuid: 'aa02',
            properties: ['read'],
            secure: ['read'],
          })
        ),
      /Secure GATT/
    );
    const attr = make(undefined);
    attr.addPermission('read');
    attr.addPermission('write');
    attr.removePermission('write');
    assert.throws(() => add(attr), /permissions must match/);
    assert.strictEqual(ble.peripheral.getService('aa01'), null);
  });

  // obnizOS 8.0.0-beta.7 had no custom descriptors and the SDK refused them.
  it('installs custom descriptors and rejects only what obnizOS cannot serve', async function () {
    const ble = this.ble;
    const wire = [];
    this.obniz.send = (request) => {
      const manager = this.obniz.wsCommandManager;
      const frame = manager.binary2frame(manager.compress(request))[0];
      wire.push({ func: frame.func, payload: Array.from(frame.payload) });
      const reply = manager.framed(11, frame.func, Uint8Array.from([0]));
      for (const row of manager.binary2Json(reply)) {
        ble.notifyFromObniz(row.ble);
      }
    };
    const uuid16 = (value) => [
      0,
      2,
      value & 0xff,
      value >> 8,
      ...new Array(14).fill(0),
    ];
    ble.peripheral.addService({
      uuid: 'fa01',
      characteristics: [
        {
          uuid: 'fa02',
          data: [1],
          properties: ['read', 'notify'],
          descriptors: [
            // added by obnizOS for notify, so it is not sent
            { uuid: '2902', data: [0, 0], permissions: ['read', 'write'] },
            { uuid: '2901', text: 'Hi' },
            { uuid: '2904', data: [4], permissions: ['read', 'write'] },
          ],
        },
        { uuid: 'fa03', properties: ['read'] },
      ],
    });
    await sentWait();
    assert.deepStrictEqual(wire, [
      {
        func: 20,
        payload: [
          0x81,
          ...uuid16(0xfa01),
          2,
          ...uuid16(0xfa02),
          0x01,
          0,
          0x12,
          1,
          0,
          1,
          2,
          ...uuid16(0x2901),
          0x01, // a central can only read it unless told otherwise
          2,
          0,
          0x48,
          0x69,
          ...uuid16(0x2904),
          0x11,
          1,
          0,
          4,
          ...uuid16(0xfa03),
          0x01,
          0,
          0x02,
          0,
          0,
          0,
        ],
      },
    ]);
    assert.ok(ble.peripheral.getService('fa01'));

    const add = (uuid, characteristics) =>
      ble.peripheral.addService({ uuid, characteristics });
    // 2902 belongs to notify and indicate.
    assert.throws(
      () => add('fb01', [{ uuid: 'fb02', descriptors: [{ uuid: '2902' }] }]),
      /2902 descriptor without notify or indicate/
    );
    assert.throws(
      () =>
        add('fb01', [
          { uuid: 'fb02', descriptors: [{ uuid: '2901' }, { uuid: '2901' }] },
        ]),
      /unique/
    );
    assert.throws(
      () =>
        add('fb01', [
          {
            uuid: 'fb02',
            descriptors: [{ uuid: '2901', permissions: ['read_encrypted'] }],
          },
        ]),
      /Only read and write/
    );
    assert.throws(
      () =>
        add('fb01', [
          {
            uuid: 'fb02',
            descriptors: [{ uuid: '2901', data: new Array(513).fill(0) }],
          },
        ]),
      /at most 512 bytes/
    );
    // 2 descriptors are installed. 14 more fit, 15 do not.
    const many = (count) => [
      {
        uuid: 'fb02',
        properties: ['read', 'indicate'],
        descriptors: [{ uuid: '2902' }].concat(
          [...new Array(count).keys()].map((i) => ({
            uuid: '29' + (0x10 + i).toString(16),
          }))
        ),
      },
    ];
    assert.throws(() => add('fb01', many(15)), /up to 16 descriptors/);
    assert.strictEqual(ble.peripheral.getService('fb01'), null);
    await sentWait();
    assert.strictEqual(wire.length, 1);
    add('fb01', many(14));
    await sentWait();
    assert.strictEqual(wire.length, 2);
    assert.strictEqual(wire[1].payload[0], 0x82);
  });

  it('writes and reads local descriptors on obnizOS and dispatches peer reads and writes', async function () {
    const ble = this.ble;
    const wire = [];
    let stored = [0x48, 0x69];
    this.obniz.send = (request) => {
      const manager = this.obniz.wsCommandManager;
      const frame = manager.binary2frame(manager.compress(request))[0];
      const payload = Array.from(frame.payload);
      wire.push({ func: frame.func, payload });
      let reply = [0];
      if (frame.func === 29) {
        // service, characteristic, descriptor, data -> ..., result
        stored = payload.slice(54);
        reply = [...payload.slice(0, 54), 0];
      }
      if (frame.func === 30) {
        // service, characteristic, descriptor -> ..., data
        reply = [...payload.slice(0, 54), ...stored];
      }
      const rows = manager.binary2Json(
        manager.framed(11, frame.func, Uint8Array.from(reply))
      );
      assert.ok(testUtil.isValidCommandResponseJson(rows).valid);
      for (const row of rows) ble.notifyFromObniz(row.ble);
    };
    const uuid16 = (value) => [
      0,
      2,
      value & 0xff,
      value >> 8,
      ...new Array(14).fill(0),
    ];
    const path = [...uuid16(0xfff0), ...uuid16(0xfff1), ...uuid16(0x2901)];

    const descriptor = new ble.descriptor({
      uuid: '2901',
      text: 'Hi',
      permissions: ['read'],
    });
    // Not installed yet: the value is only local.
    assert.deepStrictEqual(await descriptor.readWait(), [0x48, 0x69]);
    assert.strictEqual(await descriptor.writeWait([1]), true);
    assert.strictEqual(wire.length, 0);
    descriptor.addPermission('write');
    assert.deepStrictEqual(descriptor.toJSON().permissions, ['read', 'write']);

    const attr = new ble.characteristic({ uuid: 'fff1', data: [7] });
    attr.addDescriptor(descriptor);
    ble.peripheral.addService(
      new ble.service({ uuid: 'fff0', characteristics: [attr] })
    );
    await sentWait();
    assert.strictEqual(wire[0].func, 20);
    assert.deepStrictEqual(wire[0].payload.slice(-22), [
      ...uuid16(0x2901),
      0x11,
      1,
      0,
      1,
    ]);

    const local = [];
    descriptor.emitter.once('onwrite', (e) => local.push(['onwrite', e]));
    descriptor.emitter.once('onread', (e) => local.push(['onread', e]));
    assert.strictEqual(await descriptor.writeWait([9, 8, 7]), true);
    assert.deepStrictEqual(wire[1], { func: 29, payload: [...path, 9, 8, 7] });
    assert.strictEqual(await descriptor.writeTextWait('ok'), true);
    assert.deepStrictEqual(wire[2].payload.slice(54), [0x6f, 0x6b]);

    // obnizOS holds the value: what is read is what the device has.
    stored = [5, 6];
    assert.deepStrictEqual(await descriptor.readWait(), [5, 6]);
    assert.deepStrictEqual(wire[3], { func: 30, payload: path });
    assert.deepStrictEqual(local, [
      ['onwrite', { result: 'success' }],
      ['onread', { data: [5, 6] }],
    ]);
    await rejectsWait(
      descriptor.writeWait(new Array(513).fill(0)),
      /at most 512 bytes/
    );
    assert.strictEqual(wire.length, 4);

    // A failed write leaves the local value alone.
    const send = this.obniz.send;
    this.obniz.send = (request) => {
      const manager = this.obniz.wsCommandManager;
      const frame = manager.binary2frame(manager.compress(request))[0];
      const rows = manager.binary2Json(
        manager.framed(
          11,
          29,
          Uint8Array.from([...frame.payload.slice(0, 54), 1])
        )
      );
      for (const row of rows) ble.notifyFromObniz(row.ble);
    };
    await rejectsWait(descriptor.writeWait([1]), /write_descriptor_result/);
    assert.deepStrictEqual(descriptor.data, [5, 6]);
    this.obniz.send = send;

    // Reads and writes of the connected central, as obnizOS reports them.
    const peer = 'c0ffee330011';
    const peerBytes = [0x11, 0x00, 0x33, 0xee, 0xff, 0xc0];
    const events = [];
    descriptor.onreadfromremote = (address) => events.push(address);
    descriptor.onwritefromremote = (address, value) =>
      events.push([address, value]);
    descriptor.emitter.once('onwritefromremote', (e) => events.push(e.data));
    const receive = (func, payload) => {
      const manager = this.obniz.wsCommandManager;
      const rows = manager.binary2Json(
        manager.framed(11, func, Uint8Array.from(payload))
      );
      assert.ok(testUtil.isValidCommandResponseJson(rows).valid);
      for (const row of rows) ble.notifyFromObniz(row.ble);
    };
    const written = descriptor.writeFromRemoteWait();
    const read = descriptor.readFromRemoteWait();
    receive(32, [...peerBytes, ...path]);
    receive(31, [...peerBytes, ...path, 3, 4]);
    assert.deepStrictEqual(await written, [3, 4]);
    await read;
    assert.deepStrictEqual(descriptor.data, [3, 4]);
    assert.deepStrictEqual(events, [peer, [3, 4], [peer, [3, 4]]]);
    // Events of attributes that are not installed are dropped.
    receive(31, [...peerBytes, ...path.slice(0, 36), ...uuid16(0x2909), 1]);
    assert.deepStrictEqual(descriptor.data, [3, 4]);
  });
});
