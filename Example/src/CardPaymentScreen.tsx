import React from 'react';
import {
  Alert,
  Button,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {
  Card,
  CardFieldCvv,
  CardFieldExpMm,
  CardFieldExpYy,
  CardFieldNumber,
  CardInput,
  CardLayout,
  Cloudipsp,
  CloudipspWebView,
  Order,
} from '@flittpayments/react-native-flitt';

import {DEFAULT_MERCHANT_ID} from './config';

export type CardMode = 'default' | 'flexible';

type Props = {
  mode: CardMode;
  onBack: () => void;
};

type State = {
  merchant: string;
  amount: string;
  ccy: string;
  email: string;
  description: string;
  status: string;
  webView: boolean;
};

const yesNo = (value: boolean) => (value ? 'true' : 'false');

/**
 * Card payment demo.
 * - "default": the ready-made <CardInput /> component.
 * - "flexible": your own layout built from <CardLayout /> and the CardField* inputs.
 *
 * "Validate" shows what the SDK thinks of the entered card without paying; the
 * Android e2e test (e2e/amex-cvv.sh) reads that line.
 */
export class CardPaymentScreen extends React.Component<Props, State> {
  state: State = {
    merchant: String(DEFAULT_MERCHANT_ID),
    amount: '100',
    ccy: 'GEL',
    email: 'example@test.com',
    description: 'test payment :)',
    status: '',
    webView: false,
  };

  private readonly _cardInputRef = React.createRef<CardInput>();
  private readonly _cardLayoutRef = React.createRef<CardLayout>();
  private readonly _inputNumber = React.createRef<CardFieldNumber>();
  private readonly _inputExpMm = React.createRef<CardFieldExpMm>();
  private readonly _inputExpYy = React.createRef<CardFieldExpYy>();
  private readonly _inputCvv = React.createRef<CardFieldCvv>();
  private readonly _cloudipspWebView = React.createRef<CloudipspWebView>();

  private readonly _getCard = (): Card | null => {
    if (this.props.mode === 'default') {
      return this._cardInputRef.current?.getCard() ?? null;
    }
    return this._cardLayoutRef.current?.getCard() ?? null;
  };

  private readonly _validate = () => {
    const card = this._getCard();
    if (!card) {
      this.setState({status: 'no card'});
      return;
    }
    const status =
      `validNumber=${yesNo(card.isValidCardNumber())} ` +
      `validExpiry=${yesNo(card.isValidExpireDate())} ` +
      `validCvv=${yesNo(card.isValidCvv())} ` +
      `validCard=${yesNo(card.isValidCard())}`;
    this.setState({status});
  };

  private readonly _getOrder = () => {
    return new Order(
      Number(this.state.amount),
      this.state.ccy,
      'rn_' + Math.random(),
      this.state.description,
      this.state.email,
    );
  };

  private readonly _cloudipsp = (): Cloudipsp => {
    return new Cloudipsp(Number(this.state.merchant), payConfirmator => {
      this.setState({webView: true});
      return payConfirmator(this._cloudipspWebView.current!);
    });
  };

  private readonly _onReceipt = (receipt: {status: string; paymentId: number}) => {
    this.setState({webView: false});
    Alert.alert('Transaction completed', `Result: ${receipt.status}\nPaymentId: ${receipt.paymentId}`);
  };

  private readonly _onError = (error: unknown) => {
    this.setState({webView: false});
    console.log('Payment error: ', error);
    Alert.alert('Transaction failed', String(error));
  };

  private readonly _pay = () => {
    const card = this._getCard();
    if (!card || !card.isValidCardNumber()) {
      Alert.alert('Warning', 'Credit card number is not valid');
    } else if (!card.isValidExpireMonth()) {
      Alert.alert('Warning', 'Expire month is not valid');
    } else if (!card.isValidExpireYear()) {
      Alert.alert('Warning', 'Expire year is not valid');
    } else if (!card.isValidExpireDate()) {
      Alert.alert('Warning', 'Expire date is not valid');
    } else if (!card.isValidCvv()) {
      Alert.alert('Warning', 'CVV is not valid');
    } else {
      this._cloudipsp().pay(card, this._getOrder()).then(this._onReceipt).catch(this._onError);
    }
  };

  private readonly _walletPay = () => {
    const cloudipsp = this._cloudipsp();
    const order = this._getOrder();
    const payment = Platform.OS === 'ios' ? cloudipsp.applePay(order) : cloudipsp.googlePay(order);
    payment.then(this._onReceipt).catch(this._onError);
  };

  render(): React.ReactNode {
    if (this.state.webView) {
      return <CloudipspWebView ref={this._cloudipspWebView} />;
    }

    return (
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="always">
        <TouchableOpacity onPress={this.props.onBack} accessibilityLabel="back">
          <Text style={styles.link}>{'< Menu'}</Text>
        </TouchableOpacity>

        {this.props.mode === 'default' ? this._renderDefaultForm() : this._renderFlexibleForm()}

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Button onPress={this._validate} title="Validate" testID="validateCard" accessibilityLabel="validateCard" />
          </View>
          <View style={[styles.flex1, styles.gap]}>
            <Button onPress={this._pay} title="Pay by card" testID="payCard" accessibilityLabel="payCard" />
          </View>
        </View>
        <Text style={styles.status} testID="cardStatus">
          {this.state.status}
        </Text>
        <Button
          onPress={this._walletPay}
          title={Platform.OS === 'ios' ? 'Apple Pay' : 'Google Pay'}
          testID="walletPay"
        />

        {this._renderOrderForm()}
      </ScrollView>
    );
  }

  private _renderDefaultForm(): React.ReactNode {
    return (
      <View>
        <Text style={styles.title}>{'<CardInput /> (tap "Card Number:" to fill a test card)'}</Text>
        <CardInput
          ref={this._cardInputRef}
          debug={true}
          textStyle={styles.label}
          textInputStyle={styles.input}
        />
      </View>
    );
  }

  private _renderFlexibleForm(): React.ReactNode {
    return (
      <CardLayout
        ref={this._cardLayoutRef}
        inputNumber={() => this._inputNumber.current!}
        inputExpMm={() => this._inputExpMm.current!}
        inputExpYy={() => this._inputExpYy.current!}
        inputCvv={() => this._inputCvv.current!}>
        <Text style={styles.title}>{'<CardLayout /> with CVV before expiry'}</Text>
        <Text style={styles.label} onPress={() => this._cardLayoutRef.current?.test()}>
          Card Number:
        </Text>
        <CardFieldNumber
          ref={this._inputNumber}
          testID="cardNumber"
          accessibilityLabel="cardNumber"
          style={styles.input}
          onSubmitEditing={() => this._inputCvv.current?.focus()}
        />
        <Text style={styles.label}>CVV:</Text>
        <CardFieldCvv
          ref={this._inputCvv}
          testID="cardCvv"
          accessibilityLabel="cardCvv"
          style={styles.input}
          onSubmitEditing={() => this._inputExpMm.current?.focus()}
        />
        <Text style={styles.label}>Expiry:</Text>
        <View style={styles.row}>
          <CardFieldExpMm
            ref={this._inputExpMm}
            testID="cardExpMm"
            accessibilityLabel="cardExpMm"
            style={[styles.flex1, styles.input]}
            placeholder="MM"
            onSubmitEditing={() => this._inputExpYy.current?.focus()}
          />
          <CardFieldExpYy
            ref={this._inputExpYy}
            testID="cardExpYy"
            accessibilityLabel="cardExpYy"
            style={[styles.flex1, styles.input, styles.gap]}
            placeholder="YY"
          />
        </View>
      </CardLayout>
    );
  }

  private _renderOrderForm(): React.ReactNode {
    return (
      <View style={styles.order}>
        <Text style={styles.title}>Order</Text>
        <Text style={styles.label}>Merchant:</Text>
        <TextInput
          value={this.state.merchant}
          keyboardType="numeric"
          onChangeText={merchant => this.setState({merchant})}
          style={styles.input}
        />
        <Text style={styles.label}>Amount (minor units):</Text>
        <TextInput
          value={this.state.amount}
          maxLength={7}
          keyboardType="numeric"
          onChangeText={amount => this.setState({amount})}
          style={styles.input}
        />
        <Text style={styles.label}>Currency:</Text>
        <Picker selectedValue={this.state.ccy} onValueChange={ccy => this.setState({ccy})}>
          <Picker.Item label="GEL" value="GEL" />
          <Picker.Item label="USD" value="USD" />
          <Picker.Item label="EUR" value="EUR" />
          <Picker.Item label="UAH" value="UAH" />
          <Picker.Item label="GBP" value="GBP" />
        </Picker>
        <Text style={styles.label}>Email:</Text>
        <TextInput
          value={this.state.email}
          keyboardType="email-address"
          onChangeText={email => this.setState({email})}
          style={styles.input}
        />
        <Text style={styles.label}>Description:</Text>
        <TextInput
          value={this.state.description}
          onChangeText={description => this.setState({description})}
          style={styles.input}
        />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  flex1: {flex: 1},
  content: {padding: 16},
  row: {flexDirection: 'row', marginTop: 12},
  gap: {marginLeft: 10},
  link: {color: '#0366d6', fontSize: 16, paddingVertical: 4},
  title: {fontSize: 16, fontWeight: '600', marginTop: 12, marginBottom: 4},
  label: {color: '#555555', fontSize: 15, marginTop: 8, marginBottom: 4},
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#9900ff',
    borderRadius: 4,
    fontSize: 17,
    paddingHorizontal: 8,
    color: '#000000',
  },
  status: {fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 13, marginVertical: 12},
  order: {marginTop: 24},
});
