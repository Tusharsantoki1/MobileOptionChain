import { useNavigation } from '@react-navigation/native';
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SignatureScreen from 'react-native-signature-canvas';
import { useKycForm } from '../../context/KycFormContext';

const SignatureScreenCapture = () => {
  const navigation = useNavigation();
  const signatureRef = useRef(null);
  const [signature, setSignature] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { updateFormData } = useKycForm();

  // Called when the user hits 'Proceed' and signature is successfully captured
  const handleSignature = (sig) => {
    setSignature(sig);
    // Store signature base64 in KYC context
    updateFormData({ SIGNATURE_BASE64: sig });
    // Now you have the base64 signature image in `sig`
    // TODO: You can make an API call here to submit the signature to your backend
    navigation.replace('EsignScreen');
  };

  const handleEmpty = () => {
    setIsSubmitting(false);
  };

  const handleClear = () => {
    if (signatureRef.current) {
      signatureRef.current.clearSignature();
    }
    setSignature(null);
    setIsSubmitting(false);
  };

  const handleConfirm = () => {
    if (signatureRef.current && !isSubmitting) {
      setIsSubmitting(true);
      // This triggers the onOK callback in the SignatureScreen component
      signatureRef.current.readSignature();
    }
  };

  // Customizing the injected WebView canvas style to look modern and minimal
  const webStyle = `
    .m-signature-pad {
      box-shadow: none;
      border: none;
      background-color: transparent;
    }
    .m-signature-pad--body {
      border: none;
    }
    .m-signature-pad--footer {
      display: none;
      margin: 0px;
    }
    body,html {
      width: 100%; height: 100%; background-color: transparent;
    }
  `;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.topBackButton}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
      </View>
      
      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Add your signature</Text>
          <Text style={styles.subtitle}>Please sign in the box provided below.</Text>
        </View>

        <View style={styles.signatureWrapper}>
          <SignatureScreen
            ref={signatureRef}
            onOK={handleSignature}
            onEmpty={handleEmpty}
            webStyle={webStyle}
            autoClear={false}
            imageType="image/png"
            backgroundColor="rgba(255,255,255,0)" // Transparent background
            penColor="#000000"
          />
        </View>

        <View style={styles.resetContainer}>
          <Pressable onPress={handleClear} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.resetText}>Clear Signature</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Pressable
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            onPress={handleConfirm}
            disabled={isSubmitting}
          >
            <Text style={styles.buttonText}>{isSubmitting ? 'Processing...' : 'Proceed'}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default SignatureScreenCapture;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  headerContainer: { marginBottom: 30 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#666' },
  signatureWrapper: { flex: 1, maxHeight: 300, backgroundColor: '#f9f9f9', borderRadius: 12, borderWidth: 1.5, borderColor: '#e0e0e0', overflow: 'hidden', marginBottom: 15 },
  resetContainer: { alignItems: 'flex-end', marginBottom: 30 },
  resetText: { fontSize: 15, color: '#0288d1', fontWeight: '600' },
  footer: { marginTop: 'auto', marginBottom: 50 },
  button: { backgroundColor: '#0288d1', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});