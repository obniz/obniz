const chai = require('chai');
const expect = chai.expect;
const config = require('../config.js');
const {
  supportsLua,
  luaWait,
  luaCleanup,
  luaBytes,
  wait,
} = require('../lua.js');

let obnizA;
let checkBoard;
let check_io;

// Same as 04-uart / 04-uart-exchange, but the device under test (obnizA)
// uses Lua uart. tx/rx wiring is the same as 04-uart.
//   lua(obnizA)   tx = check_io[1], rx = check_io[0]
//   checkBoard    tx = check_io[0], rx = check_io[1]

// Lua helper: receive until `expected` arrives (or timeout) and report.
const LUA_RECV_UNTIL = `
local function recvUntil(expected, timeout_ms)
  local got = {}
  local start = os.getTick()
  while os.getTick() - start < timeout_ms do
    local s = uart.recv(1024)
    if s and #s > 0 then
      got[#got + 1] = s
      if table.concat(got):find(expected, 1, true) then
        return "match"
      end
    else
      os.wait(5)
    end
  end
  local all = table.concat(got)
  return "mismatch received=" .. #all
end
`;

// Lua expression of 4096 bytes binary (0, 1, ... 255, 0, 1, ...)
const LUA_BINARY_4096 =
  '(function() local t = {} for i = 0, 4095 do t[#t + 1] = string.char(i % 256) end return table.concat(t) end)()';

describe('24-lua-uart', function () {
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
    // End obniz.js uarts first. Lua holds a uart channel and obniz.js uart
    // numbers are shifted while it is held.
    for (const uart of [obnizA.uart0, obnizA.uart1]) {
      if (uart && uart.isUsed()) {
        uart.end();
      }
    }
    for (const uart of [checkBoard.uart0, checkBoard.uart1]) {
      if (uart && uart.isUsed()) {
        uart.end();
      }
    }
    await Promise.all([checkBoard.pingWait(), obnizA.pingWait()]);
    await luaCleanup(
      obnizA,
      check_io.map((io) => io.obniz_io)
    );
  });

  it('start / isUsed', async () => {
    const ret = await luaWait(
      obnizA,
      `local before = uart.isUsed()
uart.start(${check_io[1].obniz_io}, ${check_io[0].obniz_io}, 115200)
return tostring(before) .. "," .. tostring(uart.isUsed())`
    );
    expect(ret).to.be.equal('false,true');
  });

  it('checkBoard -> lua short string', async () => {
    const text = Buffer.from('HelloWorld');
    await checkBoardToLua(text, luaBytes([...text]), 115200);
  });

  it('checkBoard -> lua short utf8', async () => {
    const text = Buffer.from('\u3053\u3093\u306b\u3061\u306f', 'utf8');
    await checkBoardToLua(text, luaBytes([...text]), 115200);
  });

  it('checkBoard -> lua long string 9600', async () => {
    await checkBoardToLua(
      Buffer.from('a'.repeat(4096)),
      'string.rep("a", 4096)',
      9600
    );
  });

  it('checkBoard -> lua long string 115200', async () => {
    await checkBoardToLua(
      Buffer.from('a'.repeat(4096)),
      'string.rep("a", 4096)',
      115200
    );
  });

  it('checkBoard -> lua long binary 115200', async () => {
    const data = [];
    for (let i = 0; i < 4096; i++) {
      data.push(i % 256);
    }
    await checkBoardToLua(Buffer.from(data), LUA_BINARY_4096, 115200);
  });

  it('lua -> checkBoard short string', async () => {
    await luaToCheckBoard(
      `${luaBytes([...Buffer.from('HelloWorld')])}`,
      Buffer.from('HelloWorld'),
      115200
    );
  });

  it('lua -> checkBoard short utf8', async () => {
    const text = Buffer.from('\u3053\u3093\u306b\u3061\u306f', 'utf8');
    await luaToCheckBoard(`${luaBytes([...text])}`, text, 115200);
  });

  it('lua -> checkBoard long string 9600', async () => {
    await luaToCheckBoard(
      'string.rep("a", 4096)',
      Buffer.from('a'.repeat(4096)),
      9600
    );
  });

  it('lua -> checkBoard long string 115200', async () => {
    await luaToCheckBoard(
      'string.rep("a", 4096)',
      Buffer.from('a'.repeat(4096)),
      115200
    );
  });

  it('lua -> checkBoard long binary 115200', async () => {
    const data = [];
    for (let i = 0; i < 4096; i++) {
      data.push(i % 256);
    }
    await luaToCheckBoard(LUA_BINARY_4096, Buffer.from(data), 115200);
  });

  it('stop', async () => {
    const ret = await luaWait(
      obnizA,
      `uart.start(${check_io[1].obniz_io}, ${check_io[0].obniz_io}, 115200)
local a = uart.stop()
local used = uart.isUsed()
local b = uart.stop()
return a .. "," .. tostring(used) .. "," .. b`
    );
    expect(ret).to.be.equal('0,false,1');
  });

  it('start again after stop', async () => {
    await luaWait(
      obnizA,
      `uart.start(${check_io[1].obniz_io}, ${check_io[0].obniz_io}, 115200)
uart.stop()
return "ok"`
    );
    const text = Buffer.from('AgainAfterStop');
    await checkBoardToLua(text, luaBytes([...text]), 115200);
    await luaToCheckBoard(
      `${luaBytes([...Buffer.from('AgainAfterStop')])}`,
      Buffer.from('AgainAfterStop'),
      115200
    );
  });

  it('obniz.js uart can use same io after lua stop', async () => {
    await luaWait(
      obnizA,
      `uart.start(${check_io[1].obniz_io}, ${check_io[0].obniz_io}, 115200)
uart.stop()
return "ok"`
    );
    const receiver = obnizA.getFreeUart();
    receiver.start({ tx: check_io[1].obniz_io, rx: check_io[0].obniz_io });
    await obnizA.pingWait();
    const sender = checkBoard.getFreeUart();
    sender.start({ tx: check_io[0].board_io, rx: check_io[1].board_io });
    await checkBoard.pingWait();

    const text = 'HelloFromJsAfterLua';
    sender.send(' ');
    await checkBoard.pingWait();
    sender.send(text);
    let received = '';
    const ok = await untilWait(() => {
      if (receiver.isDataExists()) {
        received += receiver.readText();
      }
      return received.indexOf(text) >= 0;
    }, 5000);
    expect(ok, `received ${JSON.stringify(received)}`).to.be.true;
    receiver.end();
    sender.end();
  });

  it('lua uart and obniz.js uart at same time', async () => {
    if (check_io.length < 4) {
      return;
    }
    // lua: io1/io0, obniz.js on obnizA: io3/io2
    await luaWait(
      obnizA,
      `uart.start(${check_io[1].obniz_io}, ${check_io[0].obniz_io}, 115200)
return "ok"`
    );
    const jsUart = obnizA.getFreeUart();
    jsUart.start({ tx: check_io[3].obniz_io, rx: check_io[2].obniz_io });
    await obnizA.pingWait();
    const peerForLua = checkBoard.getFreeUart();
    peerForLua.start({ tx: check_io[0].board_io, rx: check_io[1].board_io });
    const peerForJs = checkBoard.getFreeUart();
    if (!peerForJs) {
      jsUart.end();
      return;
    }
    peerForJs.start({ tx: check_io[2].board_io, rx: check_io[3].board_io });
    await checkBoard.pingWait();

    const luaText = 'ToLuaWhileJsUsesUart';
    const jsText = 'ToJsWhileLuaUsesUart';
    const luaRecv = luaWait(
      obnizA,
      `${LUA_RECV_UNTIL}\nreturn recvUntil(${luaBytes([
        ...Buffer.from(luaText),
      ])}, 5000)`
    );
    await wait(300);
    peerForLua.send(luaText);
    expect(await luaRecv).to.be.equal('match');

    peerForJs.send(jsText);
    let received = '';
    const ok = await untilWait(() => {
      if (jsUart.isDataExists()) {
        received += jsUart.readText();
      }
      return received.indexOf(jsText) >= 0;
    }, 5000);
    expect(ok, `received ${JSON.stringify(received)}`).to.be.true;
  });
});

