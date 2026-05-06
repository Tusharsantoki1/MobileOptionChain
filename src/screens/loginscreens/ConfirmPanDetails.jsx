import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKycForm } from '../../context/KycFormContext';

const ConfirmPanDetails = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { updateFormData } = useKycForm();
  
  const { bankDetails } = route.params;
  const apiData = route.params?.data || {};
  
  // Fallback to dummy data if API data is missing
  const initialPan = route.params?.updatedPan || apiData?.identityInfo?.panNumber?.[0]?.idNumber || 'PNZPS9052P';
  const initialName = route.params?.updatedName || apiData?.personalInfo?.fullName || 'SANTOKI TUSHAR';
  const initialDob = route.params?.updatedDob || apiData?.personalInfo?.dob || '2000-01-01';

  // Safely parse initial DOB assuming YYYY-MM-DD format
  const dobParts = initialDob.split('-');
  const initYear = dobParts.length === 3 ? dobParts[0] : '';
  const initMonth = dobParts.length === 3 ? dobParts[1] : '';
  const initDay = dobParts.length === 3 ? dobParts[2] : '';

  const handleConfirm = () => {
    // Convert DOB to DDMMYYYY for the HTML form
    const dobFormatted = `${initDay}${initMonth}${initYear}`;
    updateFormData({
      PAN: initialPan,
      FULL_NAME: initialName,
      DOB: dobFormatted,
      CLIENT_NAME: initialName,
      BENEFICIARY_NAME: initialName,
    });
    // Navigation after PAN details are collected
    navigation.navigate('ConfirmBankDetails', { bankDetails });
  };

  const handleModify = () => {
    navigation.replace('ManualPanDetails', {
      bankDetails,
      initialPan,
      initDay,
      initMonth,
      initYear
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.topBackButton}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
      </View>
        <ScrollView 
          contentContainerStyle={styles.content} 
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Confirm your PAN details</Text>
          <Text style={styles.subtitle}>Please verify the PAN details linked to your account.</Text>
          
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>PAN:</Text>
              <Text style={styles.detailValue}>{initialPan}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Name as per PAN:</Text>
              <Text style={styles.detailValue}>{initialName}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date of Birth:</Text>
              <Text style={styles.detailValue}>{`${initDay || 'DD'}-${initMonth || 'MM'}-${initYear || 'YYYY'}`}</Text>
            </View>
          </View>
          
          <View style={styles.actionButtons}>
            <Pressable
              style={({ pressed }) => [styles.button, styles.confirmButton, pressed && styles.buttonPressed]}
              onPress={handleConfirm}
            >
              <Text style={styles.buttonText}>Yes, confirm</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.button, styles.modifyButton, pressed && styles.buttonPressed]}
              onPress={handleModify}
            >
              <Text style={[styles.buttonText, styles.modifyButtonText]}>Modify details</Text>
            </Pressable>
          </View>
        </ScrollView>
    </SafeAreaView>
  );
};

export default ConfirmPanDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 20, textAlign: 'center' },
  button: { backgroundColor: '#0288d1', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  detailsContainer: { backgroundColor: '#f9f9f9', borderRadius: 12, paddingHorizontal: 20, borderWidth: 1, borderColor: '#eee' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  detailLabel: { fontSize: 16, color: '#666', fontWeight: '500' },
  detailValue: { fontSize: 16, color: '#333', fontWeight: 'bold' },
  actionButtons: { marginTop: 30, gap: 15 },
  confirmButton: { backgroundColor: '#0288d1' },
  modifyButton: { backgroundColor: 'white', borderWidth: 1.5, borderColor: '#0288d1' },
  modifyButtonText: { color: '#0288d1' },
});
