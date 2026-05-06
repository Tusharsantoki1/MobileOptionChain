import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKycForm } from '../../context/KycFormContext';

const ManualPanDetails = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const { bankDetails, initialPan, initDay, initMonth, initYear } = route.params || {};
  const { updateFormData } = useKycForm();

  const [panNumber, setPanNumber] = useState(initialPan || '');
  
  const [dobDay, setDobDay] = useState(initDay || '');
  const [dobMonth, setDobMonth] = useState(initMonth || '');
  const [dobYear, setDobYear] = useState(initYear || '');
  const [loading, setLoading] = useState(false);

  const dayRef = useRef(null);
  const monthRef = useRef(null);
  const yearRef = useRef(null);

  const validatePanFromApi = async (pan) => {
    const response = await fetch('https://in.staging.decentro.tech/kyc/public_registry/validate', {
      method: 'POST',
      headers: {
        'client_id': 'deltax123',
        'client_secret': 'BWawAYwgSrmS4kFcJ4DHcAYtJUOzcHKb',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        reference_id: `ref-${Date.now()}`,
        document_type: 'PAN',
        id_number: pan,
        consent: 'Y',
        consent_purpose: 'For KYC verification and onboarding',
      }),
    });

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }

    return await response.json();
  };

  const handleConfirm = async () => {
    if (!panNumber.trim() || !dobDay.trim() || !dobMonth.trim() || !dobYear.trim()) {
      Alert.alert('Error', 'Please fill in all details.');
      return;
    }

    // PAN format validation (5 letters, 4 digits, 1 letter)
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(panNumber)) {
      Alert.alert('Error', 'Please enter a valid PAN number (e.g., ABCDE1234F).');
      return;
    }
    
    // Basic numeric date validation
    const dayNum = parseInt(dobDay, 10);
    const monthNum = parseInt(dobMonth, 10);
    const yearNum = parseInt(dobYear, 10);
    if (dayNum < 1 || dayNum > 31 || monthNum < 1 || monthNum > 12 || yearNum < 1900 || yearNum > new Date().getFullYear()) {
      Alert.alert('Error', 'Please enter a valid date of birth.');
      return;
    }

    const formattedDob = `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}`;

    setLoading(true);

    try {
      const result = await validatePanFromApi(panNumber);

      if (result.kycStatus === 'SUCCESS' && result.kycResult?.idStatus === 'VALID') {
        const fetchedName = result.kycResult.name || '';

        // Sync to KYC context
        const dobFormatted = `${dobDay.padStart(2, '0')}${dobMonth.padStart(2, '0')}${dobYear}`;
        updateFormData({
          PAN: panNumber,
          FULL_NAME: fetchedName,
          DOB: dobFormatted,
          CLIENT_NAME: fetchedName,
          BENEFICIARY_NAME: fetchedName,
        });
        
        // Navigate to ConfirmPanDetails with the API-fetched name
        navigation.replace('ConfirmPanDetails', { 
          bankDetails,
          updatedPan: panNumber,
          updatedName: fetchedName,
          updatedDob: formattedDob,
        });
      } else {
        Alert.alert(
          'Verification Failed',
          result.message || 'PAN verification failed. Please check your PAN number and try again.'
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to verify PAN. Please check your internet connection and try again.');
      console.error('PAN validation error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.topBackButton}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
      </View>
      
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardAvoidingView}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Enter PAN Details</Text>
          <Text style={styles.subtitle}>Enter your PAN number and date of birth to verify</Text>

          <View style={styles.formContainer}>
            <TextInput style={styles.input} placeholder="Enter PAN Number" placeholderTextColor="#999" autoCapitalize="characters" maxLength={10} value={panNumber} onChangeText={(text) => setPanNumber(text.toUpperCase())} />
            
            <Text style={styles.inputLabel}>Date of Birth</Text>
            <View style={styles.dobContainer}>
              <TextInput
                ref={dayRef}
                style={[styles.input, styles.dobInput]}
                placeholder="DD"
                placeholderTextColor="#999"
                keyboardType="number-pad"
                maxLength={2}
                value={dobDay}
                onChangeText={(text) => {
                  const numericText = text.replace(/[^0-9]/g, '');
                  setDobDay(numericText);
                  if (numericText.length === 2) monthRef.current?.focus();
                }}
              />
              <TextInput
                ref={monthRef}
                style={[styles.input, styles.dobInput]}
                placeholder="MM"
                placeholderTextColor="#999"
                keyboardType="number-pad"
                maxLength={2}
                value={dobMonth}
                onChangeText={(text) => {
                  const numericText = text.replace(/[^0-9]/g, '');
                  setDobMonth(numericText);
                  if (numericText.length === 2) yearRef.current?.focus();
                }}
                onKeyPress={({ nativeEvent }) => {
                  if (nativeEvent.key === 'Backspace' && !dobMonth) dayRef.current?.focus();
                }}
              />
              <TextInput
                ref={yearRef}
                style={[styles.input, styles.dobInputYear]}
                placeholder="YYYY"
                placeholderTextColor="#999"
                keyboardType="number-pad"
                maxLength={4}
                value={dobYear}
                onChangeText={(text) => setDobYear(text.replace(/[^0-9]/g, ''))}
                onKeyPress={({ nativeEvent }) => {
                  if (nativeEvent.key === 'Backspace' && !dobYear) monthRef.current?.focus();
                }}
              />
            </View>

            <View style={styles.actionButtons}>
              <Pressable 
                style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, loading && styles.buttonDisabled]} 
                onPress={handleConfirm}
                disabled={loading}
              >
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#fff" />
                    <Text style={styles.buttonText}>  Verifying PAN...</Text>
                  </View>
                ) : (
                  <Text style={styles.buttonText}>Confirm & Proceed</Text>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ManualPanDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  keyboardAvoidingView: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30, textAlign: 'center' },
  formContainer: { width: '100%' },
  inputLabel: { fontSize: 14, color: '#666', marginBottom: 6, marginLeft: 4, fontWeight: '500' },
  dobContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  dobInput: { flex: 1, marginRight: 10, textAlign: 'center', marginBottom: 0 },
  dobInputYear: { flex: 1.5, textAlign: 'center', marginBottom: 0 },
  input: { borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16, fontSize: 16, color: '#333333', backgroundColor: '#fafafa', marginBottom: 15 },
  actionButtons: { marginTop: 10 },
  button: { backgroundColor: '#0288d1', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  loadingContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
