const chai = require('chai');
const expect = chai.expect;
const config = require('../config.js');
const { supportsLua, luaWait, luaCleanup } = require('../lua.js');

let obnizA;
let checkBoard;
let check_io;

// Same as 01-io-pull, but the pull resistor is set on the device under test
// (obnizA) by Lua io.pull and the voltage is measured by checkBoard.
describe('21-lua-io-pull', function () {
  this.timeout(30000 * (config.json.long_timeout || 1));

  before(async function () {
    await config.waitForConenct();
    obnizA = config.obnizA;
    checkBoard = config.checkBoard;
    check_io = config.check_io.filter(
      (io) =>
        io.obniz === 'obnizA' &&
        io.mode.some((mode) => mode === 'digitalWrite') &&
        io.mode.some((mode) => mode === 'analogRead')
    );
    if (check_io.length === 0 || !supportsLua(obnizA)) {
      this.skip();
    }
  });

  afterEach(async () => {
    await luaCleanup(
      obnizA,
      check_io.map((io) => io.obniz_io)
    );
  });

  it('pulldown', async () => {
    for (const io of [check_io[0], check_io[check_io.length - 1]]) {
      await luaPullInRangeWait(io, '0v', [0.0, 0.5]);
    }
  });

  it('pullup', async () => {
    for (const io of [check_io[0], check_io[check_io.length - 1]]) {
      await luaPullInRangeWait(io, '3v', [2.4, 3.4]);
    }
  });

  it('pullup 5v', async function () {
    if (obnizA.hw !== 'obnizb1' && obnizA.hw !== 'obnizb2') {
      this.skip();
    }
    // checkBoard input loads the 5v pull-up (about 4.1V, same as obniz.js
    // pull('5v')). It must be clearly above the 3v pull-up (about 2.9V).
    for (const io of [check_io[0], check_io[check_io.length - 1]]) {
      await luaPullInRangeWait(io, '5v', [3.8, 5.5]);
    }
  });

  it('pulldown after pullup', async () => {
    const io = check_io[0];
    await luaPullInRangeWait(io, '3v', [2.4, 3.4]);
    await luaPullInRangeWait(io, '0v', [0.0, 0.5]);
  });
});

const luaPullInRangeWait = async (io, pull, range) => {
  checkBoard.getIO(io.board_io).end();
  checkBoard.getIO(io.board_io).input();
  checkBoard.getIO(io.board_io).pull(null);
  await checkBoard.pingWait();
  await luaWait(
    obnizA,
    `io.input(${io.obniz_io})
io.pull(${io.obniz_io}, "${pull}")
os.wait(50)
return "ok"`
  );
  const voltage = await checkBoard.getAD(io.board_io).getWait();
  expect(
    voltage,
    `expected lua pull ${pull} io${io.obniz_io} -> io${io.board_io} ${voltage} is ${range[0]} ~ ${range[1]}`
  ).to.be.within(range[0], range[1]);
};
