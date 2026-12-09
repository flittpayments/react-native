import React, {useRef, useState} from 'react';
import {Alert, Platform, StyleSheet, Text, View} from 'react-native';
import {CloudipspWebView, GooglePayButton} from '@flittpayments/react-native-flitt';

import {DEFAULT_MERCHANT_ID} from './config';

/** The ready-made <GooglePayButton /> component (Android only). */
const GooglePayButtonScreen = () => {
  const webViewRef = useRef<CloudipspWebView>(null);
  const [showWebView, setShowWebView] = useState(false);
  const [orderId] = useState(() => 'rn_' + Math.random());

  if (Platform.OS !== 'android') {
    return <Text style={styles.text}>GooglePayButton is available on Android only.</Text>;
  }

  if (showWebView) {
    return <CloudipspWebView ref={webViewRef} />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.text}>The button is shown only when Google Pay is available on this device.</Text>
      <GooglePayButton
        borderRadius={10}
        type="pay"
        theme="dark"
        style={styles.button}
        onStart={() => console.log('GooglePayButton pressed')}
        order={{
          amount: 100,
          currency: 'GEL',
          orderId,
          description: 'test payment',
          email: 'test@example.com',
        }}
        merchant_id={DEFAULT_MERCHANT_ID}
        webView={webViewRef}
        setWebView={() => setShowWebView(true)}
        onSuccess={receipt => {
          setShowWebView(false);
          Alert.alert('Transaction completed', `Result: ${receipt.status}`);
        }}
        onError={error => {
          setShowWebView(false);
          console.log('GooglePayButton error: ', error);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {padding: 16, gap: 16},
  text: {fontSize: 16, padding: 16},
  button: {width: '100%', height: 60},
});

export default GooglePayButtonScreen;
