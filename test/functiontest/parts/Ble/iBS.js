const expect = require('chai').expect;
const testUtil = require('../../testUtil.js');

describe('iBS beacon formats', function () {
  const models = {
    iBS03ADA: 0x26,
    iBS03ADD: 0x25,
    iBS03ADV: 0x24,
    iBS03F: 0x1b,
    iBS03H: 0x10,
    iBS05T: 0x32,
    iBS08ADA: 0x53,
    iBS08ADD: 0x52,
    iBS08ADV: 0x51,
    iBS08F: 0x4d,
    iBS08P: 0x4b,
    iBS08Q: 0x4e,
    iBS08T: 0x45,
    iBS08TP: 0x49,
    iBS09: 0x54,
    iBS09IR: 0x47,
    iBS09PIR: 0x44,
    iBS09R: 0x42,
  };
  for (const [name, subtype] of Object.entries(models)) {
    it(`identifies and decodes ${name}`, function () {
      const long = /^iBS0[89]/.test(name);
      const company = name.startsWith('iBS03') ? [0x0d, 0] : [0x2c, 8];
      const data = [
        ...company,
        long ? 0x88 : 0x83,
        0xbc,
        0x2c,
        1,
        1,
        0x29,
        0x09,
        0xc2,
        1,
        0x34,
        0x12,
      ];
      if (long) data.push(...Array(8).fill(0));
      data.push(subtype, 0, 0, 0);
      const peer = { address: '0123456789ab', manufacturerSpecificData: data };
      const part = (id) => testUtil.Obniz.getPartsClass(id);
      const matches = Object.keys(models).filter(
        (id) => part(id).getDeviceMode(peer) === 'Beacon'
      );
      expect(matches).to.deep.equal([name]);
      const decoded = new (part(name))(peer, 'Beacon').getData();
      expect(decoded.battery).to.equal(3);
      if (name === 'iBS08T') {
        expect(decoded.temperature).to.equal(23.45);
        expect(decoded.humidity).to.equal(45);
        expect(decoded.illuminance).to.equal(0x1234);
      }
      if (name === 'iBS03H') {
        // This model shares the original iBS03 advertisement format.
        data[6] |= 0x02;
        const auto = testUtil.Obniz.getBleParts({
          address: peer.address,
          manufacturerSpecificData: data,
          localName: null,
          advertisementServiceUuids: () => [],
          manufacturerSpecificDataInScanResponse: null,
          serviceData: null,
        });
        expect(auto).to.be.instanceOf(part('iBS03'));
        expect(auto.getData().moving).to.equal(true);
      }
      data.pop();
      expect(part(name).getDeviceMode(peer)).to.equal(null);
    });
  }
});
