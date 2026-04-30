import { useNavigation, useRoute } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import LtpDisplay from '../components/LtpDisplay';
import MarketDepth from '../components/MarketDepth';
import { useBasket } from '../context/BasketContext';
import allOptions from '../data/multi_trade_response_data.json';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const OptionHandel = () => {
  console.log('====================================');
  console.log("OptionHandel.jsx");
  console.log('====================================');
  const route = useRoute();
  const navigation = useNavigation();
  const queryClient = useQueryClient();

  const { symbol, optionData: initialOptionData, centerLtp: passedCenterLtp, selectedType: initialSelectedType, selectedExpiry } = route.params || {};
  const expiryDate = selectedExpiry || initialOptionData?.expiry || '';

  // ── Look up the raw option record to get security_description & secid ───
  const optionSecurityInfo = useMemo(() => {
    const strike = initialOptionData?.strike;
    if (!strike || !symbol) return {};
    const ceRecord = allOptions.find(
      o => o.symbol === symbol && String(o.strike_price) === String(strike) && o.option_type === 'CE' && (!expiryDate || o.expiry === expiryDate || o.expiry_date === expiryDate)
    );
    const peRecord = allOptions.find(
      o => o.symbol === symbol && String(o.strike_price) === String(strike) && o.option_type === 'PE' && (!expiryDate || o.expiry === expiryDate || o.expiry_date === expiryDate)
    );
    return {
      ceSecid:  ceRecord?.security_id,
      peSecid:  peRecord?.security_id,
      ceSecDesc: ceRecord?.security_description,
      peSecDesc: peRecord?.security_description,
      ceExchange: ceRecord?.exchange, // e.g. "NSEFO" or "BSEFO"
      peExchange: peRecord?.exchange,
    };
  }, [symbol, initialOptionData?.strike, expiryDate]);

  // State to track whether Call (CE) or Put (PE) is selected
  const [selectedType, setSelectedType] = useState(initialSelectedType || 'CE');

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
    // Get the secid for the selected option
    const secid = selectedType === 'CE' ? optionSecurityInfo.ceSecid : optionSecurityInfo.peSecid;
    
    // Read the *live* price directly from the cache instantly without re-rendering!
    const liveData = queryClient.getQueryData(['marketData', String(secid)]) || queryClient.getQueryData(['marketData', Number(secid)]);
    
    // Fallback to initial data if not currently in cache
    const initialLtp = selectedType === 'CE' ? initialOptionData?.ceLtp : initialOptionData?.peLtp;
    const ltp = liveData?.ltp ?? initialLtp;

    const lotSize = 1; // Automatic 1 lot size

    const order = {
      symbol,
      strike: initialOptionData?.strike,
      type: selectedType,
      side, // 'Buy' or 'Sell'
      lotSize,
      ltp,
    };

    addToBasket(order);
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.overlay}>
        <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} style={styles.background} onPress={closeSheet} />
        <GestureDetector gesture={panGesture}>
          <Animated.View style={[styles.bottomSheet, animatedStyle]}>
            <View style={styles.dragHandleContainer}>
              <View style={styles.dragHandle} />
            </View>
            <Text style={styles.title}>
              {symbol} {expiryDate ? `${expiryDate.substring(0, 5)} ` : ''}{initialOptionData?.strike ? parseInt(initialOptionData.strike) : ''}
            </Text>

            <View style={styles.toggleContainer}>
              <Pressable
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                style={[styles.toggleButton, selectedType === 'CE' && styles.activeToggle]}
                onPress={() => setSelectedType('CE')}
              >
                <Text style={[styles.toggleText, selectedType === 'CE' && styles.activeToggleText]}>Call (CE)</Text>
              </Pressable>
              <Pressable
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                style={[styles.toggleButton, selectedType === 'PE' && styles.activeToggle]}
                onPress={() => setSelectedType('PE')}
              >
                <Text style={[styles.toggleText, selectedType === 'PE' && styles.activeToggleText]}>Put (PE)</Text>
              </Pressable>
            </View>

            <LtpDisplay
              ceSecid={optionSecurityInfo.ceSecid}
              peSecid={optionSecurityInfo.peSecid}
              initialCeLtp={initialOptionData?.ceLtp}
              initialPeLtp={initialOptionData?.peLtp}
              selectedType={selectedType}
            />

            {/* Market Depth UI */}
            <MarketDepth
              secid={selectedType === 'CE' ? optionSecurityInfo.ceSecid : optionSecurityInfo.peSecid}
              initialBids={selectedType === 'CE' ? initialOptionData?.ceBids : initialOptionData?.peBids}
              initialAsks={selectedType === 'CE' ? initialOptionData?.ceAsks : initialOptionData?.peAsks}
            />

            <View style={styles.actionContainer}>
              <View style={styles.buySellContainer}>
                {/* Buy Group */}
                <View style={styles.actionGroup}>
                  <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} style={[styles.groupedButton, styles.buyButton]}>
                    <Text style={styles.buttonText}>Buy</Text>
                  </Pressable>
                  <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} style={[styles.groupedButton, styles.basketBuy]} onPress={() => handleAddBasket('Buy')}>
                    <Text style={styles.buttonText}>B</Text>
                  </Pressable>
                </View>
                {/* Sell Group */}
                <View style={styles.actionGroup}>
                  <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} style={[styles.groupedButton, styles.sellButton]}>
                    <Text style={styles.buttonText}>Sell</Text>
                  </Pressable>
                  <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} style={[styles.groupedButton, styles.basketSell]} onPress={() => handleAddBasket('Sell')}>
                    <Text style={styles.buttonText}>B</Text>
                  </Pressable>
                </View>
              </View>
              <Pressable
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                style={[styles.button, styles.chartButton]}
                onPress={() => {
                  // Determine which side is selected and pass its details
                  const isCE = selectedType === 'CE';
                  const secid    = isCE ? optionSecurityInfo.ceSecid    : optionSecurityInfo.peSecid;
                  const secDesc  = isCE ? optionSecurityInfo.ceSecDesc  : optionSecurityInfo.peSecDesc;
                  const exchange = isCE ? optionSecurityInfo.ceExchange : optionSecurityInfo.peExchange;
                  navigation.navigate('Chart', {
                    symbol:          secDesc || symbol,  // e.g. "NIFTY26MAY24100CE"
                    id:              secid   || '',
                    isFNO:           true,
                    fnoExchange:     exchange || 'NSEFO', // raw exchange string from JSON
                    optionType:      selectedType,
                    strike:          initialOptionData?.strike,
                    underlyingSymbol: symbol,
                  });
                }}
              >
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
    backgroundColor: '#ff9800', // Slightly darker green
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.3)', // Subtle divider
  },
  sellButton: {
    flex: 3, // Takes up 75% of the group
    backgroundColor: '#f44336',
  },
  basketSell: {
    flex: 1, // Takes up 25% of the group
    backgroundColor: '#ff9800', // Slightly darker red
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