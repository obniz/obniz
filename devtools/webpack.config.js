const path = require('path');
const webpack = require('webpack');

module.exports = {
  target: 'web',
  mode: 'development',
  entry: path.join(__dirname, '../dist/src/obniz/index.js'),
  output: {
    filename: 'obniz.js',
    path: path.join(__dirname, '../'),
    pathinfo: false,
    library: 'Obniz',
    hashFunction: 'sha256',
  },
  devtool: false,
  resolve: {
    // Browser versions of Node.js modules. webpack 5 no longer adds them by itself.
    // Our own replacements (ws, canvas and so on) are in "browser" of package.json.
    fallback: {
      crypto: require.resolve('crypto-browserify'),
      stream: require.resolve('stream-browserify'),
      vm: require.resolve('vm-browserify'),
    },
  },
  module: {
    rules: [
      {
        test: /\.(yml|yaml)$/,
        use: [
          {
            loader: require.resolve('json-loader'),
          },
          {
            // loader: require.resolve('yaml-loader')
            loader: require.resolve(
              '../dist/src/obniz/libs/webpackReplace/yaml-schema-loader'
            ),
          },
        ],
      },
      {
        test: /\.(css)$/,
        use: 'raw-loader',
      },
      {
        test: /package.json$/,
        use: [
          {
            loader: require.resolve(
              '../dist/src/obniz/libs/webpackReplace/packagejson-loader'
            ),
          },
        ],
      },
    ],
  },
  plugins: [
    new webpack.ProvidePlugin({
      Buffer: ['buffer', 'Buffer'],
      process: 'process/browser',
    }),
  ],
  // The code that calls require() like this runs only on Node.js.
  ignoreWarnings: [/require function is used in a way/],
};
