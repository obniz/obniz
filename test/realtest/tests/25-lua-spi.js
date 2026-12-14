const chai = require('chai');
const expect = chai.expect;
const config = require('../config.js');
const { supportsLua, luaWait, luaCleanup } = require('../lua.js');

let obnizA;
let checkBoard;
let check_io;

// Same as 05-spi, but the spi master is Lua on the device under test (obnizA).
// clk = check_io[0], mosi = check_io[1], miso = check_io[2].
// checkBoard drives miso low/high and Lua checks the received bytes.
describe('25-lua-spi', function () {
  this.timeout(30000 * (config.json.long_timeout || 1));

  before(async function () {
    await config.waitForConenct();
    obnizA = config.obnizA;
    checkBoard = config.checkBoard;
    check_io = config.check_io.filter(
      (io) =>
        io.obniz === 'obnizA' && io.mode.some((mode) => mode === 'digitalWrite')
    );
    if (check_io.length < 3 || !supportsLua(obnizA)) {
      this.skip();
    }
  });

  afterEach(async () => {
    await luaCleanup(
      obnizA,
      check_io.map((io) => io.obniz_io)
    );
    checkBoard.getIO(check_io[2].board_io).end();
    await checkBoard.pingWait();
  });

  it('send-receive', async () => {
    expect(await luaSpiStart(1 * 1000 * 1000)).to.be.equal('0');
    await setMiso(false);
    expect(await luaSpiWriteCheck(32, 0)).to.be.equal('match');
    await setMiso(true);
    expect(await luaSpiWriteCheck(32, 255)).to.be.equal('match');
  });

  it('send-receive 26Mhz@3v', async () => {
    expect(await luaSpiStart(26 * 1000 * 1000)).to.be.equal('0');
    await setMiso(false);
    expect(await luaSpiWriteCheck(1024, 0)).to.be.equal('match');
    await setMiso(true);
    expect(await luaSpiWriteCheck(32, 255)).to.be.equal('match');
  });

  it('start while started', async () => {
    expect(await luaSpiStart(1 * 1000 * 1000)).to.be.equal('0');
    expect(await luaSpiStart(1 * 1000 * 1000, false)).to.be.equal('3');
  });

  it('stop', async () => {
    expect(await luaSpiStart(1 * 1000 * 1000)).to.be.equal('0');
    const ret = await luaWait(
      obnizA,
      `local a = spi.stop()
local used = spi.isUsed()
local b = spi.stop()
return a .. "," .. tostring(used) .. "," .. b`
    );
    expect(ret).to.be.equal('0,false,1');
  });

  it('start again after stop', async () => {
    expect(await luaSpiStart(1 * 1000 * 1000)).to.be.equal('0');
    expect(await luaWait(obnizA, 'return tostring(spi.stop())')).to.be.equal(
      '0'
    );
    expect(await luaSpiStart(1 * 1000 * 1000, false)).to.be.equal('0');
    await setMiso(true);
    expect(await luaSpiWriteCheck(32, 255)).to.be.equal('match');
    await setMiso(false);
    expect(await luaSpiWriteCheck(32, 0)).to.be.equal('match');
  });

  it('io can be used after lua stop', async () => {
    expect(await luaSpiStart(1 * 1000 * 1000)).to.be.equal('0');
    await luaWait(obnizA, 'spi.stop()\nreturn "ok"');
    // clk/mosi/miso must be released: drive them from obniz.js on obnizA.
    for (const io of check_io.slice(0, 3)) {
      for (const val of [true, false]) {
        obnizA.getIO(io.obniz_io).drive('3v');
        obnizA.getIO(io.obniz_io).output(val);
        await obnizA.pingWait();
        const read = await checkBoard.getIO(io.board_io).inputWait();
        expect(read, `obnizA io${io.obniz_io} -> io${io.board_io}`).to.be.equal(
          val
        );
      }
      obnizA.getIO(io.obniz_io).end();
    }
    await obnizA.pingWait();
  });
});

// spi.start(mosi, miso, clk, cs, frequency). cs is not used.
const luaSpiStart = (frequency, stopFirst = true) => {
  return luaWait(
    obnizA,
    `${stopFirst ? 'spi.stop()\n' : ''}return tostring(spi.start(${
      check_io[1].obniz_io
    }, ${check_io[2].obniz_io}, ${check_io[0].obniz_io}, nil, ${frequency}))`
  );
};

// Write `length` bytes of 0xcc and check every received byte is `expected`.
const luaSpiWriteCheck = (length, expected) => {
  return luaWait(
    obnizA,
    `local r = spi.write(string.rep(string.char(0xcc), ${length}))
if r == nil then return "write failed" end
if #r ~= ${length} then return "length " .. #r end
for i = 1, #r do
  if r:byte(i) ~= ${expected} then
    return "mismatch at " .. i .. " value " .. r:byte(i)
  end
end
return "match"`
  );
};

const setMiso = async (val) => {
  checkBoard.getIO(check_io[2].board_io).drive('3v');
  checkBoard.getIO(check_io[2].board_io).output(val);
  await checkBoard.pingWait();
};
