// Helpers for realtests that drive peripherals from Lua (obniz.plugin.callWait).
// Lua runs on the device under test and the counterpart is checked with obniz.js
// on checkBoard, so the same wiring as the obniz.js realtests is used.
const semver = require('semver');

// obniz.plugin.callWait requires firmware >= 7.1.0 (prereleases included)
const supportsLua = (obniz) => {
  if (!obniz || !obniz.plugin || !obniz.firmware_ver) {
    return false;
  }
  const major = semver.major(obniz.firmware_ver);
  const minor = semver.minor(obniz.firmware_ver);
  return major > 7 || (major === 7 && minor >= 1);
};

// Run a Lua chunk on the device and resolve with its (string) return value.
const luaWait = (obniz, script, timeout = 20 * 1000) => {
  return obniz.plugin.callWait(script, timeout);
};

const luaList = (values) => `{${values.join(', ')}}`;

// Release everything Lua may have started and make the given logical IOs
// floating inputs again, so the next test starts from a clean state.
const luaCleanup = (obniz, ios) => {
  return luaWait(
    obniz,
    `
pcall(uart.stop)
pcall(spi.stop)
pcall(i2c.stop)
for _, n in ipairs(${luaList(ios)}) do
  pcall(pwm.stop, n)
  pcall(io.retain, n, false)
  pcall(io.pull, n, "float")
  pcall(io.drive, n, "3v")
  pcall(io.input, n)
end
return "ok"
`
  );
};

// Lua string literal for arbitrary bytes ("\\ddd" escapes only).
const luaBytes = (bytes) => {
  return '"' + bytes.map((b) => `\\${b}`).join('') + '"';
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = {
  supportsLua,
  luaWait,
  luaCleanup,
  luaList,
  luaBytes,
  wait,
};
