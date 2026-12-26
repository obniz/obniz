const chai = require('chai');
const expect = chai.expect;

const testUtil = require('../../../testUtil.js');

describe('ble.log', function () {
  beforeEach(async function () {
    await testUtil.setupObnizWait(this, null, { binary: true });
  });

  afterEach(async function () {
    await testUtil.releaseObnizWait(this);
  });

  it('request test no.0', function () {
    const requestJson = [{ ble: { scan: { duration: 10 } } }];
    const expecteBinaryStrings = ['b 4 4 0 0 0 a'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('encodes native BLE lifecycle commands and the optional scan mode', function () {
    const encode = (ble) =>
      Array.from(this.obniz.wsCommandManager.compress({ ble }));
    expect(encode({ initialize: true })).to.deep.equal([11, 41, 0]);
    expect(encode({ deinitialize: true })).to.deep.equal([11, 42, 0]);
    expect(encode({ scan: { duration: 10, active: false } })).to.deep.equal([
      11,
      4,
      5,
      0,
      0,
      0,
      10,
      0,
    ]);
    expect(encode({ scan: { duration: 10, active: true } })).to.deep.equal([
      11,
      4,
      5,
      0,
      0,
      0,
      10,
      1,
    ]);
  });

  it('response test no.1', function () {
    const responseBinaryString =
      'b 6 40 56 0 3d 97 3c b8 e0 50 2 1 3 ff ff ff cd 1e ff 6 0 1 9 20 0 bc 5 3f b0 df 8a 88 30 c 4e 83 f3 ea 3a 18 74 74 5b 52 df 11 97 8a 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1f 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '50e0b83c973d',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'non_connectable_advertising',
            rssi: -51,
            adv_data: [
              30,
              255,
              6,
              0,
              1,
              9,
              32,
              0,
              188,
              5,
              63,
              176,
              223,
              138,
              136,
              48,
              12,
              78,
              131,
              243,
              234,
              58,
              24,
              116,
              116,
              91,
              82,
              223,
              17,
              151,
              138,
            ],
            flag: 0,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.2', function () {
    const responseBinaryString =
      'b 6 40 56 0 78 3b d2 78 6b 9b 2 1 0 ff ff ff bf 2 1 6 13 ff 4c 0 c e 0 ad 5a f0 9e ff f1 f4 75 b9 42 5d 7c ce 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 17 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '9b6b78d23b78',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -65,
            adv_data: [
              2,
              1,
              6,
              19,
              255,
              76,
              0,
              12,
              14,
              0,
              173,
              90,
              240,
              158,
              255,
              241,
              244,
              117,
              185,
              66,
              93,
              124,
              206,
            ],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.3', function () {
    const responseBinaryString =
      'b 6 40 56 0 f4 5c 89 ab 65 1a 2 0 0 ff ff ff bd 2 1 6 7 ff 4c 0 10 2 b 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 b 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '1a65ab895cf4',
            device_type: 'ble',
            address_type: 'public',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -67,
            adv_data: [2, 1, 6, 7, 255, 76, 0, 16, 2, 11, 0],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.4', function () {
    const responseBinaryString =
      'b 6 40 56 0 8c 85 90 18 e4 5 2 0 0 ff ff ff c9 2 1 6 7 ff 4c 0 10 2 b 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 b 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '05e41890858c',
            device_type: 'ble',
            address_type: 'public',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -55,
            adv_data: [2, 1, 6, 7, 255, 76, 0, 16, 2, 11, 0],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.5', function () {
    const responseBinaryString =
      'b 6 40 56 0 50 ac 95 29 c5 b3 2 1 0 ff ff ff ca 2 1 6 13 ff 4c 0 c e 8 d8 65 bc 54 6a ef 9e 22 82 d9 2c 1c a6 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 17 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: 'b3c52995ac50',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -54,
            adv_data: [
              2,
              1,
              6,
              19,
              255,
              76,
              0,
              12,
              14,
              8,
              216,
              101,
              188,
              84,
              106,
              239,
              158,
              34,
              130,
              217,
              44,
              28,
              166,
            ],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.6', function () {
    const responseBinaryString =
      'b 6 40 56 0 40 9f 38 ff 88 90 3 0 3 ff ff ff ac 3 3 9f fe 17 16 9f fe 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1c 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '9088ff389f40',
            device_type: 'dumo',
            address_type: 'public',
            ble_event_type: 'non_connectable_advertising',
            rssi: -84,
            adv_data: [
              3,
              3,
              159,
              254,
              23,
              22,
              159,
              254,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
            ],
            flag: 0,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.7', function () {
    const responseBinaryString =
      'b 6 40 56 1 0 0 0 0 23 3 20 6c cc 0 0 20 0 4c 13 8 80 30 c3 fd 3f 98 c5 fd 3f 0 0 0 0 0 0 0 0 1 0 0 0 cd cd 0 0 0 0 0 0 8 0 0 0 f8 f9 fc 3f 98 c5 fd 3f e0 c2 0 40 f6 c2 0 40 0 0 0 0 8d 22 8 40 1 0 40 8 f0 f8 0 0 0 19 0 0';
    const expectJson = [{ ble: { scan_result_finish: true } }];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.8', function () {
    const requestJson = [{ ble: { scan: { duration: 10 } } }];
    const expecteBinaryStrings = ['b 4 4 0 0 0 a'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.9', function () {
    const responseBinaryString =
      'b 6 40 56 0 29 9d 59 3b 2 e0 2 1 3 ff ff ff bd 1e ff 6 0 1 9 20 0 bc 5 3f b0 df 8a 88 30 c 4e 83 f3 ea 3a 18 74 74 5b 52 df 11 97 8a 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1f 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: 'e0023b599d29',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'non_connectable_advertising',
            rssi: -67,
            adv_data: [
              30,
              255,
              6,
              0,
              1,
              9,
              32,
              0,
              188,
              5,
              63,
              176,
              223,
              138,
              136,
              48,
              12,
              78,
              131,
              243,
              234,
              58,
              24,
              116,
              116,
              91,
              82,
              223,
              17,
              151,
              138,
            ],
            flag: 0,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.10', function () {
    const responseBinaryString =
      'b 6 40 56 0 f4 5c 89 ab 65 1a 2 0 0 ff ff ff b0 2 1 6 7 ff 4c 0 10 2 b 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 b 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '1a65ab895cf4',
            device_type: 'ble',
            address_type: 'public',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -80,
            adv_data: [2, 1, 6, 7, 255, 76, 0, 16, 2, 11, 0],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.11', function () {
    const responseBinaryString =
      'b 6 40 56 0 78 3b d2 78 6b 9b 2 1 0 ff ff ff bd 2 1 6 13 ff 4c 0 c e 8 d1 5a 8a 99 a8 e3 53 da 57 89 b6 c4 e7 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 17 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '9b6b78d23b78',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -67,
            adv_data: [
              2,
              1,
              6,
              19,
              255,
              76,
              0,
              12,
              14,
              8,
              209,
              90,
              138,
              153,
              168,
              227,
              83,
              218,
              87,
              137,
              182,
              196,
              231,
            ],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.12', function () {
    const responseBinaryString =
      'b 6 40 56 0 8c 85 90 18 e4 5 2 0 0 ff ff ff cf 2 1 6 7 ff 4c 0 10 2 b 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 b 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '05e41890858c',
            device_type: 'ble',
            address_type: 'public',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -49,
            adv_data: [2, 1, 6, 7, 255, 76, 0, 16, 2, 11, 0],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.13', function () {
    const responseBinaryString =
      'b 6 40 56 0 50 ac 95 29 c5 b3 2 1 0 ff ff ff d1 2 1 6 13 ff 4c 0 c e 8 f4 65 41 4a 77 60 fb b6 76 13 4b 88 fb 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 17 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: 'b3c52995ac50',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -47,
            adv_data: [
              2,
              1,
              6,
              19,
              255,
              76,
              0,
              12,
              14,
              8,
              244,
              101,
              65,
              74,
              119,
              96,
              251,
              182,
              118,
              19,
              75,
              136,
              251,
            ],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.14', function () {
    const responseBinaryString =
      'b 6 40 56 0 50 e3 39 7a 8b 57 2 1 0 ff ff ff df 2 1 1a a ff 4c 0 10 5 b 10 ca e5 8 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1a 0 0 0 1 e 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '578b7a39e350',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -33,
            adv_data: [2, 1, 26, 10, 255, 76, 0, 16, 5, 11, 16, 202, 229, 8],
            flag: 26,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.15', function () {
    const responseBinaryString =
      'b 6 40 56 0 0 7 80 78 f6 e5 3 0 0 ff ff ff b7 2 1 1a 1a ff 4c 0 2 15 c9 61 ac a7 94 a6 40 78 b1 ff 96 2c b2 55 cc db 78 b0 68 a c8 16 9 53 6d 61 70 6f 2d 53 65 72 76 69 63 65 37 38 3a 46 36 3a 45 35 0 0 0 0 0 0 0 0 0 0 0 0 1a 0 0 0 1 1e 17';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: 'e5f678800700',
            device_type: 'dumo',
            address_type: 'public',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -73,
            adv_data: [
              2,
              1,
              26,
              26,
              255,
              76,
              0,
              2,
              21,
              201,
              97,
              172,
              167,
              148,
              166,
              64,
              120,
              177,
              255,
              150,
              44,
              178,
              85,
              204,
              219,
              120,
              176,
              104,
              10,
              200,
            ],
            scan_resp: [
              22,
              9,
              83,
              109,
              97,
              112,
              111,
              45,
              83,
              101,
              114,
              118,
              105,
              99,
              101,
              55,
              56,
              58,
              70,
              54,
              58,
              69,
              53,
            ],
            flag: 26,
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.16', function () {
    const responseBinaryString =
      'b 6 40 56 1 0 0 0 0 23 d 20 cc cc 0 0 20 0 4c 13 8 80 30 c3 fd 3f 98 c5 fd 3f 0 0 0 0 0 0 0 0 1 0 0 0 cd cd 0 0 0 0 0 0 8 0 0 0 f8 f9 fc 3f 98 c5 fd 3f e0 c2 0 40 f6 c2 0 40 0 0 0 0 8d 22 8 40 1 0 40 8 f0 f8 0 0 0 78 0 0';
    const expectJson = [{ ble: { scan_result_finish: true } }];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.17', function () {
    const requestJson = [{ ble: { connect: { address: 'e5f678800700' } } }];
    const expecteBinaryStrings = ['b 7 7 0 7 80 78 f6 e5 0'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('connect random address (obnizOS >= 8.0.0)', function () {
    const requestJson = [
      { ble: { connect: { address: 'e5f678800700', address_type: 'random' } } },
    ];
    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;
    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);
    expect(compress).to.be.deep.equal(
      new Uint8Array([0x0b, 0x07, 0x08, 0, 0x07, 0x80, 0x78, 0xf6, 0xe5, 0, 1])
    );
  });

  it('generic command error (obnizOS >= 8.0.0)', function () {
    // module 11, func 0xff, payload: 0, err, func
    const binary = new Uint8Array([0x0b, 0xff, 0x03, 0x00, 0x01, 0x0a]);
    const json = this.obniz.wsCommandManager.binary2Json(binary);
    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;
    expect(json).to.be.deep.equal([
      {
        ble: {
          error: {
            module_error_code: 0,
            error_code: 1,
            function_code: 10,
            message:
              'obnizOS rejected ble command(write characteristic) error=1',
          },
        },
      },
    ]);
  });

  it('uuid length written as little endian (obnizOS 8.0.0 beta)', function () {
    // get_service_result: address + uuid(len LE)
    const payload = [
      0x00,
      0x07,
      0x80,
      0x78,
      0xf6,
      0xe5,
      0x02,
      0x00,
      0xf0,
      0xff,
    ];
    for (let i = 0; i < 14; i++) payload.push(0);
    const binary = new Uint8Array([0x0b, 0x08, payload.length, ...payload]);
    const json = this.obniz.wsCommandManager.binary2Json(binary);
    expect(json).to.be.deep.equal([
      {
        ble: {
          get_service_result: {
            address: 'e5f678800700',
            service_uuid: 'fff0',
          },
        },
      },
    ]);
  });

  it('scan result of obnizOS 8.0.0 beta (discovery_result, rssi LE)', function () {
    const payload = new Array(86).fill(0);
    payload[0] = 2; // discovery_result
    [0x00, 0x07, 0x80, 0x78, 0xf6, 0xe5].forEach(
      (v, i) => (payload[1 + i] = v)
    );
    payload[7] = 2; // ble
    payload[8] = 1; // random
    payload[9] = 0; // ADV_IND
    // rssi -60 little endian int32
    payload[10] = 0xc4;
    payload[11] = 0xff;
    payload[12] = 0xff;
    payload[13] = 0xff;
    payload[14] = 0x02;
    payload[15] = 0x01;
    payload[16] = 0x06;
    payload[84] = 3; // adv length
    const binary = new Uint8Array([0x0b, 0x06, 0x40, 0x56, ...payload]);
    const json = this.obniz.wsCommandManager.binary2Json(binary);
    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;
    expect(json[0].ble.scan_result.address).to.be.equal('e5f678800700');
    expect(json[0].ble.scan_result.rssi).to.be.equal(-60);
    expect(json[0].ble.scan_result.address_type).to.be.equal('random');
    expect(json[0].ble.scan_result.adv_data).to.be.deep.equal([2, 1, 6]);
    expect(json[0].ble.scan_result.scan_resp).to.be.deep.equal([]);
  });

  it('disconnect', function () {
    const requestJson = [{ ble: { disconnect: { address: 'e5f678800700' } } }];
    const expecteBinaryStrings = ['b 7 7 0 7 80 78 f6 e5 1'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.18', function () {
    const responseBinaryString = 'b 7 7 0 7 80 78 f6 e5 0';
    const expectJson = [
      {
        ble: {
          status_update: { address: 'e5f678800700', status: 'connected' },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.19', function () {
    const requestJson = [
      {
        ble: {
          write_characteristic: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3002',
            data: [0, 1],
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b a 2d 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 2 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 1',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request test no.20', function () {
    const requestJson = [
      {
        ble: {
          read_characteristic: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3001',
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b b 2a 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 1 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.21', function () {
    const responseBinaryString =
      'b a 2b 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 2 30 3f c 0 0 0 0 0 0 0 b9 a4 d 80 80 0';
    const expectJson = [
      {
        ble: {
          write_characteristic_result: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3002',
            result: 'success',
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.22', function () {
    const responseBinaryString =
      'b b 33 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 1 30 3f c 0 0 0 0 0 0 0 b9 a4 d 80 80 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          read_characteristic_result: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3001',
            data: [0, 0, 0, 0, 0, 0, 0, 0],
            result: 'success',
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.23', function () {
    const responseBinaryString = 'b 7 7 0 7 80 78 f6 e5 1';
    const expectJson = [
      {
        ble: {
          status_update: { address: 'e5f678800700', status: 'disconnected' },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.24', function () {
    const responseBinaryString = 'b 7 7 0 7 80 78 f6 e5 0';
    const expectJson = [
      {
        ble: {
          status_update: { address: 'e5f678800700', status: 'connected' },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.25', function () {
    const requestJson = [
      { ble: { get_services: { address: 'e5f678800700' } } },
    ];
    const expecteBinaryStrings = ['b 8 6 0 7 80 78 f6 e5'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request test no.26', function () {
    const requestJson = [
      {
        ble: {
          get_characteristics: {
            address: 'e5f678800700',
            service_uuid: '3000',
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 9 18 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request test no.27', function () {
    const requestJson = [{ ble: { scan: { duration: 10 } } }];
    const expecteBinaryStrings = ['b 4 4 0 0 0 a'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.28', function () {
    const responseBinaryString =
      'b 6 40 56 0 8c 85 90 18 e4 5 2 0 0 ff ff ff d3 2 1 6 7 ff 4c 0 10 2 b 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 b 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '05e41890858c',
            device_type: 'ble',
            address_type: 'public',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -45,
            adv_data: [2, 1, 6, 7, 255, 76, 0, 16, 2, 11, 0],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.29', function () {
    const responseBinaryString =
      'b 6 40 56 0 50 ac 95 29 c5 b3 2 1 0 ff ff ff d4 2 1 6 13 ff 4c 0 c e 0 4c 66 84 51 e7 71 ce b9 a 98 0 93 21 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 17 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: 'b3c52995ac50',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -44,
            adv_data: [
              2,
              1,
              6,
              19,
              255,
              76,
              0,
              12,
              14,
              0,
              76,
              102,
              132,
              81,
              231,
              113,
              206,
              185,
              10,
              152,
              0,
              147,
              33,
            ],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.30', function () {
    const responseBinaryString =
      'b 6 40 56 0 f4 5c 89 ab 65 1a 2 0 0 ff ff ff bd 2 1 6 7 ff 4c 0 10 2 b 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 b 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '1a65ab895cf4',
            device_type: 'ble',
            address_type: 'public',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -67,
            adv_data: [2, 1, 6, 7, 255, 76, 0, 16, 2, 11, 0],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.31', function () {
    const responseBinaryString =
      'b 6 40 56 0 11 95 15 5d 80 3b 2 1 3 ff ff ff bb 1e ff 6 0 1 9 20 0 44 88 68 82 ef 83 8 63 4b 94 87 61 43 1b 63 7f 5d 89 d7 23 f 2c 65 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1f 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '3b805d159511',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'non_connectable_advertising',
            rssi: -69,
            adv_data: [
              30,
              255,
              6,
              0,
              1,
              9,
              32,
              0,
              68,
              136,
              104,
              130,
              239,
              131,
              8,
              99,
              75,
              148,
              135,
              97,
              67,
              27,
              99,
              127,
              93,
              137,
              215,
              35,
              15,
              44,
              101,
            ],
            flag: 0,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.32', function () {
    const responseBinaryString =
      'b 6 40 56 0 78 3b d2 78 6b 9b 2 1 0 ff ff ff be 2 1 6 13 ff 4c 0 c e 8 5 5b 3e 1f 70 f0 e df b0 cd 13 96 76 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 1 17 0';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: '9b6b78d23b78',
            device_type: 'ble',
            address_type: 'random',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -66,
            adv_data: [
              2,
              1,
              6,
              19,
              255,
              76,
              0,
              12,
              14,
              8,
              5,
              91,
              62,
              31,
              112,
              240,
              14,
              223,
              176,
              205,
              19,
              150,
              118,
            ],
            flag: 6,
            scan_resp: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.33', function () {
    const responseBinaryString =
      'b 6 40 56 0 0 7 80 78 f6 e5 3 0 0 ff ff ff b7 2 1 1a 1a ff 4c 0 2 15 c9 61 ac a7 94 a6 40 78 b1 ff 96 2c b2 55 cc db 75 c4 68 a c8 16 9 53 6d 61 70 6f 2d 53 65 72 76 69 63 65 37 38 3a 46 36 3a 45 35 0 0 0 0 0 0 0 0 0 0 0 0 1a 0 0 0 1 1e 17';
    const expectJson = [
      {
        ble: {
          scan_result: {
            address: 'e5f678800700',
            device_type: 'dumo',
            address_type: 'public',
            ble_event_type: 'connectable_advertisemnt',
            rssi: -73,
            adv_data: [
              2,
              1,
              26,
              26,
              255,
              76,
              0,
              2,
              21,
              201,
              97,
              172,
              167,
              148,
              166,
              64,
              120,
              177,
              255,
              150,
              44,
              178,
              85,
              204,
              219,
              117,
              196,
              104,
              10,
              200,
            ],
            scan_resp: [
              22,
              9,
              83,
              109,
              97,
              112,
              111,
              45,
              83,
              101,
              114,
              118,
              105,
              99,
              101,
              55,
              56,
              58,
              70,
              54,
              58,
              69,
              53,
            ],
            flag: 26,
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.34', function () {
    const requestJson = [{ ble: { scan: null } }];
    const expecteBinaryStrings = ['b 5 0'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request test no.35', function () {
    const requestJson = [
      {
        ble: {
          get_characteristics: {
            address: 'e5f678800700',
            service_uuid: '3000',
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 9 18 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.36', function () {
    const responseBinaryString =
      'b ff 40 40 0 8 16 0 0 0 0 0 0 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          error: {
            error_code: 8,
            module_error_code: 0,
            function_code: 22,
            address: '000000000000',
            service_uuid: 'fff0',
            characteristic_uuid: null,
            descriptor_uuid: null,
            message: 'service already running on adding service',
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.37', function () {
    const requestJson = [{ ble: { peripheral: null } }];
    const expecteBinaryStrings = ['b 14 1 1'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.38', function () {
    const responseBinaryString = 'b 15 7 63 99 61 75 58 8 1';
    const expectJson = [
      {
        ble: {
          peripheral: {
            connection_status: { address: '085875619963', status: 'connected' },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.39', function () {
    const responseBinaryString =
      'b 20 3c 63 99 61 75 58 8 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 1 29 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_read_descriptor: {
              address: '085875619963',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              descriptor_uuid: '2901',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.40', function () {
    const responseBinaryString =
      'b 20 3c 63 99 61 75 58 8 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 2 29 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_read_descriptor: {
              address: '085875619963',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              descriptor_uuid: '2902',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.41', function () {
    const responseBinaryString =
      'b 1c 2a 63 99 61 75 58 8 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_read_characteristic: {
              address: '085875619963',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.42', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            write_characteristic: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              data: [0],
            },
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const WSCommand = this.obniz.wsCommandManager;
    const compress = WSCommand.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.43', function () {
    const responseBinaryString =
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            write_characteristic_result: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              result: 'success',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.44', function () {
    const responseBinaryString =
      'b 1c 2a 63 99 61 75 58 8 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_read_characteristic: {
              address: '085875619963',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.45', function () {
    const responseBinaryString =
      'b 1c 2a 63 99 61 75 58 8 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_read_characteristic: {
              address: '085875619963',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.46', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            write_characteristic: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              data: [1],
            },
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request test no.47', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            write_characteristic: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              data: [2],
            },
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.48', function () {
    const responseBinaryString =
      'b 1b 2c 63 99 61 75 58 8 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 59';
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_write_characteristic: {
              address: '085875619963',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              data: [2, 89],
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.49', function () {
    const responseBinaryString =
      'b 1c 2a 63 99 61 75 58 8 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_read_characteristic: {
              address: '085875619963',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.50', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            read_characteristic: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
            },
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 1a 24 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request test no.51', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            write_characteristic: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              data: [3],
            },
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.52', function () {
    const responseBinaryString =
      'b 1a 26 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 59';
    const expectJson = [
      {
        ble: {
          peripheral: {
            read_characteristic_result: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              data: [2, 89],
              result: 'success',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.53', function () {
    const responseBinaryString =
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            write_characteristic_result: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              result: 'success',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response test no.54', function () {
    const responseBinaryString =
      'b 1c 2a 63 99 61 75 58 8 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_read_characteristic: {
              address: '085875619963',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request test no.55', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            write_characteristic: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              data: [4],
            },
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response test no.56', function () {
    const responseBinaryString =
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            write_characteristic_result: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              result: 'success',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request advertise', function () {
    const requestJson = [
      {
        ble: {
          advertisement: {
            adv_data: [2, 1, 26, 7, 9, 83, 97, 109, 112, 108, 101],
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      '0b 00 0b 02 01 1a 07 09 53 61 6d 70 6c 65',
      '0b 02 00',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request stop advertise', function () {
    const requestJson = [{ ble: { advertisement: null } }];
    const expecteBinaryStrings = ['0b 03 0'];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request scanresp', function () {
    const requestJson = [
      {
        ble: {
          advertisement: {
            adv_data: [2, 1, 26, 7, 9, 83, 97, 109, 112, 108, 101],
            scan_resp: [7, 9, 83, 97, 109, 112, 108, 101],
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      '0b 00 0b 02 01 1a 07 09 53 61 6d 70 6c 65',
      '0b 01 08 07 09 53 61 6d 70 6c 65',
      '0b 02 00',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request set service', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            services: [
              {
                uuid: 'ffe0',
                characteristics: [
                  { uuid: 'fff1', data: [72, 105], descriptors: [] },
                ],
              },
            ],
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 16 12 0 2 e0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
      'b 17 29 0 2 e0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 11 a 48 69',
      'b 22 13 0 2 e0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request set service2', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            services: [
              {
                uuid: 'fff0',
                characteristics: [
                  {
                    uuid: 'fff1',
                    data: [72, 105],
                    descriptors: [{ uuid: '00ff', data: [1, 2] }],
                  },
                ],
              },
            ],
          },
        },
      },
    ];
    const expecteBinaryStrings = [
      'b 16 12 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
      'b 17 29 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 11 a 48 69',
      'b 18 3a 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 11 1 2',
      'b 22 13 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = expecteBinaryStrings
      .join(' ')
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response get_service_result', function () {
    const responseBinaryString =
      'b 8 18 0 7 80 78 f6 e5 0 2 0 18 0 0 0 0 0 0 0 0 0 0 0 0 0 0 b 8 18 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          get_service_result: { address: 'e5f678800700', service_uuid: '1800' },
        },
      },
      {
        ble: {
          get_service_result: { address: 'e5f678800700', service_uuid: '3000' },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response get_service_result_finish', function () {
    const binaryArray = [
      11,
      8,
      24,
      111,
      8,
      224,
      40,
      78,
      101,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];
    const expectJson = [
      { ble: { get_service_result_finish: { address: '654e28e0086f' } } },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response get_characteristic_result1', function () {
    const responseBinaryString =
      'b 9 2b 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 0 30 3f c 0 0 0 0 0 0 0 b9 a4 d 80 80 00 ' +
      'b 9 2b 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 1 30 3f c 0 0 0 0 0 0 0 b9 a4 d 80 80 0a ' +
      'b 9 2b 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 2 30 3f c 0 0 0 0 0 0 0 b9 a4 d 80 80 84';
    const expectJson = [
      {
        ble: {
          get_characteristic_result: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3000',
            properties: [],
          },
        },
      },
      {
        ble: {
          get_characteristic_result: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3001',
            properties: ['read', 'write'],
          },
        },
      },
      {
        ble: {
          get_characteristic_result: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3002',
            properties: ['write_without_response', 'extended_properties'],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response get_characteristic_result2', function () {
    const responseBinaryString =
      'b 9 2b 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 0 30 3f c 0 0 0 0 0 0 0 b9 a4 d 80 80 00 ' +
      'b 9 2b 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 1 30 3f c 0 0 0 0 0 0 0 b9 a4 d 80 80 00 ' +
      'b 9 2b 0 7 80 78 f6 e5 0 2 0 30 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 2 30 3f c 0 0 0 0 0 0 0 b9 a4 d 80 80 00';
    const expectJson = [
      {
        ble: {
          get_characteristic_result: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3000',
            properties: [],
          },
        },
      },
      {
        ble: {
          get_characteristic_result: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3001',
            properties: [],
          },
        },
      },
      {
        ble: {
          get_characteristic_result: {
            address: 'e5f678800700',
            service_uuid: '3000',
            characteristic_uuid: '3002',
            properties: [],
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response write_characteristic_result', function () {
    const responseBinaryString =
      'b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 b 19 25 0 2 f0 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 f1 ff 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
    const expectJson = [
      {
        ble: {
          peripheral: {
            write_characteristic_result: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              result: 'success',
            },
          },
        },
      },
      {
        ble: {
          peripheral: {
            write_characteristic_result: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              result: 'success',
            },
          },
        },
      },
    ];

    const binaryArray = responseBinaryString
      .split(' ')
      .map(function (val, index) {
        return parseInt(val, 16);
      });
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response get_characteristic_result3', function () {
    const binaryArray = [
      11,
      9,
      43,
      111,
      8,
      224,
      40,
      78,
      101,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      0,
      48,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      209,
      4,
      17,
      128,
      144,
      0,
    ];

    const expectJson = [
      {
        ble: {
          get_characteristic_result: {
            address: '654e28e0086f',
            service_uuid: '3000',
            characteristic_uuid: '3000',
            properties: [],
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response get_characteristic_result4', function () {
    const binaryArray = [
      11,
      9,
      43,
      111,
      8,
      224,
      40,
      78,
      101,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      0,
      48,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      209,
      4,
      17,
      128,
      144,
      0,
      11,
      9,
      43,
      111,
      8,
      224,
      40,
      78,
      101,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      1,
      48,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      209,
      4,
      17,
      128,
      144,
      0,
      11,
      9,
      43,
      111,
      8,
      224,
      40,
      78,
      101,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      2,
      48,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      209,
      4,
      17,
      128,
      144,
      0,
      11,
      9,
      43,
      111,
      8,
      224,
      40,
      78,
      101,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];

    const expectJson = [
      {
        ble: {
          get_characteristic_result: {
            address: '654e28e0086f',
            service_uuid: '3000',
            characteristic_uuid: '3000',
            properties: [],
          },
        },
      },
      {
        ble: {
          get_characteristic_result: {
            address: '654e28e0086f',
            service_uuid: '3000',
            characteristic_uuid: '3001',
            properties: [],
          },
        },
      },
      {
        ble: {
          get_characteristic_result: {
            address: '654e28e0086f',
            service_uuid: '3000',
            characteristic_uuid: '3002',
            properties: [],
          },
        },
      },
      {
        ble: {
          get_characteristic_result_finish: {
            address: '654e28e0086f',
            service_uuid: '3000',
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response get_characteristic_finish', function () {
    const binaryArray = [
      11,
      9,
      43,
      111,
      8,
      224,
      40,
      78,
      101,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];

    const expectJson = [
      {
        ble: {
          get_characteristic_result_finish: {
            address: '654e28e0086f',
            service_uuid: '3000',
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response get_descriptor', function () {
    const requestJson = [
      {
        ble: {
          get_descriptors: {
            address: 'e5f678800700',
            service_uuid: 'FF00',
            characteristic_uuid: 'FF01',
          },
        },
      },
    ];
    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    const binaryArray = [
      11,
      14,
      42,
      0,
      7,
      128,
      120,
      246,
      229,
      0,
      2,
      0,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      1,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];

    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response get_descriptor_result', function () {
    const binaryArray = [
      11,
      14,
      60,
      101,
      30,
      129,
      87,
      138,
      172,
      0,
      16,
      220,
      248,
      85,
      173,
      2,
      197,
      244,
      142,
      58,
      67,
      54,
      15,
      43,
      80,
      211,
      137,
      0,
      16,
      215,
      213,
      187,
      112,
      168,
      163,
      171,
      166,
      216,
      70,
      171,
      35,
      140,
      243,
      178,
      198,
      0,
      2,
      0,
      41,
      98,
      98,
      32,
      55,
      48,
      32,
      97,
      56,
      32,
      97,
      64,
      15,
      17,
      128,
    ];

    const expectJson = [
      {
        ble: {
          get_descriptor_result: {
            address: 'ac8a57811e65',
            service_uuid: '89d3502b0f36433a8ef4c502ad55f8dc',
            characteristic_uuid: 'c6b2f38c23ab46d8a6aba3a870bbd5d7',
            descriptor_uuid: '2900',
          },
        },
      },
    ];

    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response get_descriptor_result_finish', function () {
    const binaryArray = [
      11,
      14,
      60,
      101,
      30,
      129,
      87,
      138,
      172,
      0,
      16,
      220,
      248,
      85,
      173,
      2,
      197,
      244,
      142,
      58,
      67,
      54,
      15,
      43,
      80,
      211,
      137,
      0,
      16,
      215,
      213,
      187,
      112,
      168,
      163,
      171,
      166,
      216,
      70,
      171,
      35,
      140,
      243,
      178,
      198,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];

    const expectJson = [
      {
        ble: {
          get_descriptor_result_finish: {
            address: 'ac8a57811e65',
            service_uuid: '89d3502b0f36433a8ef4c502ad55f8dc',
            characteristic_uuid: 'c6b2f38c23ab46d8a6aba3a870bbd5d7',
          },
        },
      },
    ];

    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request read_descriptor', function () {
    const requestJson = [
      {
        ble: {
          read_descriptor: {
            address: '84edf3b7694f',
            service_uuid: '1801',
            characteristic_uuid: '2a05',
            descriptor_uuid: '2902',
          },
        },
      },
    ];
    const binaryArray = [
      11,
      16,
      60,
      79,
      105,
      183,
      243,
      237,
      132,
      0,
      2,
      1,
      24,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      5,
      42,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      2,
      41,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response read_descriptor_result', function () {
    const binaryArray = [
      11,
      16,
      63,
      79,
      105,
      183,
      243,
      237,
      132,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      2,
      48,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      209,
      4,
      17,
      128,
      32,
      0,
      2,
      0,
      41,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      64,
      15,
      17,
      128,
      0,
      1,
      0,
    ];
    const expectJson = [
      {
        ble: {
          read_descriptor_result: {
            address: '84edf3b7694f',
            service_uuid: '3000',
            characteristic_uuid: '3002',
            descriptor_uuid: '2900',
            data: [1, 0],
            result: 'success',
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request write_descriptor', function () {
    const requestJson = [
      {
        ble: {
          write_descriptor: {
            address: '84edf3b7694f',
            service_uuid: 'd0611e78bbb44591a5f8487910ae4366',
            characteristic_uuid: '8667556c9a374c9184ed54ee27d90049',
            descriptor_uuid: '2900',
            data: [1, 0],
          },
        },
      },
    ];
    const binaryArray = [
      11,
      15,
      63,
      79,
      105,
      183,
      243,
      237,
      132,
      0,
      16,
      102,
      67,
      174,
      16,
      121,
      72,
      248,
      165,
      145,
      69,
      180,
      187,
      120,
      30,
      97,
      208,
      0,
      16,
      73,
      0,
      217,
      39,
      238,
      84,
      237,
      132,
      145,
      76,
      55,
      154,
      108,
      85,
      103,
      134,
      0,
      2,
      0,
      41,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      0,
    ];
    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response write_descriptor_result', function () {
    const binaryArray = [
      11,
      15,
      61,
      79,
      105,
      183,
      243,
      237,
      132,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      2,
      48,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      209,
      4,
      17,
      128,
      32,
      0,
      2,
      0,
      41,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      64,
      15,
      17,
      128,
      0,
    ];
    const expectJson = [
      {
        ble: {
          write_descriptor_result: {
            address: '84edf3b7694f',
            service_uuid: '3000',
            characteristic_uuid: '3002',
            descriptor_uuid: '2900',
            result: 'success',
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request peripheral write_descriptor', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            write_descriptor: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              descriptor_uuid: '2901',
              data: [72, 69, 69, 69, 69, 69],
            },
          },
        },
      },
    ];
    const binaryArray = [
      11,
      29,
      60,
      0,
      2,
      240,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      241,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      1,
      41,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      72,
      69,
      69,
      69,
      69,
      69,
    ];
    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('request peripheral read_descriptor', function () {
    const requestJson = [
      {
        ble: {
          peripheral: {
            read_descriptor: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              descriptor_uuid: '2901',
            },
          },
        },
      },
    ];
    const binaryArray = [
      11,
      30,
      54,
      0,
      2,
      240,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      241,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      1,
      41,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];
    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  it('response peripheral write_descriptor', function () {
    const binaryArray = [
      11,
      29,
      55,
      0,
      2,
      240,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      241,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      1,
      41,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];
    const expectJson = [
      {
        ble: {
          peripheral: {
            write_descriptor_result: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              descriptor_uuid: '2901',
              result: 'success',
            },
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response peripheral read_descriptor', function () {
    const binaryArray = [
      11,
      30,
      64,
      80,
      0,
      2,
      240,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      241,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      1,
      41,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      104,
      101,
      108,
      108,
      111,
      32,
      119,
      114,
      111,
      108,
      100,
      32,
      99,
      104,
      97,
      114,
      97,
      99,
      116,
      101,
      114,
      105,
      115,
      116,
      105,
      99,
    ];
    const expectJson = [
      {
        ble: {
          peripheral: {
            read_descriptor_result: {
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              descriptor_uuid: '2901',
              result: 'success',
              data: [
                104,
                101,
                108,
                108,
                111,
                32,
                119,
                114,
                111,
                108,
                100,
                32,
                99,
                104,
                97,
                114,
                97,
                99,
                116,
                101,
                114,
                105,
                115,
                116,
                105,
                99,
              ],
            },
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response peripheral notify_write_descriptor', function () {
    const binaryArray = [
      11,
      31,
      64,
      69,
      140,
      133,
      144,
      24,
      228,
      5,
      0,
      2,
      240,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      241,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      1,
      41,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      97,
      97,
      97,
      97,
      115,
      101,
      100,
      102,
      97,
    ];
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_write_descriptor: {
              address: '05e41890858c',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              descriptor_uuid: '2901',
              data: [97, 97, 97, 97, 115, 101, 100, 102, 97],
            },
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('response peripheral notify_read_descriptor', function () {
    const binaryArray = [
      11,
      32,
      60,
      140,
      133,
      144,
      24,
      228,
      5,
      0,
      2,
      240,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      241,
      255,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      1,
      41,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];
    const expectJson = [
      {
        ble: {
          peripheral: {
            notify_read_descriptor: {
              address: '05e41890858c',
              service_uuid: 'fff0',
              characteristic_uuid: 'fff1',
              descriptor_uuid: '2901',
            },
          },
        },
      },
    ];
    const binary = new Uint8Array(binaryArray);

    const json = this.obniz.wsCommandManager.binary2Json(binary);

    const isValidCommand = testUtil.isValidCommandResponseJson(json);
    expect(isValidCommand.valid).to.be.true;

    expect(json).to.be.deep.equal(expectJson);
  });

  it('request notify unregister', function () {
    const requestJson = [
      {
        ble: {
          unregister_notify_characteristic: {
            address: 'dc6b4da38352',
            service_uuid: '3000',
            characteristic_uuid: '3000',
          },
        },
      },
    ];
    const binaryArray = [
      11,
      13,
      42,
      82,
      131,
      163,
      77,
      107,
      220,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      2,
      0,
      48,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ];

    expect(requestJson.length).to.be.equal(1);

    const isValidCommand = testUtil.isValidCommandRequestJson(requestJson);
    expect(isValidCommand.valid).to.be.true;

    const compress = this.obniz.wsCommandManager.compress(requestJson[0]);

    expect(binaryArray.length).to.be.above(2);
    const binary = new Uint8Array(binaryArray);

    expect(compress).to.be.deep.equal(binary);
  });

  describe('obnizOS >= 8.0.0 additions', function () {
    const ADDRESS = 'e5f678800700';
    const ADDRESS_BYTES = [0x00, 0x07, 0x80, 0x78, 0xf6, 0xe5];
    const LTK = [...new Array(16).keys()].map((i) => 0xa0 + i);
    // The 18 byte uuid of requests: length (2 bytes, big endian), then the
    // uuid in little endian, padded to 16 bytes.
    const uuid16 = (value) => [
      0,
      2,
      value & 0xff,
      value >> 8,
      ...new Array(14).fill(0),
    ];

    const encode = (ctx, ble) => {
      const request = [{ ble }];
      expect(testUtil.isValidCommandRequestJson(request).valid).to.be.true;
      return Array.from(ctx.obniz.wsCommandManager.compress(request[0]));
    };
    const decode = (ctx, func, payload) => {
      const json = ctx.obniz.wsCommandManager.binary2Json(
        new Uint8Array([11, func, payload.length, ...payload])
      );
      expect(testUtil.isValidCommandResponseJson(json).valid).to.be.true;
      expect(json.length).to.equal(1);
      return json[0].ble;
    };
    // JSON that matches no request schema is not sent.
    const isInvalid = (ctx, ble) => {
      try {
        ctx.obniz.wsCommandManager.compress({ ble });
      } catch (e) {
        return true;
      }
      return false;
    };

    it('scan start with options and device filters', function () {
      // duration is big endian. options: bit0 duplicates, bit1 compact results
      expect(
        encode(this, {
          scan: {
            duration: 10,
            active: false,
            duplicate: false,
            compact: true,
          },
        })
      ).to.deep.equal([11, 4, 6, 0, 0, 0, 10, 0, 2]);
      expect(
        encode(this, { scan: { duration: 0x01020304, duplicate: true } })
      ).to.deep.equal([11, 4, 6, 1, 2, 3, 4, 1, 1]);
      expect(
        encode(this, {
          scan: { duration: 10, active: true, duplicate: true, compact: true },
        })
      ).to.deep.equal([11, 4, 6, 0, 0, 0, 10, 1, 3]);
      expect(
        encode(this, {
          scan: {
            duration: 10,
            active: true,
            duplicate: false,
            compact: true,
            filters: [
              { address: ADDRESS },
              { data: [0x09, 0x6f, 0x62] },
              { data: [0xf0, 0xff] },
            ],
          },
        })
      ).to.deep.equal([
        11,
        4,
        24,
        0,
        0,
        0,
        10,
        1,
        2,
        3,
        // address filter
        0,
        6,
        ...ADDRESS_BYTES,
        // data patterns
        1,
        3,
        0x09,
        0x6f,
        0x62,
        1,
        2,
        0xf0,
        0xff,
      ]);
      // An empty list is sent as no filter.
      expect(
        encode(this, { scan: { duration: 10, compact: true, filters: [] } })
      ).to.deep.equal([11, 4, 7, 0, 0, 0, 10, 1, 2, 0]);
      // The forms obnizOS 8.0.0-beta.7 knows stay as they are.
      expect(encode(this, { scan: { duration: 10 } })).to.deep.equal([
        11,
        4,
        4,
        0,
        0,
        0,
        10,
      ]);
      expect(
        encode(this, { scan: { duration: 10, active: true } })
      ).to.deep.equal([11, 4, 5, 0, 0, 0, 10, 1]);
    });

    it('scan start refuses filters that obnizOS cannot hold', function () {
      const scan = (filters) => ({ scan: { duration: 10, filters } });
      const pattern = (length) => ({ data: new Array(length).fill(1) });
      expect(isInvalid(this, scan(new Array(16).fill(pattern(2))))).to.be.false;
      expect(isInvalid(this, scan(new Array(17).fill(pattern(2))))).to.be.true;
      expect(isInvalid(this, scan([pattern(31)]))).to.be.false;
      expect(isInvalid(this, scan([pattern(32)]))).to.be.true;
      expect(isInvalid(this, scan([pattern(0)]))).to.be.true;
      expect(isInvalid(this, scan([{ data: [256] }]))).to.be.true;
      expect(isInvalid(this, scan([{ address: ADDRESS, data: [1] }]))).to.be
        .true;
      expect(isInvalid(this, scan([{ address: '0011' }]))).to.be.true;
    });

    it('compact scan result', function () {
      // event, address, device type, address type, event type, rssi, length, data
      const advertisement = decode(this, 6, [
        2,
        ...ADDRESS_BYTES,
        2,
        1,
        0,
        0xc4,
        3,
        0x02,
        0x01,
        0x06,
      ]);
      expect(advertisement).to.deep.equal({
        scan_result: {
          address: ADDRESS,
          device_type: 'ble',
          address_type: 'random',
          ble_event_type: 'connectable_advertisemnt',
          rssi: -60,
          adv_data: [2, 1, 6],
          flag: 0,
          scan_resp: [],
        },
      });
      const response = decode(this, 6, [
        2,
        ...ADDRESS_BYTES,
        2,
        0,
        4,
        0xff,
        7,
        0x06,
        0x09,
        0x6f,
        0x62,
        0x6e,
        0x69,
        0x7a,
      ]);
      expect(response.scan_result).to.deep.equal({
        address: ADDRESS,
        device_type: 'ble',
        address_type: 'public',
        ble_event_type: 'scan_response',
        rssi: -1,
        adv_data: [],
        flag: 0,
        scan_resp: [6, 9, 0x6f, 0x62, 0x6e, 0x69, 0x7a],
      });
      // No data, the other address and event types, the longest data.
      const types = [
        [2, 3, 'rpa_public', 'non_connectable_advertising'],
        [3, 1, 'rpa_random', 'connectable_directed_advertisemnt'],
        [0, 2, 'public', 'scannable_advertising'],
      ];
      for (const [addressType, eventType, addressName, eventName] of types) {
        const empty = decode(this, 6, [
          2,
          ...ADDRESS_BYTES,
          2,
          addressType,
          eventType,
          0x80,
          0,
        ]).scan_result;
        expect(empty.address_type).to.equal(addressName);
        expect(empty.ble_event_type).to.equal(eventName);
        expect(empty.rssi).to.equal(-128);
        expect(empty.adv_data).to.deep.equal([]);
        expect(empty.scan_resp).to.deep.equal([]);
      }
      const longest = [...new Array(31).keys()];
      expect(
        decode(this, 6, [2, ...ADDRESS_BYTES, 2, 1, 3, 0, 31, ...longest])
          .scan_result.adv_data
      ).to.deep.equal(longest);
      // Bytes after the announced length are not data.
      expect(
        decode(this, 6, [2, ...ADDRESS_BYTES, 2, 1, 0, 0, 1, 7, 8, 9])
          .scan_result.adv_data
      ).to.deep.equal([7]);
    });

    it('scan start for extended advertisements', function () {
      // options bit2: extended advertisements too, bit3: not on LE 1M,
      // bit4: not on LE Coded
      expect(
        encode(this, {
          scan: {
            duration: 10,
            active: true,
            duplicate: false,
            compact: true,
            extended: true,
          },
        })
      ).to.deep.equal([11, 4, 6, 0, 0, 0, 10, 1, 0x06]);
      expect(
        encode(this, { scan: { duration: 0, extended: true, phy_1m: false } })
      ).to.deep.equal([11, 4, 6, 0, 0, 0, 0, 1, 0x0c]);
      expect(
        encode(this, {
          scan: {
            duration: 0,
            active: false,
            duplicate: true,
            extended: true,
            phy_1m: true,
            phy_coded: false,
          },
        })
      ).to.deep.equal([11, 4, 6, 0, 0, 0, 0, 0, 0x15]);
      expect(
        encode(this, {
          scan: { duration: 10, compact: true, extended: false },
        })
      ).to.deep.equal([11, 4, 6, 0, 0, 0, 10, 1, 0x02]);
      expect(isInvalid(this, { scan: { duration: 10, extended: 1 } })).to.be
        .true;
      expect(isInvalid(this, { scan: { duration: 10, phy_coded: 'no' } })).to.be
        .true;
    });

    it('extended advertisement', function () {
      // event, address, device type, address type, event type 5, rssi,
      // properties, primary PHY, secondary PHY, set id, tx power, length (2), data
      const frame = (properties, phys, sid, txPower, data) => [
        2,
        ...ADDRESS_BYTES,
        2,
        1,
        5,
        0xb0,
        properties,
        ...phys,
        sid,
        txPower,
        data.length & 0xff,
        data.length >> 8,
        ...data,
      ];
      // Payloads of 64 bytes and more have a two byte length.
      const decodeLong = (ctx, payload) => {
        const json = ctx.obniz.wsCommandManager.binary2Json(
          new Uint8Array([
            11,
            6,
            0x40 | (payload.length >> 8),
            payload.length & 0xff,
            ...payload,
          ])
        );
        expect(testUtil.isValidCommandResponseJson(json).valid).to.be.true;
        expect(json.length).to.equal(1);
        return json[0].ble;
      };
      expect(
        decode(this, 6, frame(0x01, [3, 3], 2, 0xf4, [2, 1, 6]))
      ).to.deep.equal({
        scan_result: {
          address: ADDRESS,
          device_type: 'ble',
          address_type: 'random',
          ble_event_type: 'extended_advertising',
          rssi: -80,
          adv_data: [2, 1, 6],
          flag: 0,
          scan_resp: [],
          extended: {
            connectable: true,
            scannable: false,
            directed: false,
            scan_response: false,
            primary_phy: 'coded',
            secondary_phy: 'coded',
            sid: 2,
            tx_power: -12,
          },
        },
      });
      // A scan response, without a set id and without its power, on LE 2M.
      const response = decode(
        this,
        6,
        frame(0x0e, [1, 2], 0xff, 127, [3, 9, 0x6f, 0x62])
      ).scan_result;
      expect(response.adv_data).to.deep.equal([]);
      expect(response.scan_resp).to.deep.equal([3, 9, 0x6f, 0x62]);
      expect(response.extended).to.deep.equal({
        connectable: false,
        scannable: true,
        directed: true,
        scan_response: true,
        primary_phy: '1m',
        secondary_phy: '2m',
        sid: null,
        tx_power: null,
      });
      // No data, as long as a result in the fixed form (86 bytes), the longest.
      for (const size of [0, 68, 1650]) {
        const data = [...new Array(size).keys()].map((i) => (i * 3) & 0xff);
        const result = decodeLong(this, frame(0, [1, 0], 0, 0, data))
          .scan_result;
        expect(result.ble_event_type).to.equal('extended_advertising');
        expect(result.adv_data).to.deep.equal(data);
        expect(result.extended.secondary_phy).to.equal('none');
        expect(result.extended.sid).to.equal(0);
        expect(result.extended.tx_power).to.equal(0);
      }
      // Bytes after the announced length are not data.
      const cut = frame(0, [1, 1], 0, 0, [7, 8, 9]);
      cut[16] = 1;
      expect(decode(this, 6, cut).scan_result.adv_data).to.deep.equal([7]);
    });

    it('connect to a peripheral that may advertise on LE Coded', function () {
      // options bit2: on LE Coded as well, bit3: not on LE 1M
      expect(
        encode(this, {
          connect: {
            address: ADDRESS,
            address_type: 'random',
            phy_coded: true,
          },
        })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 1, 4]);
      expect(
        encode(this, {
          connect: { address: ADDRESS, phy_coded: true, phy_1m: false },
        })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 0, 0x0c]);
      expect(
        encode(this, {
          connect: {
            address: ADDRESS,
            mtu_exchange: false,
            passkey_input: true,
            phy_coded: true,
            phy_1m: true,
          },
        })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 0, 7]);
      expect(
        encode(this, { connect: { address: ADDRESS, phy_coded: false } })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 0, 0]);
    });

    it('connect with options', function () {
      // address, 0: connect, address type, options bit0: no MTU exchange
      expect(
        encode(this, {
          connect: {
            address: ADDRESS,
            address_type: 'random',
            mtu_exchange: false,
          },
        })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 1, 1]);
      expect(
        encode(this, { connect: { address: ADDRESS, mtu_exchange: true } })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 0, 0]);
      expect(
        encode(this, { connect: { address: ADDRESS, address_type: 'random' } })
      ).to.deep.equal([11, 7, 8, ...ADDRESS_BYTES, 0, 1]);
      // options bit1: a passkey can be entered for this peer
      expect(
        encode(this, {
          connect: {
            address: ADDRESS,
            address_type: 'random',
            passkey_input: true,
          },
        })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 1, 2]);
      expect(
        encode(this, {
          connect: {
            address: ADDRESS,
            mtu_exchange: false,
            passkey_input: true,
          },
        })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 0, 3]);
      expect(
        encode(this, {
          connect: {
            address: ADDRESS,
            mtu_exchange: true,
            passkey_input: false,
          },
        })
      ).to.deep.equal([11, 7, 9, ...ADDRESS_BYTES, 0, 0, 0]);
    });

    it('connection status with the MTU', function () {
      expect(decode(this, 7, [...ADDRESS_BYTES, 0, 0x00, 0x01])).to.deep.equal({
        status_update: { address: ADDRESS, status: 'connected', mtu: 256 },
      });
      expect(decode(this, 7, [...ADDRESS_BYTES, 0, 23, 0])).to.deep.equal({
        status_update: { address: ADDRESS, status: 'connected', mtu: 23 },
      });
      // obnizOS 8.0.0-beta.7 and disconnections carry no MTU.
      expect(decode(this, 7, [...ADDRESS_BYTES, 0])).to.deep.equal({
        status_update: { address: ADDRESS, status: 'connected' },
      });
      expect(decode(this, 7, [...ADDRESS_BYTES, 1])).to.deep.equal({
        status_update: { address: ADDRESS, status: 'disconnected' },
      });
      expect(decode(this, 7, [...ADDRESS_BYTES, 1, 0, 0])).to.deep.equal({
        status_update: { address: ADDRESS, status: 'disconnected' },
      });
    });

    it('pairing and passkey', function () {
      expect(encode(this, { pairing: { address: ADDRESS } })).to.deep.equal([
        11,
        46,
        7,
        ...ADDRESS_BYTES,
        0,
      ]);
      expect(
        encode(this, {
          pairing: { address: ADDRESS, io_capability: 'keyboard' },
        })
      ).to.deep.equal([11, 46, 7, ...ADDRESS_BYTES, 1]);
      // 999999 = 0x000f423f, little endian
      expect(
        encode(this, { passkey: { address: ADDRESS, passkey: 999999 } })
      ).to.deep.equal([11, 47, 10, ...ADDRESS_BYTES, 0x3f, 0x42, 0x0f, 0x00]);
      expect(
        encode(this, { passkey: { address: ADDRESS, passkey: 0 } })
      ).to.deep.equal([11, 47, 10, ...ADDRESS_BYTES, 0, 0, 0, 0]);
      expect(
        isInvalid(this, { passkey: { address: ADDRESS, passkey: 1000000 } })
      ).to.be.true;
      expect(
        isInvalid(this, { pairing: { address: ADDRESS, io_capability: 'x' } })
      ).to.be.true;

      // address, status, flags(encrypted, authenticated, bonded), key size
      expect(decode(this, 46, [...ADDRESS_BYTES, 0, 0x07, 16])).to.deep.equal({
        pairing_result: {
          address: ADDRESS,
          result: 'success',
          status: 0,
          encrypted: true,
          authenticated: true,
          bonded: true,
          key_size: 16,
        },
      });
      expect(decode(this, 46, [...ADDRESS_BYTES, 0, 0x01, 7])).to.deep.equal({
        pairing_result: {
          address: ADDRESS,
          result: 'success',
          status: 0,
          encrypted: true,
          authenticated: false,
          bonded: false,
          key_size: 7,
        },
      });
      expect(decode(this, 46, [...ADDRESS_BYTES, 13, 0, 0])).to.deep.equal({
        pairing_result: {
          address: ADDRESS,
          result: 'failed',
          status: 13,
          encrypted: false,
          authenticated: false,
          bonded: false,
          key_size: 0,
        },
      });
      expect(decode(this, 47, [...ADDRESS_BYTES, 1])).to.deep.equal({
        passkey_request: { address: ADDRESS, action: 'input' },
      });
      expect(decode(this, 47, [...ADDRESS_BYTES, 2])).to.deep.equal({
        passkey_request: { address: ADDRESS, action: 'unknown' },
      });
    });

    it('bond get, set and delete', function () {
      expect(
        encode(this, { get_bond: { address: ADDRESS, address_type: 'random' } })
      ).to.deep.equal([11, 48, 7, ...ADDRESS_BYTES, 1]);
      expect(encode(this, { get_bond: { address: ADDRESS } })).to.deep.equal([
        11,
        48,
        7,
        ...ADDRESS_BYTES,
        0,
      ]);
      expect(
        encode(this, {
          delete_bond: { address: ADDRESS, address_type: 'random' },
        })
      ).to.deep.equal([11, 50, 7, ...ADDRESS_BYTES, 1]);
      // address, address type, key size, flags(authenticated, sc), ediv, rand, ltk
      expect(
        encode(this, {
          set_bond: {
            address: ADDRESS,
            address_type: 'random',
            key_size: 7,
            authenticated: true,
            secure_connection: false,
            ediv: 0x1234,
            rand: [1, 2, 3, 4, 5, 6, 7, 8],
            ltk: LTK,
          },
        })
      ).to.deep.equal([
        11,
        49,
        35,
        ...ADDRESS_BYTES,
        1,
        7,
        0x01,
        0x34,
        0x12,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        ...LTK,
      ]);
      // secure connections: neither ediv nor rand
      expect(
        encode(this, {
          set_bond: { address: ADDRESS, secure_connection: true, ltk: LTK },
        })
      ).to.deep.equal([
        11,
        49,
        35,
        ...ADDRESS_BYTES,
        0,
        16,
        0x02,
        0,
        0,
        ...new Array(8).fill(0),
        ...LTK,
      ]);
      expect(
        isInvalid(this, { set_bond: { address: ADDRESS, ltk: LTK.slice(1) } })
      ).to.be.true;
      expect(isInvalid(this, { set_bond: { address: ADDRESS } })).to.be.true;
      expect(
        isInvalid(this, {
          set_bond: { address: ADDRESS, ltk: LTK, key_size: 6 },
        })
      ).to.be.true;
      expect(
        isInvalid(this, { set_bond: { address: ADDRESS, ltk: LTK, rand: [1] } })
      ).to.be.true;

      // address, status, key size, flags, ediv, rand, ltk
      expect(
        decode(this, 48, [
          ...ADDRESS_BYTES,
          0,
          16,
          0x03,
          0x34,
          0x12,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          ...LTK,
        ])
      ).to.deep.equal({
        get_bond_result: {
          address: ADDRESS,
          result: 'success',
          status: 0,
          key_size: 16,
          authenticated: true,
          secure_connection: true,
          ediv: 0x1234,
          rand: [1, 2, 3, 4, 5, 6, 7, 8],
          ltk: LTK,
        },
      });
      expect(decode(this, 48, [...ADDRESS_BYTES, 1])).to.deep.equal({
        get_bond_result: { address: ADDRESS, result: 'failed', status: 1 },
      });
      // A bond without all of its fields is no bond.
      expect(decode(this, 48, [...ADDRESS_BYTES, 0, 16, 0])).to.deep.equal({
        get_bond_result: { address: ADDRESS, result: 'failed', status: 0 },
      });
      expect(decode(this, 49, [...ADDRESS_BYTES, 0])).to.deep.equal({
        set_bond_result: { address: ADDRESS, result: 'success', status: 0 },
      });
      expect(decode(this, 49, [...ADDRESS_BYTES, 3])).to.deep.equal({
        set_bond_result: { address: ADDRESS, result: 'failed', status: 3 },
      });
      expect(decode(this, 50, [...ADDRESS_BYTES, 0])).to.deep.equal({
        delete_bond_result: { address: ADDRESS, result: 'success', status: 0 },
      });
    });

    // The request validator of the tests does not follow the $ref of this
    // schema. compress() validates it with the schemas of the SDK.
    const servicesPayload = (ctx, services) => {
      const manager = ctx.obniz.wsCommandManager;
      const frames = manager.binary2frame(
        manager.compress({ ble: { set_services: services } })
      );
      expect(frames.length).to.equal(1);
      expect(frames[0].module).to.equal(11);
      expect(frames[0].func).to.equal(20);
      return Array.from(frames[0].payload);
    };

    it('set services with descriptors', function () {
      const services = [
        {
          uuid: 'fff0',
          characteristics: [
            {
              uuid: 'fff1',
              properties: ['read', 'notify'],
              data: [7],
              descriptors: [
                { uuid: '2901', permissions: ['read'], data: [0x48, 0x69] },
                {
                  uuid: '2904',
                  permissions: [
                    'read',
                    'read_encrypted',
                    'read_encrypted_mitm',
                    'write',
                    'write_encrypted',
                    'write_encrypted_mitm',
                  ],
                },
              ],
            },
            { uuid: 'fff2', properties: ['write'] },
          ],
        },
        { uuid: 'fff3' },
      ];
      expect(servicesPayload(this, services)).to.deep.equal([
        // 2 services, bit7: descriptors follow every characteristic
        0x82,
        ...uuid16(0xfff0),
        2,
        // uuid, permissions(2), properties, length(2), value
        ...uuid16(0xfff1),
        0x01,
        0,
        0x12,
        1,
        0,
        7,
        // descriptor count, then uuid, permissions, length(2), value
        2,
        ...uuid16(0x2901),
        0x01,
        2,
        0,
        0x48,
        0x69,
        ...uuid16(0x2904),
        0x77,
        0,
        0,
        ...uuid16(0xfff2),
        0x10,
        0,
        0x08,
        0,
        0,
        0,
        ...uuid16(0xfff3),
        0,
      ]);
      // A descriptor is readable and writable unless told otherwise.
      const single = servicesPayload(this, [
        {
          uuid: 'fff0',
          characteristics: [{ uuid: 'fff1', descriptors: [{ uuid: '2901' }] }],
        },
      ]);
      expect(single[0]).to.equal(0x81);
      expect(single.slice(-3)).to.deep.equal([0x11, 0, 0]);
      // A long value keeps its 16 bit little endian length.
      const long = servicesPayload(this, [
        {
          uuid: 'fff0',
          characteristics: [
            {
              uuid: 'fff1',
              descriptors: [{ uuid: '2901', data: new Array(300).fill(5) }],
            },
          ],
        },
      ]);
      expect(long.slice(-302, -300)).to.deep.equal([0x2c, 0x01]);

      // Without descriptors the table is the one obnizOS 8.0.0-beta.7 knows.
      const plain = servicesPayload(this, [
        {
          uuid: 'fff0',
          characteristics: [{ uuid: 'fff1', data: [7], descriptors: [] }],
        },
      ]);
      expect(plain).to.deep.equal([
        1,
        ...uuid16(0xfff0),
        1,
        ...uuid16(0xfff1),
        0x11,
        0,
        0x0a,
        1,
        0,
        7,
      ]);
    });

    it('set services refuses descriptors that obnizOS cannot serve', function () {
      const compress = (descriptors, count = 1) =>
        servicesPayload(this, [
          {
            uuid: 'fff0',
            characteristics: [...new Array(count).keys()].map((i) => ({
              uuid: 'ff1' + i.toString(16),
              properties: ['read', 'notify'],
              descriptors,
            })),
          },
        ]);
      expect(() => compress([{ uuid: '2902' }])).to.throw(/2902/);
      expect(() =>
        compress([{ uuid: '00002902-0000-1000-8000-00805F9B34FB' }])
      ).to.throw(/2902/);
      expect(() =>
        compress([{ uuid: '2901', permissions: ['write_signed'] }])
      ).to.throw(/write_signed/);
      const four = ['2901', '2903', '2904', '2905'].map((uuid) => ({ uuid }));
      expect(compress(four, 4)[0]).to.equal(0x81);
      expect(() => compress(four.concat([{ uuid: '2906' }]), 4)).to.throw(
        /16 descriptors/
      );
    });

    it('names the new commands in a generic command error', function () {
      const names = {
        20: 'set services',
        29: 'write local descriptor',
        30: 'read local descriptor',
        46: 'pairing',
        47: 'passkey',
        48: 'get bond',
        49: 'set bond',
        50: 'delete bond',
      };
      for (const func of Object.keys(names)) {
        const error = decode(this, 0xff, [0, 2, Number(func)]).error;
        expect(error.function_code).to.equal(Number(func));
        expect(error.message).to.equal(
          `obnizOS rejected ble command(${names[func]}) error=2`
        );
      }
    });
  });
});
