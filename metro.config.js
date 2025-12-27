const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  resolver: {
    assetExts: [
      // keep default handled by getDefaultConfig, then add custom
      ...getDefaultConfig(__dirname).resolver.assetExts.filter(ext => ext !== 'onnx' && ext !== 'txt'),
      'onnx',
      'txt',
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
