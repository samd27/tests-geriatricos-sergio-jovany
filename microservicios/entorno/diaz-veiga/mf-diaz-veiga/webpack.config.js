const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const webpack = require('webpack');
const path = require('path');

const port = process.env.PORT || 4215;

module.exports = {
  context: __dirname,
  entry: './src/index.ts',
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  experiments: {
    outputModule: true,
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    publicPath: 'auto',
    scriptType: 'module',
    filename: '[name].[contenthash:8].js',
    chunkFilename: '[name].[contenthash:8].js',
    clean: true,
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
  },
  module: {
    rules: [
      {
        test: /\.(ts|tsx|js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: require.resolve('babel-loader'),
          options: {
            presets: [
              [require.resolve('@babel/preset-env'), { targets: { esmodules: true } }],
              [require.resolve('@babel/preset-react'), { runtime: 'automatic' }],
              require.resolve('@babel/preset-typescript'),
            ],
          },
        },
      },
      {
        test: /\.css$/,
        use: [
          require.resolve('style-loader'),
          require.resolve('css-loader'),
          {
            loader: require.resolve('postcss-loader'),
            options: {
              postcssOptions: {
                config: path.resolve(__dirname, 'postcss.config.js'),
              },
            },
          },
        ],
      },
    ],
  },
  plugins: [
    new webpack.DefinePlugin({
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production'),
      'process.env.REACT_APP_API_BASE': JSON.stringify(process.env.REACT_APP_API_BASE || ''),
      'process.env.REACT_APP_PACIENTES_API_BASE': JSON.stringify(process.env.REACT_APP_PACIENTES_API_BASE || ''),
      'process.env': JSON.stringify({
        NODE_ENV: process.env.NODE_ENV || 'production',
        REACT_APP_API_BASE: process.env.REACT_APP_API_BASE || '',
        REACT_APP_PACIENTES_API_BASE: process.env.REACT_APP_PACIENTES_API_BASE || '',
      }),
      'process': JSON.stringify({
        env: {
          NODE_ENV: process.env.NODE_ENV || 'production',
          REACT_APP_API_BASE: process.env.REACT_APP_API_BASE || '',
          REACT_APP_PACIENTES_API_BASE: process.env.REACT_APP_PACIENTES_API_BASE || '',
        },
      }),
    }),
    new ModuleFederationPlugin({
      name: 'mfDiazVeiga',
      filename: 'remoteEntry.js',
      library: { type: 'module' },
      exposes: {
        './mount': './src/mount.tsx',
        './Component': './src/bootstrap.tsx',
        './App': './src/App.tsx',
      },
      shared: {
        react: {
          singleton: true,
          requiredVersion: '^18.0.0',
        },
        'react-dom': {
          singleton: true,
          requiredVersion: '^18.0.0',
        },
      },
    }),
    new HtmlWebpackPlugin({
      template: './public/index.html',
      scriptLoading: 'module',
    }),
  ],
  devServer: {
    port: port,
    hot: true,
    historyApiFallback: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization, idempotency-key, X-Operation-Id',
    },
  },
};

