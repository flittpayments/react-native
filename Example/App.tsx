import React, {useState} from 'react';
import {Button, Platform, StatusBar, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';

import {CardMode, CardPaymentScreen} from './src/CardPaymentScreen';
import WalletScreen from './src/WalletScreen';
import GooglePayButtonScreen from './src/GooglePayButtonScreen';
import BankPaymentScreen from './src/BankPaymentScreen';

type Screen = 'menu' | 'card-default' | 'card-flexible' | 'wallet' | 'gpay-button' | 'bank';

const MENU: {screen: Screen; title: string; label: string}[] = [
  {screen: 'card-default', title: 'Card: <CardInput />', label: 'menuCardDefault'},
  {screen: 'card-flexible', title: 'Card: <CardLayout /> (custom layout)', label: 'menuCardFlexible'},
  {screen: 'wallet', title: Platform.OS === 'ios' ? 'Apple Pay' : 'Google Pay', label: 'menuWallet'},
  {screen: 'gpay-button', title: '<GooglePayButton />', label: 'menuGooglePayButton'},
  {screen: 'bank', title: 'Pay with bank', label: 'menuBank'},
];

function App(): React.JSX.Element {
  const [screen, setScreen] = useState<Screen>('menu');
  const back = () => setScreen('menu');

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.flex1}>
        {screen === 'menu' ? (
          <View style={styles.menu}>
            <Text style={styles.title}>Flitt React Native SDK</Text>
            {MENU.map(item => (
              <View key={item.screen} style={styles.menuItem}>
                <Button
                  title={item.title}
                  onPress={() => setScreen(item.screen)}
                  testID={item.label}
                  accessibilityLabel={item.label}
                />
              </View>
            ))}
          </View>
        ) : screen === 'card-default' || screen === 'card-flexible' ? (
          <CardPaymentScreen
            mode={(screen === 'card-default' ? 'default' : 'flexible') as CardMode}
            onBack={back}
          />
        ) : (
          <View style={styles.flex1}>
            <TouchableOpacity onPress={back} accessibilityLabel="back">
              <Text style={styles.link}>{'< Menu'}</Text>
            </TouchableOpacity>
            {screen === 'wallet' && <WalletScreen />}
            {screen === 'gpay-button' && <GooglePayButtonScreen />}
            {screen === 'bank' && <BankPaymentScreen />}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex1: {flex: 1, backgroundColor: '#ffffff'},
  menu: {flex: 1, justifyContent: 'center', padding: 24},
  title: {fontSize: 20, fontWeight: '600', textAlign: 'center', marginBottom: 24},
  menuItem: {marginBottom: 12},
  link: {color: '#0366d6', fontSize: 16, padding: 16},
});

export default App;
