import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useKycForm } from '../../context/KycFormContext';

const EsignWebViewScreen = () => {
  const navigation = useNavigation();
  const { getHtmlFormData } = useKycForm();

  const handleFinish = () => {
    // Final step, navigate to the main application
    navigation.replace('App');
  };

  /**
   * Build a JS snippet that overwrites the FORM_DATA object inside the HTML
   * and re-triggers the onload renderer so all fields are populated with
   * the real data collected during the KYC flow.
   */
  const buildInjectedJs = () => {
    const data = getHtmlFormData();
    return `
      (function() {
        try {
          // Override the placeholder FORM_DATA with real values from the context
          FORM_DATA = ${JSON.stringify(data)};

          // Re-run the named render function to update all fields
          if (typeof renderForm === 'function') {
            renderForm();
          }
        } catch(e) {
          // Silently ignore — the HTML will still render with defaults
        }
      })();
      true; // required by WebView
    `;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.topBackButton}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Review eSign Document</Text>
      </View>

      <View style={styles.content}>
        <WebView
          source={require('../../data/zerodha_complete.html')}
          originWhitelist={['*']}
          style={styles.webview}
          showsVerticalScrollIndicator={false}
          injectedJavaScript={buildInjectedJs()}
          javaScriptEnabled={true}
        />
      </View>

      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          onPress={handleFinish}
        >
          <Text style={styles.buttonText}>Submit & Finish</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default EsignWebViewScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', marginLeft: 15, color: '#333' },
  content: { flex: 1 },
  webview: { flex: 1, backgroundColor: 'transparent' },
  footer: { paddingHorizontal: 24, paddingVertical: 20, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  button: { backgroundColor: '#0288d1', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
