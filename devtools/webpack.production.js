const config = require('./webpack.config');

module.exports = Object.assign({}, config, {
  mode: 'production',
  output: Object.assign({}, config.output, { filename: 'obniz.min.js' }),
});
