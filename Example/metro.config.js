const path = require('path');
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

// The SDK lives one folder up and is linked with "file:..".
// The SDK root has its own node_modules (React 18 / RN 0.71 for its unit tests), so
// resolve every import - including the SDK's own - from this app's node_modules only,
// exactly like a merchant app that installed the package from npm.
const sdkRoot = path.resolve(__dirname, '..');

/**
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  watchFolders: [sdkRoot],
  resolver: {
    disableHierarchicalLookup: true,
    nodeModulesPaths: [path.resolve(__dirname, 'node_modules')],
    blockList: [
      new RegExp(`^${escape(path.join(sdkRoot, 'node_modules'))}\\/.*$`),
      new RegExp(`^${escape(path.join(sdkRoot, 'dist'))}\\/.*$`),
    ],
  },
};

function escape(value) {
  return value.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');
}

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
