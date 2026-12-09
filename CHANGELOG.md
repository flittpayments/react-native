## 1.2.4
* Fixed: American Express cards could not be entered. Since 1.2.2 the CVV field stopped at 3 digits, while `isValidCvv()` requires 4 for American Express.
* Fixed: Apple Pay offered only Visa and Mastercard, so American Express cards in Apple Wallet were shown as unavailable. The SDK now offers the card networks enabled for the merchant (falls back to Visa, Mastercard and American Express).
* Fixed: 3-D Secure failed with `Cannot read property '__confirm__' of null` on the New Architecture when the web view is shown with a state update just before confirmation (the documented integration and `GooglePayButton`). The SDK now waits for `CloudipspWebView` to mount.
* Fixed: 3-D Secure never finished for token payments (`payToken`, `googlePayToken`, `applePayToken`, `<GooglePayButton token>`): the promise stayed pending after the customer confirmed. Regression in 1.2.3.
* Fixed: Apple Pay no longer hangs when the payment sheet is canceled a second time or closes before the result is reported (includes #3).
* Fixed: `CardLayout.showCard()` filled the expiry fields with the wrong values; `CardLayout.test()` used an expired date.
* Debug logging no longer includes sensitive card data.
* The SDK reports its real version to the gateway.
* The npm package no longer includes the demo app.
* Demo app rebuilt on React Native 0.88, with an on-device test that uses the Flitt American Express test cards (`Example/e2e/amex-cvv.sh`).
