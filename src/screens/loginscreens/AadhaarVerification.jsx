import { useNavigation } from '@react-navigation/native';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const AadhaarVerification = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);
  const [authUrl, setAuthUrl] = useState(null);
  const [txnId, setTxnId] = useState(null);
  const [kycLoading, setKycLoading] = useState(false);
  
  const txnIdRef = useRef(null);
  const isVerifyingRef = useRef(false);

  const handleContinue = async () => {
    try {
      setLoading(true);
      const response = await fetch('https://in.staging.decentro.tech/v2/kyc/sso/digilocker/session', {
        method: 'POST',
        headers: {
          'client_id': 'deltax123',
          'client_secret': 'BWawAYwgSrmS4kFcJ4DHcAYtJUOzcHKb',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reference_id: `ref-${Date.now()}`,
          consent: true,
          purpose: "KYC verification for customer onboarding",
          redirect_url: "app://callback" // Custom URI scheme to redirect back to app
        })
      });

      const result = await response.json();
      console.log("result :",result);
      
      if (result.responseCode === 'S00000' && result.data?.authorizationUrl) {
        txnIdRef.current = result.decentroTxnId;
        isVerifyingRef.current = false; // Reset the lock for a new session
        setTxnId(result.decentroTxnId);
        
        console.log("Decentro Txn ID:", result.decentroTxnId);
        
        setAuthUrl(result.data.authorizationUrl);
      } else {
        Alert.alert('Error', result.message || 'Failed to initiate Aadhaar session');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong while connecting to the server.');
    } finally {
      setLoading(false);
    }
  };

  const verifyKycDetails = async () => {
    try {
      setKycLoading(true);
      const currentTxnId = txnIdRef.current;
      console.log(":>>>>>>", currentTxnId);
        
      // 1. Fetch EAadhaar Data
      const aadhaarRes = await fetch(`https://in.staging.decentro.tech/v2/kyc/sso/digilocker/${currentTxnId}/eaadhaar`, {
        method: 'POST',
        headers: {
          'client_id': 'deltax123',
          'client_secret': 'BWawAYwgSrmS4kFcJ4DHcAYtJUOzcHKb',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reference_id: `ref-aadhaar-${Date.now()}`,
          consent: true,
          purpose: "Aadhaar KYC verification for customer onboarding",
          generate_pdf: true,
          generate_xml: false
        })
      });
      const aadhaarResult = await aadhaarRes.json();
      

      try {
        // 2. Revoke DigiLocker session
        const revokeRes = await fetch(`https://in.staging.decentro.tech/v2/kyc/sso/digilocker/session/${currentTxnId}`, {
          method: 'DELETE',
          headers: {
            'client_id': 'deltax123',
            'client_secret': 'BWawAYwgSrmS4kFcJ4DHcAYtJUOzcHKb',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            consent: true,
            purpose: "To revoke DigiLocker session",
            reference_id: `ref-revoke-${Date.now()}`
          })
        });
        const revokeResult = await revokeRes.json();
        console.log("Revoke Session Result:", revokeResult);
      } catch (revokeError) {
        console.error("Error revoking session:", revokeError);
      }

      if (aadhaarResult.responseCode === 'S00000' || aadhaarResult.status === 'SUCCESS') {
        navigation.navigate('AadhaarDetailsScreen', { aadhaarData: aadhaarResult.data });
      } else {
        Alert.alert('KYC Failed', aadhaarResult.message || 'Failed to verify Aadhaar details.');
      }
    } catch (error) {
      console.error("KYC Verification Error:", error);
      Alert.alert('Error', 'An error occurred during KYC verification.');
    } finally {
      isVerifyingRef.current = false;
      setKycLoading(false);
    }
  };

  if (kycLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#0288d1" style={{ marginBottom: 20 }} />
        <Text style={styles.kycLoadingText}>Please wait till we verify your KYC details</Text>
        <Text style={styles.kycSubLoadingText}>It usually takes a min or less</Text>
      </SafeAreaView>
    );
  }

  if (authUrl) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => setAuthUrl(null)} style={styles.topBackButton}>
            <Text style={styles.backArrow}>←</Text>
          </Pressable>
          <Text style={styles.headerTitle}>DigiLocker Verification</Text>
        </View>
        <WebView
          source={{ uri: authUrl }}
          originWhitelist={['*']}
          userAgent="Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.91 Mobile Safari/537.36"
          onHttpError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('WebView HTTP Error: ', nativeEvent.statusCode, nativeEvent.url);
            Alert.alert('HTTP Error', `Server returned status code: ${nativeEvent.statusCode}`);
          }}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('WebView Error: ', nativeEvent);
          }}
          onShouldStartLoadWithRequest={(request) => {
            // Intercept the redirect URL
            if (request.url.startsWith('app://callback')) {
              if (!isVerifyingRef.current) {
                isVerifyingRef.current = true; // Lock it so it doesn't double-fire
                setAuthUrl(null);
                verifyKycDetails();
              }
              return false; // Prevent WebView from trying to load this custom scheme
            }
            return true; // Allow WebView to load all other normal URLs
          }}
          startInLoadingState={true}
          incognito={true}
          cacheEnabled={false}
          renderLoading={() => <ActivityIndicator size="large" color="#0288d1" style={styles.loaderWebView} />}
          style={{ flex: 1 }}
        />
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
        <Text style={styles.title}>Aadhaar Verification</Text>
        <Text style={styles.subtitle}>Please verify your identity using your Aadhaar number to complete KYC.</Text>

        <View style={styles.actionButtons}>
          <Pressable
            style={({ pressed }) => [styles.button, styles.confirmButton, pressed && styles.buttonPressed]}
            onPress={handleContinue}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>Continue using Aadhaar</Text>
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default AadhaarVerification;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', marginLeft: 15, color: '#333' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 40, textAlign: 'center' },
  actionButtons: { marginTop: 20 },
  button: { paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  confirmButton: { backgroundColor: '#0288d1' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  loaderWebView: { position: 'absolute', top: '50%', left: '50%', marginLeft: -18, marginTop: -18 },
  centerContent: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  kycLoadingText: { fontSize: 20, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 10 },
  kycSubLoadingText: { fontSize: 16, color: '#666', textAlign: 'center' },
});
