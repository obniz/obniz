// Helpers for i2c realtests between two obniz.
//
// The ESP32 i2c slave has no clock stretching. When the slave's interrupt is
// delayed (e.g. by WiFi while it notifies received data), its 32 byte RX FIFO
// overflows and the transfer fails part way (NACK / timeout). obniz-to-obniz
// transfers are therefore written in small chunks and retried as a whole.
const chai = require('chai');
const expect = chai.expect;

const I2C_CHUNK = 16;
const I2C_RETRY = 3;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sequence = (length) => {
  const data = [];
  for (let i = 0; i < length; i++) {
    data.push(i % 256);
  }
  return data;
};

const isSame = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// Collect bytes written to `receiver` (obniz.js i2c slave) while `send()`
// transfers `data`, retrying up to `retry` times until all bytes arrive.
const transferWithRetry = async (
  receiver,
  data,
  send,
  label,
  retry = I2C_RETRY
) => {
  const received = [];
  receiver.onwritten = (arrived) => {
    received.push(...arrived);
  };
  for (let attempt = 1; attempt <= retry; attempt++) {
    received.length = 0;
    await send();
    const end = Date.now() + 5000;
    while (received.length < data.length && Date.now() < end) {
      await wait(10);
    }
    await wait(100); // bytes may still be arriving
    if (isSame(received, data)) {
      return;
    }
    console.log(
      `${label}: attempt ${attempt} received ${received.length}/${data.length} bytes, retry`
    );
    await wait(500); // drain bytes of the failed attempt
  }
  expect(received, `${label}: received data`).to.deep.equal(data);
};

// obniz.js master `sender` -> obniz.js slave `receiver` (address 0x50).
// Waits for the device every few chunks and stops at the first write error:
// each failed write blocks the master for its timeout (1s), so sending all
// remaining chunks after a failure would take a long time.
const writeAndCheck = (sender, receiver, data) => {
  return transferWithRetry(
    receiver,
    data,
    async () => {
      let failed = false;
      sender.onerror = () => {
        failed = true;
      };
      for (let i = 0, n = 0; i < data.length && !failed; i += I2C_CHUNK, n++) {
        sender.write(0x50, data.slice(i, i + I2C_CHUNK));
        if (n % 4 === 3) {
          await sender.Obniz.pingWait();
        }
      }
      await sender.Obniz.pingWait();
      sender.onerror = undefined;
    },
    'i2c'
  );
};

module.exports = {
  I2C_CHUNK,
  I2C_RETRY,
  sequence,
  transferWithRetry,
  writeAndCheck,
};
