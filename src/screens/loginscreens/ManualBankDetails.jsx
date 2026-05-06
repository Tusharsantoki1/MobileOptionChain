import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKycForm } from '../../context/KycFormContext';

const ManualBankDetails = () => {
  const navigation = useNavigation();
  const { updateFormData } = useKycForm();
  const [name, setName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');

  const handleSubmit = () => {
    if (!name.trim() || !accountNumber.trim() || !ifsc.trim()) {
      Alert.alert('Error', 'Please fill out all bank details.');
      return;
    }

    // Sync manual bank details to KYC context
    updateFormData({
      NAME_AS_PER_BANK: name,
      ACCOUNT_NO: accountNumber,
      IFSC_CODE: ifsc.toUpperCase(),
    });

    // Redirects back to the ConfirmBankDetails screen passing the manually entered details
    navigation.replace('ConfirmBankDetails', {
      bankDetails: {
        nameAsPerBank: name,
        accountNumber: accountNumber,
        ifsc: ifsc.toUpperCase(),
      }
    });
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
          <Text style={styles.title}>Enter Bank Details</Text>
          <Text style={styles.subtitle}>Please provide your bank account information manually.</Text>

          <View style={styles.formContainer}>
            <Text style={styles.inputLabel}>Account Holder Name</Text>
            <TextInput style={styles.input} placeholder="E.g. John Doe" placeholderTextColor="#999" autoCapitalize="words" value={name} onChangeText={setName} />

            <Text style={styles.inputLabel}>Account Number</Text>
            <TextInput style={styles.input} placeholder="E.g. 1234567890" placeholderTextColor="#999" keyboardType="number-pad" value={accountNumber} onChangeText={setAccountNumber} />

            <Text style={styles.inputLabel}>IFSC Code</Text>
            <TextInput style={styles.input} placeholder="E.g. SBIN0001234" placeholderTextColor="#999" autoCapitalize="characters" maxLength={11} value={ifsc} onChangeText={(text) => setIfsc(text.toUpperCase())} />

            <View style={styles.actionButtons}>
              <Pressable style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]} onPress={handleSubmit}>
                <Text style={styles.buttonText}>Submit Details</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ManualBankDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  keyboardAvoidingView: { flex: 1 },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30, textAlign: 'center' },
  formContainer: { width: '100%' },
  inputLabel: { fontSize: 14, color: '#666', marginBottom: 6, marginLeft: 4, fontWeight: '500' },
  input: {
    borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16, 
    fontSize: 16, color: '#333333', backgroundColor: '#fafafa', marginBottom: 20
  },
  actionButtons: { marginTop: 10 },
  button: { backgroundColor: '#0288d1', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
