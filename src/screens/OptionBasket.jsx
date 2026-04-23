import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useBasket } from '../context/BasketContext';

const OptionBasket = () => {
  const { basketItems, clearBasket, removeFromBasket, updateBasket } = useBasket();
  const navigation = useNavigation();

  const handleIncrementLot = (id) => {
    const newItems = basketItems.map(item => 
      item.basketId === id ? { ...item, lotSize: item.lotSize + 1 } : item
    );
    updateBasket(newItems);
  };

  const handleDecrementLot = (id) => {
    const newItems = basketItems.map(item => 
      item.basketId === id && item.lotSize > 1 ? { ...item, lotSize: item.lotSize - 1 } : item
    );
    updateBasket(newItems);
  };

  const handleToggleType = (id) => {
    const newItems = basketItems.map(item => 
      item.basketId === id ? { ...item, type: item.type === 'CE' ? 'PE' : 'CE' } : item
    );
    updateBasket(newItems);
  };

  const handleToggleSide = (id) => {
    const newItems = basketItems.map(item => 
      item.basketId === id ? { ...item, side: item.side === 'Buy' ? 'Sell' : 'Buy' } : item
    );
    updateBasket(newItems);
  };

  if (basketItems.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>Your basket is empty.</Text>
      </View>
    );
  }

  const renderItem = ({ item }) => (
    <Swipeable 
      renderRightActions={() => (
        <Pressable style={styles.deleteSwipe} onPress={() => removeFromBasket(item.basketId)}>
          <Text style={styles.deleteSwipeText}>Delete</Text>
        </Pressable>
      )
    }
    renderLeftActions={() => (
        <Pressable style={styles.deleteSwipe} onPress={() => removeFromBasket(item.basketId)}>
          <Text style={styles.deleteSwipeText}>Delete</Text>
        </Pressable>
      )}
    >
      <Pressable 
        style={styles.itemContainer}
        onLongPress={() => navigation.navigate('BasketHandel')}
        delayLongPress={300}
      >
        <View style={styles.itemDetails}>
          <View style={styles.symbolRow}>
            <Text style={styles.itemSymbol}>{item.symbol} {item.strike}</Text>
            <Pressable onPress={() => handleToggleType(item.basketId)} style={styles.typeToggle}>
              <Text style={styles.typeText}>{item.type}</Text>
            </Pressable>
          </View>
        <Pressable 
          onPress={() => handleToggleSide(item.basketId)} 
          style={[styles.sideToggle, { backgroundColor: item.side === 'Buy' ? '#e8f5e9' : '#ffebee', borderColor: item.side === 'Buy' ? '#a5d6a7' : '#ef9a9a' }]}
        >
          <Text style={[styles.itemSide, { color: item.side === 'Buy' ? '#2e7d32' : '#c62828' }]}>
            {item.side.toUpperCase()}
          </Text>
        </Pressable>
          <Text style={styles.itemInfo}>LTP: {item.ltp?.toFixed(2) ?? 'N/A'}</Text>
        </View>
        <View style={styles.lotControlContainer}>
          <Text style={styles.lotLabel}>Lots</Text>
          <View style={styles.lotControl}>
            <Pressable style={styles.lotBtn} onPress={() => handleDecrementLot(item.basketId)}>
              <Text style={styles.lotBtnText}>-</Text>
            </Pressable>
            <Text style={styles.lotText}>{item.lotSize}</Text>
            <Pressable style={styles.lotBtn} onPress={() => handleIncrementLot(item.basketId)}>
              <Text style={styles.lotBtnText}>+</Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    </Swipeable>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={basketItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.basketId.toString()}
        contentContainerStyle={{ padding: 10 }}
      />
      <View style={styles.footer}>
        <Pressable onPress={() => navigation.navigate('OptionPayOff')} style={[styles.footerButton, styles.clearButton]}>
          <Text style={styles.footerButtonText}>PayOff Graph</Text>
        </Pressable>
        <Pressable style={[styles.footerButton, styles.executeButton]}>
          <Text style={styles.footerButtonText}>Execute Orders</Text>
        </Pressable>
      </View>
    </View>
  )
}

export default OptionBasket

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#888',
  },
  itemContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  itemDetails: {
    flex: 1,
  },
  itemSymbol: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  typeToggle: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: '#90caf9',
  },
  typeText: {
    fontWeight: 'bold',
    color: '#1565c0',
    fontSize: 12,
  },
  lotControlContainer: {
    alignItems: 'center',
  },
  lotLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  lotControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  lotBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  lotBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  lotText: {
    paddingHorizontal: 8,
    fontSize: 14,
    fontWeight: 'bold',
    minWidth: 30,
    textAlign: 'center',
    color: '#333',
  },
  deleteSwipe: {
    backgroundColor: '#f44336',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    marginBottom: 10,
    borderRadius: 8,
    marginLeft: 10,
  },
  deleteSwipeText: {
    color: 'white',
    fontWeight: 'bold',
  },
  sideToggle: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  itemSide: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  itemInfo: {
    fontSize: 14,
    color: '#555',
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    padding: 10,
    borderTopWidth: 1,
    borderColor: '#ddd',
    backgroundColor: 'white',
  },
  footerButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButton: {
    backgroundColor: '#aaa',
    marginRight: 5,
  },
  executeButton: {
    backgroundColor: '#0288d1',
    marginLeft: 5,
  },
  footerButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
})