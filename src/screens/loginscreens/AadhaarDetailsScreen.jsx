import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKycForm } from '../../context/KycFormContext';

const AadhaarDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const aadhaarData = route.params?.aadhaarData || {};
  const { updateFormData } = useKycForm();

  const handleProceed = () => {
    // Extract Aadhaar details and store in KYC context
    const poi = aadhaarData.proofOfIdentity || {};
    const poa = aadhaarData.proofOfAddress || {};

    // Convert DOB from DD-MM-YYYY or DD/MM/YYYY to DDMMYYYY
    let dobFormatted = '';
    if (poi.dob) {
      dobFormatted = poi.dob.replace(/[-/]/g, '');
    }

    updateFormData({
      AADHAAR: aadhaarData.aadhaarNumber || '',
      PHOTO_BASE64: aadhaarData.image ? `data:image/jpeg;base64,${aadhaarData.image}` : '',
      GENDER: poi.gender || '',
      FATHER_SPOUSE_NAME: poi.fatherName || '',
      // Address from Aadhaar
      ADDRESS_LINE: [poa.house, poa.street, poa.landmark, poa.locality].filter(Boolean).join(', '),
      CITY: poa.vtcName || poa.subDistrict || '',
      DISTRICT: poa.district || '',
      PIN_CODE: poa.pincode || '',
      STATE: poa.state || '',
      PROOF_OF_ADDRESS: 'Aadhaar Card',
      // Copy to permanent address as well
      PERM_ADDRESS: [poa.house, poa.street, poa.landmark, poa.locality].filter(Boolean).join(', '),
      PERM_CITY: poa.vtcName || poa.subDistrict || '',
      PERM_DISTRICT: poa.district || '',
      PERM_PIN: poa.pincode || '',
      PERM_STATE: poa.state || '',
      PLACE_OF_BIRTH: poa.vtcName || poa.district || '',
      PLACE: poa.vtcName || poa.district || '',
    });

    navigation.navigate('KycSuccessScreen', { aadhaarData });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.topBackButton}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Aadhaar Details</Text>
        <Text style={styles.subtitle}>Please confirm your fetched details.</Text>

        <View style={styles.card}>
          {aadhaarData.image ? (
            <Image
              source={{ uri: `data:image/jpeg;base64,${aadhaarData.image}` }}
              style={styles.profileImage}
            />
          ) : (
            <View style={[styles.profileImage, styles.placeholderImage]} />
          )}

          <View style={styles.detailRow}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value}>{aadhaarData.proofOfIdentity?.name || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.label}>Date of Birth</Text>
            <Text style={styles.value}>{aadhaarData.proofOfIdentity?.dob || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.label}>Gender</Text>
            <Text style={styles.value}>{aadhaarData.proofOfIdentity?.gender || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <Pressable
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            onPress={handleProceed}
          >
            <Text style={styles.buttonText}>Proceed to KYC</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AadhaarDetailsScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 5, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30, textAlign: 'center' },
  card: { backgroundColor: '#f9f9f9', borderRadius: 12, padding: 20, borderWidth: 1, borderColor: '#eee', alignItems: 'center' },
  profileImage: { width: 100, height: 100, borderRadius: 50, marginBottom: 20, borderWidth: 2, borderColor: '#ddd' },
  placeholderImage: { backgroundColor: '#e0e0e0' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  label: { fontSize: 14, color: '#666', fontWeight: '500', flex: 1 },
  value: { fontSize: 14, color: '#333', fontWeight: 'bold', flex: 2, textAlign: 'right' },
  actionButtons: { marginTop: 30 },
  button: { backgroundColor: '#0288d1', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});