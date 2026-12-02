const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const path = require('path');

const webpack = require('webpack');

const port = process.env.PORT || 4206;

module.exports = {
  entry: './src/index.ts',
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  experiments: {
    outputModule: true,
  },
  output: {
    publicPath: 'auto',
    scriptType: 'module',
    filename: '[name].js',
    chunkFilename: '[name].js',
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
          loader: 'babel-loader',
          options: {
            presets: [
              ['@babel/preset-env', { targets: { esmodules: true } }],
              ['@babel/preset-react', { runtime: 'automatic' }],
              '@babel/preset-typescript',
            ],
          },
        },
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader', 'postcss-loader'],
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
      name: 'mfBarrerasEntorno',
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
      'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization, idempotency-key',
    },
  },
};
