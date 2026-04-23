// import { useNavigation, useRoute } from '@react-navigation/native';
// import React from 'react';
// import { Pressable, StyleSheet, Text, View } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { WebView } from 'react-native-webview';


// export default function ChartScreen() {
//   const navigation = useNavigation();
//   const route = useRoute();
//   const { symbol } = route.params;

//     const html = `
// <!DOCTYPE html>
// <html>
//   <head>
//     <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
//     <style>
//       html, body {
//         margin: 0;
//         padding: 0;
//         height: 100%;
//         width: 100%;
//         background-color: black;
//       }
//       #tv_chart_container {
//         height: 100%;
//         width: 100%;
//       }
//     </style>
//     <script src="https://s3.tradingview.com/tv.js"></script>
//   </head>

//   <body>
//     <div id="tv_chart_container"></div>

//     <script>
//       new TradingView.widget({
//         "container_id": "tv_chart_container",
//         "symbol": "${symbol}",
//         "interval": "5",
//         "width": "100%",
//         "height": "100%",
//         "theme": "dark",
//         "style": "1",
//         "locale": "en",
//         "toolbar_bg": "#000000",
//         "hide_top_toolbar": false,
//         "hide_side_toolbar": false,
//         "allow_symbol_change": true
//       });
//     </script>
//   </body>
// </html>
// `;

//   return (
//     <SafeAreaView style={styles.container}>
//       <View style={styles.topBar}>
//         <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
//           <Text style={{ color: 'white' }}>Back</Text>
//         </Pressable>
//         <Text style={styles.title}>{symbol} Chart</Text>
//       </View>
//       <WebView
//         originWhitelist={['*']}
//         source={{ html }}
//         javaScriptEnabled={true}
//         domStorageEnabled={true}
//         scalesPageToFit={false}
//         style={{ flex: 1 }}
//       />
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//     container: { flex: 1, backgroundColor: 'white' },
//     topBar: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderColor: '#eee', backgroundColor: 'white' },
//     backButton: { padding: 10, backgroundColor: "black", borderRadius: 5, marginRight: 15 },
//     title: { fontSize: 18, fontWeight: 'bold' },
// });



import React from "react";
import { WebView } from "react-native-webview";

export default function ChartScreen() {
  return (
   <WebView
  source={{ uri: "http://192.168.28.14:3000/chart" }}
  javaScriptEnabled={true}
  domStorageEnabled={true}
  originWhitelist={["*"]}
  style={{ flex: 1 }}
/>
  );
}