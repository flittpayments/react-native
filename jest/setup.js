/* eslint-env jest */
// Native modules are not available under Jest: provide the RNCloudipsp module the SDK expects.
const {NativeModules} = require('react-native');

NativeModules.RNCloudipsp = {
  supportsApplePay: jest.fn(() => Promise.resolve(false)),
  applePay: jest.fn(() => Promise.reject(new Error('not available in tests'))),
  applePayComplete: jest.fn(() => Promise.resolve()),
  supportsGooglePay: jest.fn(() => Promise.resolve(false)),
  googlePay: jest.fn(() => Promise.reject(new Error('not available in tests'))),
  addCookies: jest.fn(),
};

jest.mock('react-native-webview', () => {
  const React = require('react');
  const WebView = (props) => React.createElement('WebView', props);
  return {__esModule: true, default: WebView, WebView};
});
