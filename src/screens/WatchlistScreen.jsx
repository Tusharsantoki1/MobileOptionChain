import { FlatList, View } from "react-native";
import useMarketSocket from "../api/marketSocket";
import StockItem from "../components/StockItem";
import { MultiTradeInstrumentIDs } from "../data/instrumentid";

export default function WatchlistScreen() {
  useMarketSocket();

  // Create static list
  const data = Object.entries(MultiTradeInstrumentIDs).map(
    ([name, id]) => ({
      id,
      name,
    })
  );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <StockItem id={item.id} name={item.name} />
        )}
      />
    </View>
  );
}