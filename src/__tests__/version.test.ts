import {SDK_VERSION} from '../version';

const packageJson = require('../../package.json');

describe('SDK_VERSION', () => {
  it('matches package.json so the gateway sees the real SDK version', () => {
    expect(SDK_VERSION).toBe(packageJson.version);
  });
});
