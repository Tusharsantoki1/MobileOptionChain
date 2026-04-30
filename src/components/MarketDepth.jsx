import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMarketData } from '../hooks/useMarketData';

const MarketDepth = React.memo(({ secid, initialBids, initialAsks }) => {
  const { data } = useMarketData(secid);
  console.log("marketdepth.jsx");
  

  const bids = data?.bids || initialBids;
  const asks = data?.asks || initialAsks;

  // Helper function to guarantee exactly 5 rows are always shown
  const getPaddedData = (dataArray) => {
    const arr = Array.isArray(dataArray) ? dataArray : [];
    const padded = [...arr];
    while (padded.length < 5) {
      padded.push({ P: '--', Q: '--', C: '--' });
    }
    return padded.slice(0, 5);
  };

  const currentBids = getPaddedData(bids);
  const currentAsks = getPaddedData(asks);

  return (
    <View style={styles.depthContainer}>
      <View style={styles.depthColumn}>
        <View style={styles.depthHeader}>
          <Text style={[styles.depthHeaderText, { flex: 1 }]}>Ord</Text>
          <Text style={[styles.depthHeaderText, { flex: 1.5 }]}>Qty</Text>
          <Text style={[styles.depthHeaderText, { flex: 1.5, textAlign: 'right' }]}>Bid</Text>
        </View>
        {currentBids.map((bid, index) => (
          <View key={`bid-${index}`} style={styles.depthRow}>
            <Text style={[styles.bidText, { flex: 1 }]}>{bid.C || '--'}</Text>
            <Text style={[styles.bidText, { flex: 1.5 }]}>{bid.Q || '--'}</Text>
            <Text style={[styles.bidText, { flex: 1.5, textAlign: 'right' }]}>{bid.P || '--'}</Text>
          </View>
        ))}
      </View>
      <View style={styles.depthColumn}>
        <View style={styles.depthHeader}>
          <Text style={[styles.depthHeaderText, { flex: 1.5 }]}>Ask</Text>
          <Text style={[styles.depthHeaderText, { flex: 1.5, textAlign: 'right' }]}>Qty</Text>
          <Text style={[styles.depthHeaderText, { flex: 1, textAlign: 'right' }]}>Ord</Text>
        </View>
        {currentAsks.map((ask, index) => (
          <View key={`ask-${index}`} style={styles.depthRow}>
            <Text style={[styles.askText, { flex: 1.5 }]}>{ask.P || '--'}</Text>
            <Text style={[styles.askText, { flex: 1.5, textAlign: 'right' }]}>{ask.Q || '--'}</Text>
            <Text style={[styles.askText, { flex: 1, textAlign: 'right' }]}>{ask.C || '--'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
});

export default MarketDepth;

const styles = StyleSheet.create({
  depthContainer: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 10, gap: 15 },
  depthColumn: { flex: 1 },
  depthHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: '#ddd',
    paddingBottom: 5,
    marginBottom: 5,
  },
  depthHeaderText: {
    fontSize: 12,
    color: '#666',
    fontWeight: 'bold',
  },
  depthRow: { flexDirection: 'row', marginBottom: 4 },
  bidText: { fontSize: 13, color: '#4caf50' },
  askText: { fontSize: 13, color: '#f44336' },
});
