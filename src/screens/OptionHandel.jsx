import { useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useBasket } from '../context/BasketContext';
import { useOptionData } from '../hooks/useOptionData';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const OptionHandel = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { symbol, optionData: initialOptionData, centerLtp: passedCenterLtp } = route.params || {};
  const { data: optionChainData, isLoading, isError, atmStrike, centerLtp, expiryDate } = useOptionData(symbol, passedCenterLtp, false);



  // Find the live updating data for this specific strike from the optionChainData
  const liveOptionData = optionChainData?.find(
    (item) => item.strike === initialOptionData?.strike
  ) || initialOptionData;

  // State to track whether Call (CE) or Put (PE) is selected
  const [selectedType, setSelectedType] = useState('CE');

  // 1. Create a shared value for Reanimated (runs on UI thread)
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const context = useSharedValue(0);

  const SNAP_POINT_HALF = Math.max(SCREEN_HEIGHT - 500, 0);
  const SNAP_POINT_FULL = 50; // Leaves a 50px gap at the top so it still looks like a sheet

  // 2. Animate the sheet sliding up when component mounts
  useEffect(() => {
    translateY.value = withTiming(SNAP_POINT_HALF, { duration: 300 });
  }, []);

  const closeNavigation = () => {
    navigation.goBack();
  };

  const closeSheet = (callback) => {
    translateY.value = withTiming(SCREEN_HEIGHT, { duration: 100 }, (isFinished) => {
      if (isFinished) {
        if (callback && typeof callback === 'function') {
          runOnJS(callback)();
        } else {
          runOnJS(closeNavigation)();
        }
      }
    });
  };

  // 3. Create the gesture responder using React Native Gesture Handler
  const panGesture = Gesture.Pan()
    .onStart(() => {
      context.value = translateY.value;
    })
    .onUpdate((event) => {
      const newTranslateY = context.value + event.translationY;
      translateY.value = Math.max(SNAP_POINT_FULL, newTranslateY); // Prevents dragging above the full screen snap point
    })
    .onEnd((event) => {
      if (event.velocityY > 1000 || translateY.value > SNAP_POINT_HALF + 100) {
        // Slide out and go back
        translateY.value = withTiming(SCREEN_HEIGHT, { duration: 250 }, (isFinished) => {
          if (isFinished) {
            runOnJS(closeNavigation)();
          }
        });
      } else if (event.velocityY < -500 || translateY.value < SNAP_POINT_HALF - 100) {
        // Snap to full screen
        translateY.value = withSpring(SNAP_POINT_FULL, { damping: 20, stiffness: 90 });
      } else {
        // Snap back to half screen
        translateY.value = withSpring(SNAP_POINT_HALF, { damping: 20, stiffness: 90 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
    };
  });

  const { addToBasket } = useBasket();

  // Handle adding to basket
  const handleAddBasket = (side) => {
    const ltp = selectedType === 'CE' ? liveOptionData?.ceLtp : liveOptionData?.peLtp;
    const lotSize = 1; // Automatic 1 lot size

    const order = {
      symbol,
      strike: liveOptionData?.strike,
      type: selectedType,
      side, // 'Buy' or 'Sell'
      lotSize,
      ltp,
    };

    addToBasket(order);
  };

  // Helper function to guarantee exactly 5 rows are always shown
  const getPaddedData = (dataArray) => {
    const arr = Array.isArray(dataArray) ? dataArray : [];
    const padded = [...arr];
    while (padded.length < 5) {
      padded.push({ P: '--', Q: '--', C: '--' });
    }
    return padded.slice(0, 5);
  };

  const currentBids = getPaddedData(selectedType === 'CE' ? liveOptionData?.ceBids : liveOptionData?.peBids);
  const currentAsks = getPaddedData(selectedType === 'CE' ? liveOptionData?.ceAsks : liveOptionData?.peAsks);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.overlay}>
        <Pressable style={styles.background} onPress={closeSheet} />
        <GestureDetector gesture={panGesture}>
          <Animated.View style={[styles.bottomSheet, animatedStyle]}>
            <View style={styles.dragHandleContainer}>
              <View style={styles.dragHandle} />
            </View>
            <Text style={styles.title}>
              {symbol} {expiryDate ? `${expiryDate.substring(0, 5)} ` : ''}{liveOptionData?.strike ? parseInt(liveOptionData.strike) : ''}
            </Text>

            <View style={styles.toggleContainer}>
              <Pressable
                style={[styles.toggleButton, selectedType === 'CE' && styles.activeToggle]}
                onPress={() => setSelectedType('CE')}
              >
                <Text style={[styles.toggleText, selectedType === 'CE' && styles.activeToggleText]}>Call (CE)</Text>
              </Pressable>
              <Pressable
                style={[styles.toggleButton, selectedType === 'PE' && styles.activeToggle]}
                onPress={() => setSelectedType('PE')}
              >
                <Text style={[styles.toggleText, selectedType === 'PE' && styles.activeToggleText]}>Put (PE)</Text>
              </Pressable>
            </View>

            <Text style={[styles.info, selectedType === 'CE' && styles.activeInfo]}>CE LTP: {liveOptionData?.ceLtp?.toFixed(2) ?? 'N/A'}</Text>
            <Text style={[styles.info, selectedType === 'PE' && styles.activeInfo]}>PE LTP: {liveOptionData?.peLtp?.toFixed(2) ?? 'N/A'}</Text>

            {/* Market Depth UI */}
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

            <View style={styles.actionContainer}>
              <View style={styles.buySellContainer}>
                {/* Buy Group */}
                <View style={styles.actionGroup}>
                  <Pressable style={[styles.groupedButton, styles.buyButton]}>
                    <Text style={styles.buttonText}>Buy</Text>
                  </Pressable>
                  <Pressable style={[styles.groupedButton, styles.basketBuy]} onPress={() => handleAddBasket('Buy')}>
                    <Text style={styles.buttonText}>B</Text>
                  </Pressable>
                </View>
                {/* Sell Group */}
                <View style={styles.actionGroup}>
                  <Pressable style={[styles.groupedButton, styles.sellButton]}>
                    <Text style={styles.buttonText}>Sell</Text>
                  </Pressable>
                  <Pressable style={[styles.groupedButton, styles.basketSell]} onPress={() => handleAddBasket('Sell')}>
                    <Text style={styles.buttonText}>B</Text>
                  </Pressable>
                </View>
              </View>
              <Pressable style={[styles.button, styles.chartButton]} onPress={() => navigation.navigate('Chart', { symbol })}>
                <Text style={styles.buttonText}>Chart</Text>
              </Pressable>
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
    </GestureHandlerRootView>
  )
}

