import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const EsignScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const handleProceed = () => {
    navigation.replace('EsignWebViewScreen');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.topBackButton}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
      </View>
      
      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>eSign application</Text>
          <Text style={styles.subtitle}>One last step!</Text>
        </View>

        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionText}>
            You are about to electronically sign your account opening application.
            Click the button below to proceed to the eSign portal.
          </Text>
        </View>

        <View style={styles.footer}>
          <Pressable
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            onPress={handleProceed}
          >
            <Text style={styles.buttonText}>Proceed to eSign</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default EsignScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  topBar: { paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center' },
  topBackButton: { padding: 4 },
  backArrow: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  headerContainer: { marginBottom: 30 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#666' },
  instructionsContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  instructionText: { fontSize: 16, color: '#444', textAlign: 'center', lineHeight: 24 },
  footer: { marginTop: 'auto', marginBottom: 50 },
  button: { backgroundColor: '#0288d1', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
