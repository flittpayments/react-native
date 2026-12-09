# Flitt React Native SDK – demo app

A React Native 0.88 app that runs the SDK straight from this repository's `src/`.
Metro resolves every import from `Example/node_modules` only, the same way a merchant app does after `npm install @flittpayments/react-native-flitt`.

Screens:

- **Card: `<CardInput />`**: the ready-made card form. Tap "Card Number:" to fill a test card.
- **Card: `<CardLayout />`**: a custom layout built from `CardFieldNumber`, `CardFieldCvv`, `CardFieldExpMm` and `CardFieldExpYy`.
- **Apple Pay / Google Pay**: wallet payment for a new order or for an existing order token.
- **`<GooglePayButton />`**: the ready-made Google Pay button (Android).
- **Pay with bank**

The card screens have a **Validate** button. It shows what the SDK reports for the entered card, without paying.
The test merchant ID is in `src/config.ts`.

## Run

```bash
cd Example
npm install

# Android (JDK 17+)
npm run android                 # debug build with Metro
npm run build:android           # release APK with the JS bundled (signed with the debug key, demo only):
                                # android/app/build/outputs/apk/release/app-release.apk

# iOS (macOS)
cd ios && bundle install && bundle exec pod install && cd ..
npm run ios
```

Apple Pay needs a signing team and the merchant identifier the gateway returns for your merchant (`merchant.flitt` for the test merchant) in `ios/FlittExample/FlittExample.entitlements`.

## On-device test (Android)

`e2e/amex-cvv.sh` drives the release build over adb and checks the card form's CVV handling:

| Case | Expected |
| --- | --- |
| Amex number, CVV typed as `12345` | field keeps `1234`; card valid |
| Amex number, CVV `123` | CVV invalid |
| Visa number, CVV typed as `1234` | field keeps `123`; card valid |
| Amex + CVV `1234`, then number changed to Visa | CVV cut to `123`; card valid |
| `<CardInput />` debug test card | card valid |
| `PAYMENTS=1`: pay with the Flitt Amex test cards (3DS / no 3DS) | approved / declined as expected |

```bash
# Phone with Wireless debugging enabled:
adb pair <ip>:<pairing-port>     # enter the pairing code
adb connect <ip>:<port>

npm run build:android
npm run e2e:android              # or: DEVICE=<ip>:<port> bash e2e/amex-cvv.sh
PAYMENTS=1 npm run e2e:android   # also pay with the Flitt Amex test cards on the test merchant
```

The script prints the folder that holds a screenshot of each case.
