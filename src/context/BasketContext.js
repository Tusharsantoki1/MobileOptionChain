import { createContext, useCallback, useContext, useState } from 'react';

const BasketContext = createContext();

export const BasketProvider = ({ children }) => {
  const [basketItems, setBasketItems] = useState([]);

  const addToBasket = (item) => {
    setBasketItems((prevItems) => {
      // 1. Check if the exact same option already exists in the basket
      const existingIndex = prevItems.findIndex(
        (i) => i.symbol === item.symbol && i.strike === item.strike && i.type === item.type
      );

      if (existingIndex >= 0) {
        const existingItem = prevItems[existingIndex];
        
        // 2. Calculate net lots (Buy is positive, Sell is negative)
        const currentNetLots = existingItem.side === 'Buy' ? existingItem.lotSize : -existingItem.lotSize;
        const incomingNetLots = item.side === 'Buy' ? item.lotSize : -item.lotSize;
        const newNetLots = currentNetLots + incomingNetLots;

        // 3. If net lots hit 0, remove the item completely
        if (newNetLots === 0) {
          return prevItems.filter((_, index) => index !== existingIndex);
        }

        // 4. Otherwise, update the existing item's lot size and side
        const updatedItems = [...prevItems];
        updatedItems[existingIndex] = {
          ...existingItem,
          side: newNetLots > 0 ? 'Buy' : 'Sell',
          lotSize: Math.abs(newNetLots),
          ltp: item.ltp, // Update to the most recent LTP
        };
        return updatedItems;
      }

      // 5. If it doesn't exist, add it as a brand new item
      const newItem = { ...item, basketId: Date.now() + Math.random() };
      return [...prevItems, newItem];
    });
  };

  const removeFromBasket = (basketId) => {
    setBasketItems((prevItems) => prevItems.filter(item => item.basketId !== basketId));
  };

  const clearBasket = () => {
    setBasketItems([]);
  };

  const updateBasket = (newItems) => {
    setBasketItems(newItems);
  };

  // Fast update exclusively for live tick data
  const updateItemLtp = useCallback((symbol, strike, type, newLtp) => {
    setBasketItems((prevItems) => {
      let isUpdated = false;
      const newItems = prevItems.map((item) => {
        if (item.symbol === symbol && item.strike === strike && item.type === type && item.ltp !== newLtp) {
          isUpdated = true;
          return { ...item, ltp: newLtp };
        }
        return item;
      });
      return isUpdated ? newItems : prevItems;
    });
  }, []);
  const contextValue = useMemo(() => ({
    basketItems,
    addToBasket,
    removeFromBasket,
    clearBasket,
    updateBasket,
    updateItemLtp,
}), [basketItems, updateItemLtp]);

  return (
    <BasketContext.Provider value={contextValue}>
      {children}
    </BasketContext.Provider>
  );
};

export const useBasket = () => useContext(BasketContext);
