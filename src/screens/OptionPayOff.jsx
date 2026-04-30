import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useBasket } from '../context/BasketContext';
import { MultiTradeInstrumentIDs } from '../data/instrumentid';
import { lotsize as instrumentLotSizes } from '../data/lotsize';
import { useMarketData } from '../hooks/useMarketData';

const OptionPayOff = () => {
  const navigation = useNavigation();
  const { basketItems } = useBasket();

  // Extract unique instruments and manage selected filter
  const instruments = useMemo(() => [...new Set(basketItems.map(item => item.symbol))], [basketItems]);
  const [selectedInstrument, setSelectedInstrument] = useState(null);

  useEffect(() => {
    // Default to the first instrument if none is selected or the selected one is no longer in the basket
    if (instruments.length > 0 && (!selectedInstrument || !instruments.includes(selectedInstrument))) {
      setSelectedInstrument(instruments[0]);
    }
  }, [instruments, selectedInstrument]);

  // Filter basket items by selected instrument for calculations
  const filteredBasketItems = useMemo(() => {
    return basketItems.filter(item => item.symbol === selectedInstrument);
  }, [basketItems, selectedInstrument]);

  const secId = selectedInstrument ? MultiTradeInstrumentIDs[selectedInstrument] : null;
  const { data: marketData } = useMarketData(secId);
  const currentUnderlyingPrice = marketData?.ltp || 0;

  // Calculate payoff data points
  const { dataPoints, maxProfitLabel, maxLossLabel, breakevens } = useMemo(() => {
    if (!filteredBasketItems || filteredBasketItems.length === 0) {
      return { dataPoints: [], maxProfitLabel: 'N/A', maxLossLabel: 'N/A', breakevens: [] };
    }

    const strikes = filteredBasketItems.map(item => Number(item.strike));
    const minStrike = Math.min(...strikes);
    const maxStrike = Math.max(...strikes);

    // Add a margin to the left and right of our outer strikes
    const margin = Math.max((maxStrike - minStrike) * 2, minStrike * 0.2);
    const startPrice = Math.max(0, minStrike - margin);
    const endPrice = maxStrike + margin;

    const steps = 1000;
    const stepSize = (endPrice - startPrice) / steps;

    const points = [];
    let calculatedMaxProfit = -Infinity;
    let calculatedMaxLoss = Infinity;

    for (let i = 0; i <= steps; i++) {
      const currentPrice = startPrice + (i * stepSize);

      // Sum up the P&L for each filtered leg in the basket at the `currentPrice`
      const totalPnL = filteredBasketItems.reduce((total, item) => {
        const strike = Number(item.strike);
        const ltp = Number(item.ltp);
        const numberOfLots = Number(item.lotSize);
        const isBuy = item.side === 'Buy';
        const isCE = item.type === 'CE';

        // Get the actual quantity per lot for the specific instrument
        const quantityPerLot = instrumentLotSizes[item.symbol] || 1;

        let intrinsicValue = 0;
        if (isCE) {
          intrinsicValue = Math.max(0, currentPrice - strike); // Call payoff
        } else {
          intrinsicValue = Math.max(0, strike - currentPrice); // Put payoff
        }

        let legPnL = 0;
        if (isBuy) {
          legPnL = (intrinsicValue - ltp) * numberOfLots * quantityPerLot;
        } else {
          legPnL = (ltp - intrinsicValue) * numberOfLots * quantityPerLot;
        }

        return total + legPnL;
      }, 0);

      points.push({ x: currentPrice, y: totalPnL });
      if (totalPnL > calculatedMaxProfit) calculatedMaxProfit = totalPnL;
      if (totalPnL < calculatedMaxLoss) calculatedMaxLoss = totalPnL;
    }

    // Helper to calculate PnL at a specific price for theoretical extremes
    const calcPnLAt = (price) => {
      return filteredBasketItems.reduce((total, item) => {
        const strike = Number(item.strike);
        const ltp = Number(item.ltp);
        const numberOfLots = Number(item.lotSize);
        const quantityPerLot = instrumentLotSizes[item.symbol] || 1;
        const isBuy = item.side === 'Buy';
        const isCE = item.type === 'CE';

        let intrinsicValue = isCE ? Math.max(0, price - strike) : Math.max(0, strike - price);
        let legPnL = isBuy ? (intrinsicValue - ltp) : (ltp - intrinsicValue);

        return total + (legPnL * numberOfLots * quantityPerLot);
      }, 0);
    };

    // Check PnL at zero to capture max profit/loss for put options that might be outside the chart range
    const pnlAtZero = calcPnLAt(0);
    if (pnlAtZero > calculatedMaxProfit) calculatedMaxProfit = pnlAtZero;
    if (pnlAtZero < calculatedMaxLoss) calculatedMaxLoss = pnlAtZero;

    let displayMaxProfit = calculatedMaxProfit > 0 ? ` ₹${calculatedMaxProfit.toFixed(2)}` : '₹0.00';
    let displayMaxLoss = calculatedMaxLoss < 0 ? ` ₹${Math.abs(calculatedMaxLoss).toFixed(2)}` : '₹0.00';

    // Evaluate asymptotic behavior using net lots, which is the robust way to determine unlimited risk/reward.
    let netCeQty = 0;
    let netPeQty = 0;

    filteredBasketItems.forEach(item => {
      const qty = Number(item.lotSize);
      if (item.type === 'CE') {
        netCeQty += item.side === 'Buy' ? qty : -qty;
      } else if (item.type === 'PE') {
        netPeQty += item.side === 'Buy' ? qty : -qty;
      }
    });

    if (netCeQty < 0) {
      displayMaxLoss = 'Unlimited';
    } else if (netCeQty > 0) {
      displayMaxProfit = 'Unlimited';
    }

    if (netPeQty < 0) {
      displayMaxLoss = 'Unlimited';
    } else if (netPeQty > 0) {
      displayMaxProfit = 'Unlimited';
    }

    const foundBreakevens = [];
    for (let i = 1; i < points.length; i++) {
      const p1 = points[i - 1];
      const p2 = points[i];
      if (p1.y * p2.y < 0) {
        const exactX = p1.x - p1.y * ((p2.x - p1.x) / (p2.y - p1.y));
        foundBreakevens.push(exactX);
      } else if (p1.y === 0 && (i === 1 || points[i - 2].y !== 0)) {
        foundBreakevens.push(p1.x);
      }
    }

    if (points.length > 1 && points[points.length - 1].y === 0 && points[points.length - 2].y !== 0) {
      foundBreakevens.push(points[points.length - 1].x);
    }

    return { dataPoints: points, maxProfitLabel: displayMaxProfit, maxLossLabel: displayMaxLoss, breakevens: foundBreakevens };

  }, [filteredBasketItems]);

  if (basketItems.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={{ color: 'white' }}>Back</Text>
          </Pressable>
          <Text style={styles.title}>PayOff Graph</Text>
        </View>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>Add items to your basket to see the payoff graph.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const html = `
<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-zoom@2.0.1/dist/chartjs-plugin-zoom.min.js"></script>
    <style>
      html, body { margin: 0; padding: 0; background-color: white; height: 100%; width: 100%; font-family: sans-serif; }
      #chart-container { position: relative; height: 100%; width: 100%; padding: 15px; box-sizing: border-box; }
      .zoom-controls { position: absolute; top: 20px; right: 20px; display: flex; gap: 8px; z-index: 10; }
      .zoom-btn { padding: 6px 12px; background-color: #ffffff; border: 1px solid #ccc; border-radius: 4px; cursor: pointer; font-size: 16px; font-weight: bold; color: #333; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
      .zoom-btn:active { background-color: #e0e0e0; }
      #resetZoomBtn { display: none; font-size: 14px; font-weight: normal; }
    </style>
  </head>
  <body>
    <div id="chart-container">
      <canvas id="payoffChart"></canvas>
      <div class="zoom-controls">
        <button class="zoom-btn" id="zoomOutBtn">-</button>
        <button class="zoom-btn" id="zoomInBtn">+</button>
        <button class="zoom-btn" id="resetZoomBtn">Reset</button>
      </div>
    </div>
    <script>
      const ctx = document.getElementById('payoffChart').getContext('2d');
      const dataPoints = ${JSON.stringify(dataPoints)};
      
      const payoffChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: dataPoints.map(d => d.x.toFixed(2)),
          datasets: [{
            label: 'Estimated P&L',
            data: dataPoints.map(d => d.y),
            borderColor: '#0288d1',
            borderWidth: 2,
            pointRadius: 0,
            fill: false,
            tension: 0.1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { intersect: false, mode: 'index' },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function(context) {
                  return 'P&L: ₹' + context.parsed.y.toFixed(2);
                }
              }
            },
            zoom: {
              pan: {
                enabled: true,
                mode: 'x',
                threshold: 5,
              },
              zoom: {
                pinch: {
                  enabled: true // for mobile
                },
                wheel: {
                  enabled: true // for mouse wheel
                },
                mode: 'x',
                onZoomComplete: ({chart}) => {
                  document.getElementById('resetZoomBtn').style.display = chart.isZoomedOrPanned() ? 'block' : 'none';
                }
              }
            }
          },
          scales: {
            x: {
              title: { display: true, text: 'Underlying Price at Expiry' },
              ticks: { maxTicksLimit: 8 }
            },
            y: {
              title: { display: true, text: 'Profit / Loss' },
              grid: {
                color: (context) => context.tick.value === 0 ? '#000000' : '#e0e0e0',
                lineWidth: (context) => context.tick.value === 0 ? 2 : 1
              }
            }
          }
        }
      });

      document.getElementById('resetZoomBtn').addEventListener('click', () => {
        payoffChart.resetZoom();
        document.getElementById('resetZoomBtn').style.display = 'none';
      });

      document.getElementById('zoomInBtn').addEventListener('click', () => {
        payoffChart.zoom(1.2);
        document.getElementById('resetZoomBtn').style.display = 'block';
      });

      document.getElementById('zoomOutBtn').addEventListener('click', () => {
        payoffChart.zoom(0.8);
        document.getElementById('resetZoomBtn').style.display = 'block';
      });
    </script>
  </body>
</html>
  `;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={{ color: 'white' }}>Back</Text>
        </Pressable>
        <Text style={styles.title}>PayOff Graph</Text>
      </View>

      {instruments.length > 1 && (
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {instruments.map(inst => (
              <Pressable
                key={inst}
                style={[styles.filterButton, selectedInstrument === inst && styles.filterButtonActive]}
                onPress={() => setSelectedInstrument(inst)}
              >
                <Text style={[styles.filterText, selectedInstrument === inst && styles.filterTextActive]}>{inst}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.summaryContainer}>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Max Profit</Text>
          <Text style={[styles.summaryValue, { color: maxProfitLabel === 'Unlimited' || maxProfitLabel.startsWith('') ? '#4caf50' : '#333' }]}>
            {maxProfitLabel}
          </Text>
        </View>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Max Loss</Text>
          <Text style={[styles.summaryValue, { color: maxLossLabel === 'Unlimited' || maxLossLabel.startsWith('') ? '#f44336' : '#333' }]}>
            {maxLossLabel}
          </Text>
        </View>
      </View>

      {breakevens.length > 0 && (
        <View style={styles.summaryContainer}>
          {breakevens.slice(0, 2).map((be, index) => {
            const percent = currentUnderlyingPrice ? (((be - currentUnderlyingPrice) / currentUnderlyingPrice) * 100) : null;
            const label = breakevens.length === 1 ? 'Breakeven' : (index === 0 ? 'Lower Breakeven' : 'Upper Breakeven');
            return (
              <View key={index} style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>{label}</Text>
                <Text style={[styles.summaryValue, { fontSize: 16 }]}>
                  ₹{be.toFixed(2)}
                </Text>
                {percent !== null && (
                  <Text style={{ fontSize: 12, color: percent > 0 ? '#4caf50' : '#f44336', fontWeight: 'bold', marginTop: 2 }}>
                    {percent > 0 ? '+' : ''}{percent.toFixed(2)}%
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      )}


      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webviewContainer}
        javaScriptEnabled={true}
        domStorageEnabled={true}
      />
    </SafeAreaView>
  )
}

export default OptionPayOff

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  topBar: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderColor: '#eee', backgroundColor: 'white' },
  backButton: { padding: 10, backgroundColor: "black", borderRadius: 5, marginRight: 15 },
  title: { fontSize: 18, fontWeight: 'bold' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#888' },
  summaryContainer: { flexDirection: 'row', padding: 15, backgroundColor: 'white', borderBottomWidth: 1, borderColor: '#ddd' },
  summaryBox: { flex: 1, alignItems: 'center' },
  summaryLabel: { fontSize: 14, color: '#666', marginBottom: 4 },
  summaryValue: { fontSize: 18, fontWeight: 'bold' },
  webviewContainer: { flex: 1, backgroundColor: 'white' },
  filterContainer: { flexDirection: 'row', backgroundColor: 'white', paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: '#eee' },
  filterButton: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f0f0f0', marginRight: 10 },
  filterButtonActive: { backgroundColor: '#0288d1' },
  filterText: { color: '#333', fontWeight: '500' },
  filterTextActive: { color: 'white', fontWeight: 'bold' }
});