export default OptionHandel

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  bottomSheet: {
    backgroundColor: 'white',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
    height: SCREEN_HEIGHT,
    position: 'absolute',
    bottom: 0,
    width: '100%',
  },
  dragHandleContainer: {
    width: '100%',
    alignItems: 'center',
    paddingBottom: 15,
    paddingTop: 5,
  },
  dragHandle: {
    width: 40,
    height: 5,
    backgroundColor: '#ccc',
    borderRadius: 2.5,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  info: {
    fontSize: 16,
    marginBottom: 5,
    color: '#666',
  },
  activeInfo: {
    color: '#000',
    fontWeight: 'bold',
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginVertical: 15,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeToggle: {
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  depthContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
    gap: 15,
  },
  depthColumn: {
    flex: 1,
  },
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
  depthRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  bidText: {
    fontSize: 13,
    color: '#4caf50',
  },
  askText: {
    fontSize: 13,
    color: '#f44336',
  },
  activeToggleText: {
    color: 'black',
  },
  actionContainer: {
    marginTop: 20,
    gap: 15,
  },
  buySellContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  button: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionGroup: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 8,
    overflow: 'hidden',
  },
  groupedButton: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyButton: {
    flex: 3, // Takes up 75% of the group
    backgroundColor: '#4caf50',
  },
  basketBuy: {
    flex: 1, // Takes up 25% of the group
    backgroundColor: '#388e3c', // Slightly darker green
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.3)', // Subtle divider
  },
  sellButton: {
    flex: 3, // Takes up 75% of the group
    backgroundColor: '#f44336',
  },
  basketSell: {
    flex: 1, // Takes up 25% of the group
    backgroundColor: '#d32f2f', // Slightly darker red
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.3)', // Subtle divider
  },
  chartButton: {
    width: '100%',
    backgroundColor: '#0288d1',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  }
})