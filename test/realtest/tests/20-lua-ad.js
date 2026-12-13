const chai = require('chai');
const expect = chai.expect;
const config = require('../config.js');
const { supportsLua, luaWait, luaCleanup } = require('../lua.js');

let obnizA;
let checkBoard;
let check_output_io;
let check_input_io;

// Same as 00-ad, but the device under test (obnizA) uses Lua io / ad.
describe('20-lua-ad', function () {
  this.timeout(30000 * (config.json.long_timeout || 1));

  before(async function () {
    await config.waitForConenct();
    obnizA = config.obnizA;
    checkBoard = config.checkBoard;
    check_output_io = config.check_io.filter(
      (io) =>
        io.obniz === 'obnizA' && io.mode.some((mode) => mode === 'digitalWrite')
    );
    check_input_io = config.check_io.filter(
      (io) =>
        io.obniz === 'obnizA' && io.mode.some((mode) => mode === 'analogRead')
    );
    if (check_output_io.length === 0 || !supportsLua(obnizA)) {
      this.skip();
    }
  });

  after(async () => {
    if (obnizA && supportsLua(obnizA)) {
      await luaCleanup(
        obnizA,
        config.check_io
          .filter((io) => io.obniz === 'obnizA')
          .map((io) => io.obniz_io)
      );
    }
  });

  it('checkBoard -> lua ad.get detect low', async () => {
    for (const io of check_input_io) {
      await boardToLuaAdWait(io, false, [0.0, 0.5]);
    }
  });

  it('checkBoard -> lua ad.get detect high', async () => {
    for (const io of check_input_io) {
      await boardToLuaAdWait(io, true, [2.5, 3.5]);
    }
  });

  it('checkBoard <- lua io.output low', async () => {
    for (const io of check_output_io) {
      await luaToBoardAdWait(io, false, [0.0, 0.5]);
    }
  });

  it('checkBoard <- lua io.output high', async () => {
    for (const io of check_output_io) {
      await luaToBoardAdWait(io, true, [2.5, 3.5]);
    }
  });
});

const boardToLuaAdWait = async (io, val, range) => {
  checkBoard.getIO(io.board_io).end();
  checkBoard.getIO(io.board_io).drive('3v');
  checkBoard.getIO(io.board_io).output(val);
  await checkBoard.pingWait();
  const voltage = Number(
    await luaWait(obnizA, `return tostring(ad.get(${io.obniz_io}))`)
  );
  expect(
    voltage,
    `expected io${io.board_io} -> lua io${io.obniz_io} ${voltage} is ${range[0]} ~ ${range[1]}`
  ).to.be.within(range[0], range[1]);
  checkBoard.getIO(io.board_io).end();
};

const luaToBoardAdWait = async (io, val, range) => {
  await luaWait(
    obnizA,
    `io.drive(${io.obniz_io}, "3v")
io.output(${io.obniz_io}, ${val})
return "ok"`
  );
  const voltage = await checkBoard.getAD(io.board_io).getWait();
  expect(
    voltage,
    `expected lua io${io.obniz_io} -> io${io.board_io} ${voltage} is ${range[0]} ~ ${range[1]}`
  ).to.be.within(range[0], range[1]);
  await luaWait(obnizA, `io.input(${io.obniz_io})\nreturn "ok"`);
};
