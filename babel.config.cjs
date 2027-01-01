module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    '@babel/preset-typescript'
  ],
  env: { test: { presets: ['@babel/preset-react'] } },
  plugins: ['@babel/plugin-transform-modules-commonjs']
}
