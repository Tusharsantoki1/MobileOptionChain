import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// If you have a method to manually connect your websocket, import it here:
// import { useMarketContext } from '../hooks/marketSocket';

const LoginScreen = () => {
  const [mobileNumber, setMobileNumber] = useState('');
  const navigation = useNavigation();
  
  // const { connectWebSocket } = useMarketContext();

  const handleSendOtp = () => {
    if (mobileNumber.trim().length < 10) {
      Alert.alert('Invalid Number', 'Please enter a valid 10-digit mobile number.');
      return;
    }

    // 1. API call to send OTP goes here...
    console.log('Sending OTP to', mobileNumber);

    // 2. Start WebSocket conditionally here!
    // If your WebSocket hook exposes a manual connect function, call it now:
    // connectWebSocket();

    // 3. Navigate to the App Stack
    // Using replace prevents the user from going back to the login screen using the back button
    navigation.replace('App');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Login</Text>
        <Text style={styles.subtitle}>Enter your mobile number to get started</Text>

        <TextInput
          style={styles.input}
          placeholder="Mobile Number"
          placeholderTextColor="#999"
          keyboardType="phone-pad"
          maxLength={10}
          value={mobileNumber}
          onChangeText={setMobileNumber}
        />

        <Pressable 
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]} 
          onPress={handleSendOtp}
        >
          <Text style={styles.buttonText}>Send OTP</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 20,
    backgroundColor: '#f9f9f9',
  },
  button: { backgroundColor: '#0288d1', paddingVertical: 15, borderRadius: 8, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});