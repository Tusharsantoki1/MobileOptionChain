/**
 * ChartScreen.jsx
 *
 * Renders TradingView Advanced Charts with your live WebSocket datafeed.
 * - Loads the chart in a WebView pointing to your local server
 * - Passes the selected symbol and instrument ID via URL params
 * - Supports both cash/index and FNO option charts
 */

import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { useMarketContext } from "../hooks/marketSocket";

export default function ChartScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    symbol,          // For FNO: security_description e.g. "NIFTY26MAY24100CE"
    id,              // secId for WS ticks
    isFNO = false,   // true when this is an option chart
    fnoExchange,     // raw exchange from JSON e.g. "NSEFO" or "BSEFO"
    optionType,      // "CE" or "PE"
    underlyingSymbol,// e.g. "NIFTY" – shown in the header
  } = route.params;

  const webViewRef = useRef(null);
  const { subscribe, addSymbol } = useMarketContext();

  // Display name in the top bar
  const displayName = isFNO
    ? `${underlyingSymbol || ''} ${symbol}`
    : symbol;

  // Build chart URL – send all relevant params so chart.html can pick the right API
  const chartUrl = (() => {
    const base = `http://192.168.28.14:3000/chart`;
    const params = new URLSearchParams({
      symbol:  symbol || '',
      secId:   id     || '',
      isFNO:   isFNO  ? '1' : '0',
    });
    if (isFNO) {
      // Map "NSEFO" → "NSE", "BSEFO" → "BSE" for the Groww FNO URL
      const growwExchange = fnoExchange?.startsWith('BSE') ? 'BSE' : 'NSE';
      params.set('fnoExchange', growwExchange);
      params.set('optionType',  optionType || 'CE');
    }
    return `${base}?${params.toString()}`;
  })();

  useEffect(() => {
    if (!id) return;

    // For FNO options the exchange in the WS is FO (NSEFO/BSEFO)
    // For cash the exchange is NSECM/BSECM
    let wsExchange;
    if (isFNO) {
      wsExchange = fnoExchange || 'NSEFO';
    } else {
      wsExchange = (symbol === 'BANKEX' || symbol === 'SENSEX') ? 'BSECM' : 'NSECM';
    }

    addSymbol(wsExchange, id);

    const unsubscribe = subscribe(id, (data) => {
      if (webViewRef.current && data.ltp) {
        const script = `if (window.onNativeTick) window.onNativeTick(${data.ltp}, ${data.vol || 0}); true;`;
        webViewRef.current.injectJavaScript(script);
      }
    });

    return () => unsubscribe();
  }, [id, symbol, isFNO, fnoExchange, subscribe, addSymbol]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>{displayName}</Text>
        {isFNO && (
          <View style={[styles.badge, optionType === 'CE' ? styles.ceBadge : styles.peBadge]}>
            <Text style={styles.badgeText}>{optionType}</Text>
          </View>
        )}
      </View>

      <WebView
        ref={webViewRef}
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
  title: { color: "#ffffff", fontSize: 15, fontWeight: "700", flex: 1 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 5,
    marginLeft: 8,
  },
  ceBadge: { backgroundColor: "#4caf50" },
  peBadge: { backgroundColor: "#f44336" },
  badgeText: { color: "#fff", fontSize: 13, fontWeight: "bold" },
});