// checkBoard(obniz.js) sends `data`, Lua on obnizA receives it.
// `luaExpected` is a Lua expression of the same bytes (long data is built on
// the device instead of being embedded in the script).
const checkBoardToLua = async (data, luaExpected, baud) => {
  await luaWait(
    obnizA,
    `uart.stop()
uart.start(${check_io[1].obniz_io}, ${check_io[0].obniz_io}, ${baud})
return "ok"`
  );
  const sender = checkBoard.getFreeUart();
  sender.start({
    tx: check_io[0].board_io,
    rx: check_io[1].board_io,
    baud,
  });
  await checkBoard.pingWait();

  // Start receiving on Lua first, then send from checkBoard.
  const timeout = Math.ceil((data.length * 10 * 1000) / baud) + 3000;
  const result = luaWait(
    obnizA,
    `${LUA_RECV_UNTIL}\nreturn recvUntil(${luaExpected}, ${timeout})`,
    timeout + 10000
  );
  await wait(300);
  sender.send([...data]);
  expect(await result).to.be.equal('match');
  sender.end();
};

// Lua on obnizA sends `luaExpr`, checkBoard(obniz.js) receives `expected`.
const luaToCheckBoard = async (luaExpr, expected, baud) => {
  const receiver = checkBoard.getFreeUart();
  receiver.start({
    tx: check_io[0].board_io,
    rx: check_io[1].board_io,
    baud,
  });
  await checkBoard.pingWait();
  const received = [];
  receiver.onreceive = (data) => {
    received.push(...data);
  };

  await luaWait(
    obnizA,
    `uart.stop()
uart.start(${check_io[1].obniz_io}, ${check_io[0].obniz_io}, ${baud})
os.wait(50)
uart.send(${luaExpr})
return "ok"`,
    Math.ceil((expected.length * 10 * 1000) / baud) + 20000
  );
  const ok = await untilWait(
    () => Buffer.from(received).indexOf(expected) >= 0,
    Math.ceil((expected.length * 10 * 1000) / baud) + 5000
  );
  expect(ok, `checkBoard received ${received.length} bytes`).to.be.true;
  receiver.end();
};

const untilWait = async (fn, timeout) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (fn()) {
      return true;
    }
    await wait(10);
  }
  return fn();
};
