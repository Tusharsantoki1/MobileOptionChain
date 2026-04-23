import React from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DraggableFlatList, { ScaleDecorator } from 'react-native-draggable-flatlist';
import { useBasket } from '../context/BasketContext';

const BasketHandel = () => {
  const { basketItems, updateBasket, removeFromBasket, clearBasket } = useBasket();

  const renderItem = ({ item, drag, isActive }) => {
    return (
      <ScaleDecorator>
        <TouchableOpacity
          onLongPress={drag}
          disabled={isActive}
          style={[
            styles.itemContainer,
            { backgroundColor: isActive ? '#e3f2fd' : 'white' },
          ]}
        >
          <View style={styles.dragHandle}>
            <Text style={styles.dragHandleText}>:::</Text>
          </View>
          <View style={styles.itemDetails}>
            <Text style={styles.itemSymbol}>{item.symbol} {item.strike} {item.type}</Text>
            <Text style={[styles.itemSide, { color: item.side === 'Buy' ? '#4caf50' : '#f44336' }]}>
              {item.side.toUpperCase()}
            </Text>
            <Text style={styles.itemInfo}>Lots: {item.lotSize} LTP: {item.ltp?.toFixed(2) ?? 'N/A'}</Text>
          </View>
          <Pressable onPress={() => removeFromBasket(item.basketId)} style={styles.removeButton}>
            <Text style={styles.removeButtonText}>Delete</Text>
          </Pressable>
        </TouchableOpacity>
      </ScaleDecorator>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
       
        <Pressable onPress={clearBasket} style={styles.clearAllButton}>
          <Text style={styles.clearAllText}>Clear All</Text>
        </Pressable>
      </View>
      <DraggableFlatList
        data={basketItems}
        onDragEnd={({ data }) => updateBasket(data)}
        keyExtractor={(item) => item.basketId.toString()}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 10 }}
      />
    </View>
  )
}

export default BasketHandel

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderColor: '#ddd',
  },
  headerText: {
    fontSize: 14,
    color: '#666',
  },
  clearAllButton: {
    backgroundColor: '#f44336',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  clearAllText: {
    color: 'white',
    fontWeight: 'bold',
  },
  itemContainer: {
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
  dragHandle: {
    paddingRight: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dragHandleText: {
    fontSize: 24,
    color: '#999',
  },
  itemDetails: {
    flex: 1,
  },
  itemSymbol: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  itemSide: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 4,
  },
  itemInfo: {
    fontSize: 14,
    color: '#555',
    marginTop: 4,
  },
  removeButton: {
    padding: 8,
    marginLeft: 10,
    backgroundColor: '#ffebee',
    borderRadius: 6,
  },
  removeButtonText: {
    color: '#f44336',
    fontWeight: 'bold',
    fontSize: 14,
  },
});