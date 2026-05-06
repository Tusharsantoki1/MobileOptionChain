import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKycForm } from '../../context/KycFormContext';

const ConfirmBankDetails = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { updateFormData } = useKycForm();

  // Extract bank details from route params
  const bankDetails = route.params?.bankDetails || {};

  const handleConfirm = () => {
    // Store confirmed bank details in KYC context
    updateFormData({
      NAME_AS_PER_BANK: bankDetails.nameAsPerBank || '',
      ACCOUNT_NO: bankDetails.accountNumber || '',
      IFSC_CODE: bankDetails.ifsc || '',
      BANK_NAME: bankDetails.bankName || '',
      BANK_BRANCH: bankDetails.branchName || '',
    });
    // Navigate to the Aadhaar Verification screen
    navigation.navigate('AadhaarVerification');
  };

  const handleManualEntry = () => {
    navigation.replace('ManualBankDetails');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.topBackButton}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>Confirm your Bank Details</Text>
        <Text style={styles.subtitle}>Please verify the bank account details linked to your PAN.</Text>

        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Account Holder:</Text>
            <Text style={styles.detailValue}>{bankDetails.nameAsPerBank || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Account Number:</Text>
            <Text style={styles.detailValue}>{`***********${(bankDetails.accountNumber || '').slice(-4)}`}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>IFSC Code:</Text>
            <Text style={styles.detailValue}>{bankDetails.ifsc || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <Pressable
            style={({ pressed }) => [styles.button, styles.confirmButton, pressed && styles.buttonPressed]}
            onPress={handleConfirm}
          >
            <Text style={styles.buttonText}>Confirm & Proceed</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.button, styles.manualButton, pressed && styles.buttonPressed]}
            onPress={handleManualEntry}
          >
            <Text style={[styles.buttonText, styles.manualButtonText]}>Enter Bank Details Manually</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default ConfirmBankDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 40, textAlign: 'center' },
  detailsContainer: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#eee',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: { fontSize: 16, color: '#666', fontWeight: '500' },
  detailValue: { fontSize: 16, color: '#333', fontWeight: 'bold', flexShrink: 1, textAlign: 'right' },
  actionButtons: { marginTop: 40, gap: 15 },
  button: { paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  confirmButton: { backgroundColor: '#0288d1' },
  manualButton: { backgroundColor: 'white', borderWidth: 1.5, borderColor: '#0288d1' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  manualButtonText: { color: '#0288d1' },
});
