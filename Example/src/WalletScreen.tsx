import React, {useEffect, useRef, useState} from 'react';
import {Alert, Button, Platform, StyleSheet, Text, TextInput, View} from 'react-native';
import {Cloudipsp, CloudipspWebView, Order, Receipt} from '@flittpayments/react-native-flitt';

import {DEFAULT_MERCHANT_ID} from './config';

/**
 * Apple Pay (iOS) / Google Pay (Android) through the Cloudipsp API.
 * Pay with a new order, or with a token your backend created (/api/checkout/token).
 */
const WalletScreen = () => {
  const [showWebView, setShowWebView] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [token, setToken] = useState('');
  const webViewRef = useRef<CloudipspWebView>(null);

  useEffect(() => {
    const check = Platform.OS === 'ios' ? Cloudipsp.supportsApplePay() : Cloudipsp.supportsGooglePay();
    check.then(setSupported).catch(() => setSupported(false));
  }, []);

  const cloudipsp = () =>
    new Cloudipsp(DEFAULT_MERCHANT_ID, payConfirmator => {
      setShowWebView(true);
      return payConfirmator(webViewRef.current!);
    });

  const done = (receipt: Receipt) => {
    setShowWebView(false);
    Alert.alert('Transaction completed', `Result: ${receipt.status}\nPaymentId: ${receipt.paymentId}`);
  };

  const failed = (error: unknown) => {
    setShowWebView(false);
    console.log('Payment error: ', error);
    Alert.alert('Transaction failed', String(error));
  };

  const payWithOrder = () => {
    const order = new Order(100, 'GEL', 'rn_' + Math.random(), 'test payment', 'test@example.com');
    const api = cloudipsp();
    const payment = Platform.OS === 'ios' ? api.applePay(order) : api.googlePay(order);
    payment.then(done).catch(failed);
  };

  const payWithToken = () => {
    const api = cloudipsp();
    const payment = Platform.OS === 'ios' ? api.applePayToken(token.trim()) : api.googlePayToken(token.trim());
    payment.then(done).catch(failed);
  };

  if (showWebView) {
    return <CloudipspWebView ref={webViewRef} />;
  }

  const wallet = Platform.OS === 'ios' ? 'Apple Pay' : 'Google Pay';
  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        {supported === null ? `Checking ${wallet}...` : `${wallet} supported: ${supported}`}
      </Text>
      <Button title={`${wallet}: new order (1.00 GEL)`} onPress={payWithOrder} disabled={!supported} />
      <Text style={styles.label}>Or pay an existing order token:</Text>
      <TextInput
        value={token}
        onChangeText={setToken}
        placeholder="token from /api/checkout/token"
        autoCapitalize="none"
        style={styles.input}
      />
      <Button title={`${wallet}: token`} onPress={payWithToken} disabled={!supported || !token.trim()} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {padding: 16, gap: 12},
  text: {fontSize: 16},
  label: {marginTop: 16, color: '#555555'},
  input: {height: 44, borderWidth: 1, borderColor: '#9900ff', borderRadius: 4, paddingHorizontal: 8, color: '#000000'},
});

export default WalletScreen;
