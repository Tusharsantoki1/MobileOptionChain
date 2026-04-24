/**
 * ChartScreen.jsx
 *
 * Renders TradingView Advanced Charts with your live WebSocket datafeed.
 * - Loads the chart in a WebView pointing to your local server
 * - Passes the selected symbol and instrument ID via URL params
 */

import { useNavigation, useRoute } from "@react-navigation/native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

export default function ChartScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { symbol, id } = route.params;

  // Pass symbol and secId as query params so chart.html can subscribe to the right instrument
  const chartUrl = `http://192.168.28.14:3000/chart?symbol=${encodeURIComponent(symbol)}&secId=${encodeURIComponent(id)}`;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>{symbol}</Text>
      </View>

      <WebView
        source={{ uri: chartUrl }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={["*"]}
        style={{ flex: 1 }}
        onError={(e) => console.error("[ChartScreen] WebView error:", e.nativeEvent)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0d0d0d" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#141414",
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a2a",
  },
  backButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#1e1e1e",
    borderRadius: 6,
    marginRight: 14,
  },
  backText: { color: "#e0e0e0", fontSize: 14, fontWeight: "600" },
  title: { color: "#ffffff", fontSize: 17, fontWeight: "700" },
});