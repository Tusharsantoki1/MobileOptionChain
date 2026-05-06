import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKycForm } from '../../context/KycFormContext';

const OtpScreen = () => {
  const [otp, setOtp] = useState(['', '', '', '']);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation();
  const route = useRoute();
  const { mobileNumber } = route.params;
  const inputRefs = useRef([]);
  const { updateFormData } = useKycForm();

  const handleVerifyOtp = async () => {
    // Fixed OTP validation
    if (otp.join('') !== '1108') {
      Alert.alert('Invalid OTP', 'The OTP you entered is incorrect.');
      return;
    }
    
    setIsLoading(true);

    try {
      // Generate a unique reference ID for this transaction
      const referenceId = `ref-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

      const response = await fetch('https://in.staging.decentro.tech/v2/banking/mobile_to_account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'client_id': 'deltax123',
          'client_secret': 'BWawAYwgSrmS4kFcJ4DHcAYtJUOzcHKb',
          'module_secret': 'cFzEHp5c9N5ORdTXYQQunnQPkZOiSTqd'
        },
        body: JSON.stringify({
          reference_id: referenceId,
          mobile_number: mobileNumber,
        })
      });

      const data = await response.json();
      

      // Extract name from the first API response if available
      const extractedName = data?.data?.nameAsPerBank || data?.nameAsPerBank || '';
      const pullReferenceId = `pull-${Date.now()}-${Math.floor(Math.random() * 10000)}`;


      

      // Second API Call: Fetch PAN details
      const pullResponse = await fetch('https://in.staging.decentro.tech/v2/financial_services/data/pull', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'client_id': 'deltax123',
          'client_secret': 'BWawAYwgSrmS4kFcJ4DHcAYtJUOzcHKb',
        },
        
        body: JSON.stringify({
          "reference_id": String(pullReferenceId),
          "mobile": String(mobileNumber),
          "name": String(extractedName),
          "consent": true,
          "consent_purpose": "KYC and PAN Verification"
        })
      });

      const pullData = await pullResponse.json();
      

      // Store all fetched data into KYC context
      const panNumber = pullData?.data?.identityInfo?.panNumber?.[0]?.idNumber || '';
      const fullName = pullData?.data?.personalInfo?.fullName || '';
      const dob = pullData?.data?.personalInfo?.dob || ''; // YYYY-MM-DD
      const bankData = data?.data || {};

      // Convert DOB from YYYY-MM-DD to DDMMYYYY for the HTML form
      let dobFormatted = '';
      if (dob) {
        const parts = dob.split('-');
        if (parts.length === 3) {
          dobFormatted = `${parts[2]}${parts[1]}${parts[0]}`;
        }
      }

      updateFormData({
        PAN: panNumber,
        FULL_NAME: fullName,
        DOB: dobFormatted,
        CLIENT_NAME: fullName,
        BENEFICIARY_NAME: fullName,
        // Bank details from first API
        NAME_AS_PER_BANK: bankData.nameAsPerBank || '',
        ACCOUNT_NO: bankData.accountNumber || '',
        IFSC_CODE: bankData.ifsc || '',
        BANK_NAME: bankData.bankName || '',
        BANK_BRANCH: bankData.branchName || '',
      });

      navigation.replace('ConfirmPanDetails', {
        data: pullData?.data || {},
        bankDetails: data?.data || {},
      });
    } catch (error) {
      console.error('Decentro API error:', error);
      Alert.alert('Error', 'Failed to fetch account data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (text, index) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);

    // Auto-advance to the next input if a digit was entered
    if (text && index < 3) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyPress = ({ nativeEvent }, index) => {
    // Jump to the previous input on backspace if the current input is already empty
    if (nativeEvent.key === 'Backspace' && otp[index] === '' && index > 0) {
      inputRefs.current[index - 1].focus();
      const newOtp = [...otp];
      newOtp[index - 1] = '';
      setOtp(newOtp);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardAvoidingView}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Verify OTP</Text>
        <Text style={styles.subtitle}>
          Enter the 4-digit code sent to your number
        </Text>
        <Text style={styles.mobileNumber}>{mobileNumber}</Text>

        <View style={styles.otpContainer}>
          {[0, 1, 2, 3].map((index) => (
            <TextInput
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              style={[styles.otpBox, focusedIndex === index && styles.otpBoxFocused]}
              keyboardType="number-pad"
              maxLength={1}
              value={otp[index]}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              onFocus={() => setFocusedIndex(index)}
              autoFocus={index === 0}
              editable={!isLoading}
            />
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.button, 
            pressed && !isLoading && styles.buttonPressed,
            isLoading && styles.buttonDisabled
          ]}
          onPress={handleVerifyOtp}
          disabled={isLoading}
          accessibilityRole="button"
          accessibilityState={{ disabled: isLoading, busy: isLoading }}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Verify OTP</Text>
          )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default OtpScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  keyboardAvoidingView: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 5, textAlign: 'center' },
  mobileNumber: { fontSize: 16, color: '#333', fontWeight: 'bold', marginBottom: 40, textAlign: 'center' },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginBottom: 30,
  },
  otpBox: {
    width: 60,
    height: 60,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  otpBoxFocused: {
    borderColor: '#0288d1',
    shadowColor: '#0288d1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  button: { backgroundColor: '#0288d1', paddingVertical: 15, borderRadius: 8, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonDisabled: {
    backgroundColor: '#81c3e8',
    elevation: 0,
  },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});