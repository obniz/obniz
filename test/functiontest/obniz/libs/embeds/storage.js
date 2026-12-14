const chai = require('chai');
const expect = chai.expect;

const testUtil = require('../../../testUtil.js');

describe('obniz.libs.storage', function () {
  // Helpers live inside describe: the browser run starts the file here.
  const setup = (obj, hw, firmware) =>
    testUtil.setupObnizWait(obj, null, { __hw: hw, __firmware_ver: firmware });
  const lua = 'return 1';
  const luaBytes = lua.split('').map((c) => c.charCodeAt(0));

  afterEach(async function () {
    await testUtil.releaseObnizWait(this);
  });

  // obnizOS 8 keeps files in the flash that held the factory app.
  for (const hw of ['obnizb1', 'obnizb2', 'esp32w', 'esp32p']) {
    it(`${hw}: save and read on obnizOS 8`, async function () {
      await setup(this, hw, '8.0.0-beta.7');
      this.obniz.storage.save('cfg.txt', [1, 2, 3]);
      expect(this.obniz).send([
        { storage: { save: { fileName: 'cfg.txt', data: [1, 2, 3] } } },
      ]);
      const read = this.obniz.storage.readWait('cfg.txt');
      expect(this.obniz).send([{ storage: { read: { fileName: 'cfg.txt' } } }]);
      testUtil.receiveJson(this.obniz, [{ storage: { read: [1, 2, 3] } }]);
      expect(await read).to.deep.equal([1, 2, 3]);
      expect(this.obniz).to.be.finished;
    });

    it(`${hw}: asks for obnizOS 8 on older firmware`, async function () {
      await setup(this, hw, '7.1.0');
      const message = 'Please update obniz firmware >= 8.0.0';
      expect(() => this.obniz.storage.save('cfg.txt', [1])).to.throw(message);
      expect(() => this.obniz.storage.savePluginLua(lua)).to.throw(message);
      let error;
      await this.obniz.storage.readWait('cfg.txt').catch((e) => (error = e));
      expect(error && error.message).to.equal(message);
      expect(this.obniz).to.be.finished;
    });
  }

  it('unknown hardware uses the esp32w definition', async function () {
    await setup(this, 'iotbank_usb_gw', '8.0.0');
    this.obniz.storage.savePluginLua(lua);
    expect(this.obniz).send([
      {
        storage: {
          save: { fileName: 'plua', data: luaBytes },
        },
      },
    ]);
    expect(this.obniz).to.be.finished;
  });

  it('boards with their own storage partition keep the old limits', async function () {
    await setup(this, 'iekilo1', '7.1.0');
    this.obniz.storage.savePluginLua(lua);
    expect(this.obniz).send([
      {
        storage: {
          save: { fileName: 'plua', data: luaBytes },
        },
      },
    ]);
    expect(this.obniz).to.be.finished;
  });

  it('plugin Lua still needs obnizOS 7 there', async function () {
    await setup(this, 'iekilo1', '6.0.0');
    expect(() => this.obniz.storage.savePluginLua(lua)).to.throw(
      'Please update obniz firmware >= 7.0.0'
    );
    this.obniz.storage.save('cfg.txt', [1]);
    expect(this.obniz).send([
      { storage: { save: { fileName: 'cfg.txt', data: [1] } } },
    ]);
    expect(this.obniz).to.be.finished;
  });
});
