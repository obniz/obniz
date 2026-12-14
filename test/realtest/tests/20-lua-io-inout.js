const chai = require('chai');
const expect = chai.expect;
const config = require('../config.js');
const { supportsLua, luaWait, luaCleanup } = require('../lua.js');

let obnizA;
let checkBoard;
let check_io;
let check_read;

// Same as 00-io-inout, but the device under test (obnizA) uses Lua io.
describe('20-lua-io-inout', function () {
  this.timeout(30000 * (config.json.long_timeout || 1));

  before(async function () {
    await config.waitForConenct();
    obnizA = config.obnizA;
    checkBoard = config.checkBoard;
    check_io = config.check_io.filter(
      (io) =>
        io.obniz === 'obnizA' && io.mode.some((mode) => mode === 'digitalWrite')
    );
    check_read = config.check_io.filter(
      (io) =>
        io.obniz === 'obnizA' && io.mode.some((mode) => mode === 'digitalRead')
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
    for (const io of check_io) {
      checkBoard.getIO(io.board_io).pull(null);
      checkBoard.getIO(io.board_io).end();
    }
    await checkBoard.pingWait();
  });

  it('checkBoard -> lua io.input low', async () => {
    for (const io of check_io) {
      await boardToLuaWait(io, false);
    }
  });

  it('checkBoard -> lua io.input high', async () => {
    for (const io of check_io) {
      await boardToLuaWait(io, true);
    }
  });

  it('checkBoard <- lua io.output low', async () => {
    for (const io of check_read) {
      await luaToBoardWait(io, false);
    }
  });

  it('checkBoard <- lua io.output high', async () => {
    for (const io of check_read) {
      await luaToBoardWait(io, true);
    }
  });

  it('lua io.input with pull up3 / pull down', async () => {
    const ios = [check_io[0], check_io[check_io.length - 1]];
    for (const pull of ['3v', '0v']) {
      for (const io of ios) {
        await luaWait(
          obnizA,
          `io.pull(${io.obniz_io}, "${pull}")\nreturn "ok"`
        );
        await boardToLuaWait(io, false);
        await boardToLuaWait(io, true);
      }
    }
  });

  it('lua open-drain low is low (checkBoard pullup3)', async () => {
    for (const io of [check_io[0], check_io[check_io.length - 1]]) {
      await luaOpenDrainWait(io, false, false);
    }
  });

  it('lua open-drain high is high (checkBoard pullup3)', async () => {
    for (const io of [check_io[0], check_io[check_io.length - 1]]) {
      await luaOpenDrainWait(io, true, true);
    }
  });

  it('lua io.drive 5v high', async function () {
    if (!isObnizBoard()) {
      this.skip();
    }
    for (const io of [check_io[0], check_io[check_io.length - 1]]) {
      await luaWait(
        obnizA,
        `io.drive(${io.obniz_io}, "5v")
io.output(${io.obniz_io}, true)
return "ok"`
      );
      checkBoard.getIO(io.board_io).end();
      const voltage = await checkBoard.getAD(io.board_io).getWait();
      expect(
        voltage,
        `expected lua io${io.obniz_io} 5v -> io${io.board_io} ${voltage}`
      ).to.be.within(4.5, 5.5);
    }
  });

  it('lua io.retain blocks obniz.js io', async () => {
    const io = check_io[0];
    // Lua holds the io low and reserves it. obniz.js output must not reach the pin.
    await luaWait(
      obnizA,
      `io.drive(${io.obniz_io}, "3v")
io.output(${io.obniz_io}, false)
io.retain(${io.obniz_io}, true)
return "ok"`
    );
    obnizA.getIO(io.obniz_io).output(true);
    await obnizA.pingWait();
    let val = await checkBoard.getIO(io.board_io).inputWait();
    expect(val, 'retained io must not be changed by obniz.js').to.be.equal(
      false
    );

    // After releasing, obniz.js can use it again.
    await luaWait(obnizA, `io.retain(${io.obniz_io}, false)\nreturn "ok"`);
    obnizA.getIO(io.obniz_io).drive('3v');
    obnizA.getIO(io.obniz_io).output(true);
    await obnizA.pingWait();
    val = await checkBoard.getIO(io.board_io).inputWait();
    expect(val, 'released io must be changed by obniz.js').to.be.equal(true);
    obnizA.getIO(io.obniz_io).end();
  });
});

const isObnizBoard = () => {
  return obnizA.hw === 'obnizb1' || obnizA.hw === 'obnizb2';
};

const boardToLuaWait = async (io, val) => {
  checkBoard.getIO(io.board_io).drive('3v');
  checkBoard.getIO(io.board_io).output(val);
  await checkBoard.pingWait();
  const ret = await luaWait(
    obnizA,
    `return tostring(io.input(${io.obniz_io}))`
  );
  expect(
    ret,
    `expected io${io.board_io} -> lua io${io.obniz_io} ${ret} is must be ${val}`
  ).to.be.equal(String(val));
  checkBoard.getIO(io.board_io).end();
};

const luaToBoardWait = async (io, val) => {
  await luaWait(
    obnizA,
    `io.pull(${io.obniz_io}, "float")
io.drive(${io.obniz_io}, "3v")
io.output(${io.obniz_io}, ${val})
return "ok"`
  );
  const ret = await checkBoard.getIO(io.board_io).inputWait();
  expect(
    ret,
    `expected lua io${io.obniz_io} -> io${io.board_io} ${ret} is must be ${val}`
  ).to.be.equal(val);
  await luaWait(obnizA, `io.input(${io.obniz_io})\nreturn "ok"`);
};

const luaOpenDrainWait = async (io, val, mustbe) => {
  checkBoard.getIO(io.board_io).end();
  checkBoard.getIO(io.board_io).pull('3v');
  await checkBoard.pingWait();
  await luaWait(
    obnizA,
    `io.drive(${io.obniz_io}, "open-drain")
io.output(${io.obniz_io}, ${val})
return "ok"`
  );
  const ret = await checkBoard.getIO(io.board_io).inputWait();
  expect(
    ret,
    `expected lua open-drain io${io.obniz_io} ${val} -> io${io.board_io} ${ret} is must be ${mustbe}`
  ).to.be.equal(mustbe);
  checkBoard.getIO(io.board_io).pull(null);
};
