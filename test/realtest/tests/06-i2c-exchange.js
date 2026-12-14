const config = require('../config.js');
const { sequence, writeAndCheck } = require('../i2c.js');

let obnizA;
let checkBoard;
let check_io;

describe('6-i2c-exchange', function () {
  this.timeout(60000 * (config.json.long_timeout || 1));

  before(async function () {
    await config.waitForConenct();
    obnizA = config.obnizA;
    checkBoard = config.checkBoard;
    check_io = config.check_io.filter((io) => io.obniz === 'obnizA');
    if (check_io.length === 0) {
      this.skip();
    }
  });

  afterEach(async () => {
    if (checkBoard.i2c0.isUsed()) {
      checkBoard.i2c0.end();
    }
    if (obnizA.i2c0.isUsed()) {
      obnizA.i2c0.end();
    }
  });

  it('1k data', async () => {
    const sender = checkBoard.getFreeI2C();
    sender.start({
      mode: 'master',
      sda: check_io[0].board_io,
      scl: check_io[1].board_io,
      clock: 100 * 1000,
      pull: '5v',
    });
    await checkBoard.pingWait();
    const receiver = obnizA.getFreeI2C();
    receiver.start({
      mode: 'slave',
      sda: check_io[0].obniz_io,
      scl: check_io[1].obniz_io,
      clock: 100 * 1000,
      slave_address: 0x50,
      pull: '5v',
    });
    await obnizA.pingWait();

    await writeAndCheck(sender, receiver, sequence(1024));
    receiver.end();
    sender.end();
  });

  it('1k data again', async () => {
    const sender = checkBoard.getFreeI2C();
    sender.start({
      mode: 'master',
      sda: check_io[0].board_io,
      scl: check_io[1].board_io,
      clock: 100 * 1000,
      pull: '5v',
    });
    await checkBoard.pingWait();
    const receiver = obnizA.getFreeI2C();
    receiver.start({
      mode: 'slave',
      sda: check_io[0].obniz_io,
      scl: check_io[1].obniz_io,
      clock: 100 * 1000,
      slave_address: 0x50,
      pull: '5v',
    });
    await obnizA.pingWait();

    await writeAndCheck(sender, receiver, sequence(1024));
    receiver.end();
    sender.end();
  });

  it('1k data counter direction', async () => {
    const sender = obnizA.getFreeI2C();
    sender.start({
      mode: 'master',
      sda: check_io[0].obniz_io,
      scl: check_io[1].obniz_io,
      clock: 100 * 1000,
      pull: '5v',
    });
    await obnizA.pingWait();
    const receiver = checkBoard.getFreeI2C();
    receiver.start({
      mode: 'slave',
      sda: check_io[0].board_io,
      scl: check_io[1].board_io,
      clock: 100 * 1000,
      slave_address: 0x50,
      pull: '5v',
    });
    await checkBoard.pingWait();

    await writeAndCheck(sender, receiver, sequence(1024));
    receiver.end();
    sender.end();
    checkBoard.getIO(check_io[0].board_io).pull(null);
    checkBoard.getIO(check_io[1].board_io).pull(null);
    obnizA.getIO(check_io[0].obniz_io).pull(null);
    obnizA.getIO(check_io[1].obniz_io).pull(null);
  });
});
