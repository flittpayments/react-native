const path = require('path');

module.exports = {
  dependencies: {
    '@flittpayments/react-native-flitt': {
      root: path.resolve(__dirname, '..'),
      platforms: {
        // The SDK has two ReactPackage classes. RNCloudipspPackage registers both the
        // RNCloudipsp native module and the GooglePayButton view manager.
        android: {
          packageImportPath: 'import com.cloudipsp.rn.RNCloudipspPackage;',
          packageInstance: 'new RNCloudipspPackage()',
        },
      },
    },
  },
};
