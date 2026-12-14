const chai = require('chai');
const expect = chai.expect;
const config = require('../config.js');
const { supportsLua, luaWait, luaCleanup } = require('../lua.js');
const { I2C_CHUNK, sequence, transferWithRetry } = require('../i2c.js');

// Lua writes back-to-back without the obniz.js command gap, so the slave
// (checkBoard) fails more often than obniz.js to obniz.js. Retry more.
const LUA_I2C_RETRY = 5;

let obnizA;
let checkBoard;
let check_io;

// Same as 06-i2c, but the i2c master is Lua on the device under test (obnizA)
// and checkBoard (obniz.js) is the slave. sda = check_io[0], scl = check_io[1].
describe('26-lua-i2c', function () {
  this.timeout(30000 * (config.json.long_timeout || 1));

  before(async function () {
    await config.waitForConenct();
    obnizA = config.obnizA;
    checkBoard = config.checkBoard;
    check_io = config.check_io.filter((io) => io.obniz === 'obnizA');
    if (check_io.length < 2 || !supportsLua(obnizA)) {
      this.skip();
    }
  });

  afterEach(async () => {
    if (checkBoard.i2c0.isUsed()) {
      checkBoard.i2c0.end();
    }
    checkBoard.getIO(check_io[0].board_io).pull(null);
    checkBoard.getIO(check_io[1].board_io).pull(null);
    await checkBoard.pingWait();
    await luaCleanup(
      obnizA,
      check_io.map((io) => io.obniz_io)
    );
  });

  it('1k data', async () => {
    await luaToSlave(1024);
  });

  it('1k data again', async () => {
    await luaToSlave(1024);
  });

  it('short data', async () => {
    await luaToSlave(16);
  });

  it('nack from not existing address', async () => {
    const slave = startSlave();
    await checkBoard.pingWait();
    expect(await luaI2cStart()).to.be.equal('0');
    const ret = await luaWait(
      obnizA,
      'return tostring(i2c.write(0x51, string.char(1, 2, 3)))'
    );
    expect(ret, 'write to 0x51 must fail').to.not.be.equal('0');
    slave.end();
  });

  it('start while started', async () => {
    expect(await luaI2cStart()).to.be.equal('0');
    expect(await luaI2cStart(false)).to.be.equal('3');
  });

  it('stop', async () => {
    expect(await luaI2cStart()).to.be.equal('0');
    const ret = await luaWait(
      obnizA,
      `local a = i2c.stop()
local b = i2c.stop()
return a .. "," .. b`
    );
    expect(ret).to.be.equal('0,1');
  });

  it('start again after stop', async () => {
    expect(await luaI2cStart()).to.be.equal('0');
    expect(await luaWait(obnizA, 'return tostring(i2c.stop())')).to.be.equal(
      '0'
    );
    await luaToSlave(64, false);
  });
});

const luaI2cStart = (stopFirst = true) => {
  return luaWait(
    obnizA,
    `${stopFirst ? 'i2c.stop()\n' : ''}return tostring(i2c.start(${
      check_io[0].obniz_io
    }, ${check_io[1].obniz_io}, 100000))`
  );
};

const startSlave = () => {
  const slave = checkBoard.getFreeI2C();
  slave.start({
    mode: 'slave',
    sda: check_io[0].board_io,
    scl: check_io[1].board_io,
    clock: 100 * 1000,
    slave_address: 0x50,
    pull: '5v',
  });
  return slave;
};

// Lua writes `length` bytes (0, 1, 2, ...) to checkBoard slave 0x50 in
// I2C_CHUNK byte writes. See ../i2c.js for why it is chunked and retried.
const luaToSlave = async (length, stopFirst = true) => {
  const slave = startSlave();
  await checkBoard.pingWait();
  expect(await luaI2cStart(stopFirst)).to.be.equal('0');

  const results = [];
  await transferWithRetry(
    slave,
    sequence(length),
    async () => {
      results.push(
        await luaWait(
          obnizA,
          `local t = {}
for i = 0, ${length - 1} do t[#t + 1] = string.char(i % 256) end
local data = table.concat(t)
for i = 1, #data, ${I2C_CHUNK} do
  local r = i2c.write(0x50, data:sub(i, i + ${I2C_CHUNK - 1}))
  if r ~= 0 then return "error " .. r .. " at " .. i end
end
return "0"`
        )
      );
    },
    'lua i2c',
    LUA_I2C_RETRY
  );
  // the last (successful) attempt must report no error from i2c.write
  expect(results[results.length - 1], 'i2c.write result').to.be.equal('0');
  slave.end();
};
