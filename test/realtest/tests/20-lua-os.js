const chai = require('chai');
const expect = chai.expect;
const config = require('../config.js');
const { supportsLua, luaWait } = require('../lua.js');

let obnizA;

describe('20-lua-os', function () {
  this.timeout(20000 * (config.json.long_timeout || 1));

  before(async function () {
    await config.waitForConenct();
    obnizA = config.obnizA;
    if (!supportsLua(obnizA)) {
      this.skip();
    }
  });

  it('return value', async () => {
    const ret = await luaWait(obnizA, 'return "hello from lua"');
    expect(ret).to.be.equal('hello from lua');
  });

  it('globals are kept between calls', async () => {
    await luaWait(obnizA, 'REALTEST_VALUE = 1234\nreturn "ok"');
    const ret = await luaWait(obnizA, 'return tostring(REALTEST_VALUE)');
    expect(ret).to.be.equal('1234');
  });

  it('error is rejected', async () => {
    let error;
    try {
      await luaWait(obnizA, 'error("realtest error")');
    } catch (e) {
      error = e;
    }
    expect(error, 'callWait must be rejected').to.not.be.undefined;
    expect(error.message).to.include('realtest error');
  });

  it('os.getVersion / os.getHW', async () => {
    const ver = await luaWait(obnizA, 'return os.getVersion()');
    expect(ver).to.be.equal(obnizA.firmware_ver);
    const hw = await luaWait(obnizA, 'return os.getHW()');
    expect(hw).to.be.equal(obnizA.hw);
  });

  it('os.wait / os.getTick', async () => {
    const elapsed = await luaWait(
      obnizA,
      'local s = os.getTick()\nos.wait(200)\nreturn tostring(os.getTick() - s)'
    );
    expect(Number(elapsed)).to.be.within(190, 400);
  });

  it('os.getHeap', async () => {
    const ret = await luaWait(
      obnizA,
      'local free, min, largest = os.getHeap()\nreturn free .. "," .. min .. "," .. largest'
    );
    const [free, min, largest] = ret.split(',').map(Number);
    expect(free).to.be.above(0);
    expect(min).to.be.within(1, free);
    expect(largest).to.be.within(1, free);
  });
});
