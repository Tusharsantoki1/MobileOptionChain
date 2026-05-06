import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKycForm } from '../../context/KycFormContext';

const LoginScreen = () => {
  const [mobileNumber, setMobileNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigation = useNavigation();
  const { updateFormData } = useKycForm();

  const handleSendOtp = async () => {
    Keyboard.dismiss();
    setError('');

    // Production level validation: strictly 10 digits
    const mobileRegex = /^[0-9]{10}$/;
    if (!mobileRegex.test(mobileNumber.trim())) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsLoading(true);

    try {
      // TODO: Replace with actual API call
      // const response = await api.sendOtp(mobileNumber);
      
      // Simulating network request delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('OTP sent successfully to', mobileNumber);
      
      // Store mobile number in KYC context
      updateFormData({ MOBILE_NO: mobileNumber.trim() });

      // Navigate to the OTP screen and pass the mobile number
      navigation.navigate('OtpVerification', { mobileNumber: mobileNumber.trim() });
    } catch (err) {
      console.error('Failed to send OTP:', err);
      Alert.alert('Error', 'Failed to send OTP. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.headerContainer}>
              <Text style={styles.title} accessibilityRole="header">Login</Text>
              <Text style={styles.subtitle}>Enter your mobile number to get started</Text>
            </View>

            <View style={styles.formContainer}>
              <TextInput
                style={[styles.input, error ? styles.inputError : null]}
                placeholder="Mobile Number"
                placeholderTextColor="#999"
                keyboardType="numeric"
                maxLength={10}
                value={mobileNumber}
                onChangeText={(text) => {
                  // Only allow digits
                  const numericText = text.replace(/[^0-9]/g, '');
                  setMobileNumber(numericText);
                  if (error) setError('');
                }}
                editable={!isLoading}
                accessibilityLabel="Mobile Number Input"
                accessibilityHint="Enter your 10 digit mobile number"
              />
              
              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable 
                style={({ pressed }) => [
                  styles.button, 
                  pressed && !isLoading && styles.buttonPressed,
                  isLoading && styles.buttonDisabled
                ]} 
                onPress={handleSendOtp}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityState={{ disabled: isLoading, busy: isLoading }}
                accessibilityLabel="Send OTP"
              >
                {isLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.buttonText}>Send OTP</Text>
                )}
              </Pressable>
            </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#ffffff' 
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  content: { 
    flexGrow: 1, 
    justifyContent: 'center', 
    paddingHorizontal: 24, 
    paddingBottom: 50 
  },
  headerContainer: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: { 
    fontSize: 32, 
    fontWeight: '800', 
    color: '#1a1a1a', 
    marginBottom: 12,
  },
  subtitle: { 
    fontSize: 16, 
    color: '#666666', 
    textAlign: 'center',
    lineHeight: 24,
  },
  formContainer: {
    width: '100%',
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: '#333333',
    backgroundColor: '#fafafa',
    marginBottom: 8,
  },
  inputError: {
    borderColor: '#d32f2f',
    backgroundColor: '#fffcfc',
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 14,
    marginBottom: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  button: { 
    backgroundColor: '#0288d1', 
    paddingVertical: 16, 
    borderRadius: 12, 
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    elevation: 2,
    shadowColor: '#0288d1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  buttonPressed: { 
    opacity: 0.85,
    transform: [{ scale: 0.98 }]
  },
  buttonDisabled: {
    backgroundColor: '#81c3e8',
    elevation: 0,
    shadowOpacity: 0,
  },
  buttonText: { 
    color: '#ffffff', 
    fontSize: 16, 
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
