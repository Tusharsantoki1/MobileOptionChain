import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMarketData } from '../hooks/useMarketData';
import { useOptionData } from '../hooks/useOptionData';



const OptionRow = React.memo(({ item, atmStrike }) => {
    const isAtm = item.strike === atmStrike;
    return (
        <View style={[styles.row, isAtm && styles.atmRow]}>
            <View style={styles.column}>
                <Text style={[styles.cellText, isAtm && styles.atmText]}>{item.ceLtp?.toFixed(2) ?? '--'}</Text>
            </View>
            <View style={styles.column}>
                <Text style={[styles.cellText, styles.strikeText, isAtm && styles.atmText]}>{item.strike}</Text>
            </View>
            <View style={styles.column}>
                <Text style={[styles.cellText, isAtm && styles.atmText]}>{item.peLtp?.toFixed(2) ?? '--'}</Text>
            </View>
        </View>
    );
}, (prevProps, nextProps) => {
    // Only re-render if CE price, PE price, or ATM status changes
    return prevProps.item.ceLtp === nextProps.item.ceLtp && 
           prevProps.item.peLtp === nextProps.item.peLtp && 
           prevProps.atmStrike === nextProps.atmStrike;
});

const OptionChain = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { symbol, id } = route.params;

    const { data: optionChainData, isLoading, isError, atmStrike, centerLtp } = useOptionData(symbol);
    const { data: marketData } = useMarketData(id);
    
    

    const renderRow = ({ item }) => <OptionRow item={item} atmStrike={atmStrike} />;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.topBar}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                <Text style={{ color: 'white' }}>Back</Text>
                </Pressable>
                <Text style={styles.title}>{symbol} Option Chain</Text>
            </View>

            {/* Table Header */}
            <View style={styles.headerRow}>
                <View style={styles.column}>
                    <Text style={styles.headerText}>CE</Text>
                    <Text style={styles.subHeaderText}>LTP</Text>
                </View>
                <View style={styles.column}>
                    <Text style={styles.headerText}>CE</Text>
                    <Text style={styles.subHeaderText}>LTP</Text>
                </View>
                <View style={[styles.column, { paddingHorizontal: 5 }]}>
                    <Text 
                        style={[styles.headerText, { textAlign: 'center', fontSize: 14 }]} 
                        numberOfLines={1} 
                        adjustsFontSizeToFit
                    >
                        {symbol} {marketData?.ltp ? `₹${marketData.ltp}` : ''}
                    </Text>
                    <Text style={styles.subHeaderText}>Strike</Text>
                </View>
                <View style={styles.column}>
                    <Text style={styles.headerText}>PE</Text>
                    <Text style={styles.subHeaderText}>LTP</Text>
                </View>
                 <View style={styles.column}>
                    <Text style={styles.headerText}>PE</Text>
                    <Text style={styles.subHeaderText}>LTP</Text>
                </View>
            </View>

            {isLoading && (
                <View style={styles.center}>
                    <ActivityIndicator size="large" />
                    <Text>Loading Option Chain...</Text>
                </View>
            )}
            {isError && (
                <View style={styles.center}>
                    <Text style={styles.errorText}>Error fetching option chain.</Text>
                </View>
            )}
            {!isLoading && !isError && (
                <FlatList
                    data={optionChainData}
                    keyExtractor={(item) => item.id}
                    renderItem={renderRow}
                    showsVerticalScrollIndicator={false}
                    initialScrollIndex={optionChainData?.length > 10 ? Math.max(0, Math.floor(optionChainData.length / 2) - 6) : 0}
                    getItemLayout={(data, index) => (
                        { length: 48, offset: 48 * index, index }
                    )}
                />
            )}
        </SafeAreaView>
    )
}

export default OptionChain

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'white' },
    topBar: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderColor: '#eee', backgroundColor: 'white' },
    backButton: { padding: 10, backgroundColor: "black", borderRadius: 5, marginRight: 15 },
    title: { fontSize: 18, fontWeight: 'bold' },
    
    headerRow: { flexDirection: 'row', backgroundColor: '#f8f9fa', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#ccc' },
    row: { flexDirection: 'row', height: 48, alignItems: 'center', borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0' },
    atmRow: { backgroundColor: '#e3f2fd' },
    atmText: { color: '#0288d1', fontWeight: 'bold' },
    
    column: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    
    headerText: { fontWeight: 'bold', fontSize: 16, color: '#333' },
    subHeaderText: { fontSize: 12, color: '#666', marginTop: 2 },
    
    cellText: { fontSize: 15, color: '#333' },
    strikeText: { fontWeight: 'bold', color: '#000' },

    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    errorText: { color: 'red', fontSize: 16 }
})