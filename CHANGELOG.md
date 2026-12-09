## 1.2.4
* Fixed: American Express cards could not be entered. Since 1.2.2 the CVV field ignored the 4-digit mode and always stopped at 3 digits, while `isValidCvv()` required 4 for Amex.
* Fixed: Apple Pay offered only Visa and Mastercard, so American Express cards in Apple Wallet were shown as unavailable. The SDK now uses the networks returned by the Flitt backend (falls back to Visa, Mastercard and American Express) and its country code.
* Fixed: Apple Pay no longer hangs when the payment sheet is canceled a second time or closes before the result is reported (includes #3).
* Fixed: `CardLayout.showCard()` filled the expiry fields with the wrong values; `CardLayout.test()` used an expired date.
* The SDK now reports its real version to the gateway (`SDK-Version` header and device fingerprint).
* The npm package no longer includes the demo app.
* Development logs (`__DEV__`) no longer print the full card number or the CVV.
* Demo app rebuilt on React Native 0.88 with an on-device test (`Example/e2e/amex-cvv.sh`).
