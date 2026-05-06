import { useNavigation, useRoute } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKycForm } from '../../context/KycFormContext';

const KycSuccessScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const aadhaarData = route.params?.aadhaarData || {};
  const aadhaarImageBase64 = aadhaarData.image || null;
  const { updateFormData } = useKycForm();

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [showCamera, setShowCamera] = useState(false);
  const [selfieBase64, setSelfieBase64] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isTakingPicture, setIsTakingPicture] = useState(false);

  const cameraRef = useRef(null);

  const handleProceed = async () => {
    setIsLoading(true);
    try {
      // 1. Request Location Permission
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
      if (locationStatus !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required for KYC.');
        setIsLoading(false);
        return;
      }

      // 2. Request Camera Permission
      if (!cameraPermission?.granted) {
        const { status: cameraStatus } = await requestCameraPermission();
        if (cameraStatus !== 'granted') {
          Alert.alert('Permission Denied', 'Camera permission is required to take a selfie.');
          setIsLoading(false);
          return;
        }
      }

      // 3. Show Camera
      setShowCamera(true);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Something went wrong while requesting permissions.');
    } finally {
      setIsLoading(false);
    }
  };

  const takePicture = async () => {
    if (cameraRef.current && !isTakingPicture) {
      setIsTakingPicture(true);
      try {
        // Capture the image in base64 format
        const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.5 });
        setSelfieBase64(photo.base64); // Store base64 in variable
        setShowCamera(false); // Close camera
      } catch (error) {
        console.error("Error capturing selfie:", error);
        Alert.alert('Error', 'Failed to capture selfie. Please try again.');
      } finally {
        setIsTakingPicture(false);
      }
    }
  };

  const handleSubmitAndVerify = async () => {
    setIsLoading(true);
    try {
      // 1. Passive Liveness Check
      const livenessRes = await fetch('https://in.staging.decentro.tech/v3/kyc/farsight/liveness/passive', {
        method: 'POST',
        headers: {
          'client_id': 'deltax123',
          'client_secret': 'BWawAYwgSrmS4kFcJ4DHcAYtJUOzcHKb',
          'module_secret': 'Gxfh7AXTZICLZxFIaLXrC2qzpYS6CtUT',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reference_id: `ref-live-${Date.now()}`,
          consent: true,
          purpose: "KYC verification for onboarding",
          image: selfieBase64
        })
      });
      const livenessResult = await livenessRes.json();

      if (livenessResult.data.status !== 'SUCCESS' || livenessResult.data?.live !== true) {
        Alert.alert('Liveness Check Failed', 'Failed to verify live photo. Please retake your selfie in a well-lit area.');
        setSelfieBase64(null);
        return;
      }

      // 2. Face Match
      if (!aadhaarImageBase64) {
        Alert.alert('Error', 'Aadhaar image not found. Cannot perform face match.');
        return;
      }

      const matchRes = await fetch('https://in.staging.decentro.tech/v3/kyc/farsight/face-match', {
        method: 'POST',
        headers: {
          'client_id': 'deltax123',
          'client_secret': 'BWawAYwgSrmS4kFcJ4DHcAYtJUOzcHKb',
          'module_secret': 'Gxfh7AXTZICLZxFIaLXrC2qzpYS6CtUT',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reference_id: `ref-match-${Date.now()}`,
          consent: true,
          purpose: "Matching face with Aadhaar for KYC",
          threshold: 70,
          images: [aadhaarImageBase64, selfieBase64]
        })
      });
      const matchResult = await matchRes.json();


      if (matchResult.status === 'SUCCESS' && matchResult.data?.[0]?.status === 'SUCCESS') {
        // Store selfie in KYC context
        updateFormData({ SELFIE_BASE64: selfieBase64 });
        Alert.alert('Verification Successful', 'Your KYC verification is complete.', [{ text: 'OK', onPress: () => navigation.replace('SignatureScreen') }], { cancelable: false });
      } else {
        Alert.alert('Face Match Failed', 'Your selfie does not match your Aadhaar photo. Please retake the selfie.');
        setSelfieBase64(null);
      }
    } catch (error) {
      console.error('Verification Error:', error);
      Alert.alert('Error', 'An error occurred during verification. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading && selfieBase64) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0288d1" />
        <Text style={styles.loadingText}>Verifying your selfie...</Text>
        <Text style={styles.loadingSubText}>Please wait while we check your liveness and face match.</Text>
      </SafeAreaView>
    );
  }

  if (showCamera) {
    return (
      <SafeAreaView style={styles.cameraContainer}>
        <View style={styles.cameraCircleWrapper}>
          <CameraView
            style={styles.camera}
            facing="front"
            ref={cameraRef}
          />
        </View>

        {/* Capture Controls */}
        <View style={styles.cameraControls}>
          <Pressable style={styles.captureButton} onPress={takePicture} disabled={isTakingPicture}>
            <View style={styles.captureButtonInner} />
          </Pressable>
        </View>

        {/* Close Camera Button */}
        <Pressable style={styles.closeCameraButton} onPress={() => setShowCamera(false)}>
          <Text style={styles.closeCameraText}>Cancel</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.topBackButton}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Take a Selfie</Text>
        <Text style={styles.subtitle}>This is for your KYC verification</Text>

        {selfieBase64 ? (
          <View style={styles.previewContainer}>
            <Image
              source={{ uri: `data:image/jpeg;base64,${selfieBase64}` }}
              style={styles.selfiePreview}
            />
            <Text style={styles.successText}>Selfie Captured Successfully!</Text>
            <Pressable onPress={() => setSelfieBase64(null)}>
              <Text style={styles.retakeText}>Retake Selfie</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.instructionsContainer}>
            <View style={styles.instructionRow}>
              <Text style={styles.instructionDot}>1)</Text>
              <Text style={styles.instructionText}>Make sure you are in a well lit area.</Text>
            </View>
            <View style={styles.instructionRow}>
              <Text style={styles.instructionDot}>2)</Text>
              <Text style={styles.instructionText}>Take off your mask, glasses and cap.</Text>
            </View>
            <View style={styles.instructionRow}>
              <Text style={styles.instructionDot}>3)</Text>
              <Text style={styles.instructionText}>Make sure you are taking your own selfie, avoid crowded places.</Text>
            </View>
          </View>
        )}

        <View style={styles.actionButtons}>
          <Pressable
            style={({ pressed }) => [
              styles.button,
              (pressed || isLoading) && styles.buttonPressed
            ]}
            onPress={selfieBase64 ? handleSubmitAndVerify : handleProceed}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Loading...' : (selfieBase64 ? 'Submit & Continue' : 'Proceed')}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default KycSuccessScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'white', paddingHorizontal: 24 },
  loadingText: { fontSize: 20, fontWeight: 'bold', color: '#333', marginTop: 20, textAlign: 'center' },
  loadingSubText: { fontSize: 16, color: '#666', marginTop: 10, textAlign: 'center' },
  cameraContainer: { flex: 1, backgroundColor: 'black', justifyContent: 'center', alignItems: 'center' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },

  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 40 },

  instructionsContainer: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 40,
  },
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  instructionDot: {
    fontSize: 16,
    color: '#0288d1',
    fontWeight: 'bold',
    marginRight: 10,
    marginTop: 2,
  },
  instructionText: {
    flex: 1,
    fontSize: 16,
    color: '#444',
    lineHeight: 24,
  },

  actionButtons: { marginTop: 'auto', marginBottom: 50 },
  button: { backgroundColor: '#0288d1', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  // Camera Styles
  camera: { flex: 1 },
  cameraCircleWrapper: {
    width: 300,
    height: 300,
    borderRadius: 150,
    overflow: 'hidden',
  },
  cameraControls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'white',
  },
  closeCameraButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 8,
  },
  closeCameraText: { color: 'white', fontWeight: 'bold' },

  // Preview Styles
  previewContainer: { alignItems: 'center', marginVertical: 40 },
  selfiePreview: { width: 200, height: 200, borderRadius: 100, marginBottom: 20, borderWidth: 4, borderColor: '#0288d1' },
  successText: { fontSize: 18, fontWeight: 'bold', color: '#4caf50', marginBottom: 15 },
  retakeText: { fontSize: 16, color: '#0288d1', fontWeight: 'bold', textDecorationLine: 'underline' }
});
