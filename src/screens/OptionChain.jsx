import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import OptionRow from '../components/OptionRow';
import { useBasket } from '../context/BasketContext';
import { useMarketData } from '../hooks/useMarketData';
import { useOptionData } from '../hooks/useOptionData';

const OptionChain = () => {
 
    const navigation = useNavigation();
    const route = useRoute();
    const { symbol, id } = route.params;

    const [selectedExpiry, setSelectedExpiry] = useState(null);

    const { data: optionChainData, isLoading, isError, atmStrike, centerLtp, refetch, expiryDate, availableExpiries } = useOptionData(symbol, null, true, selectedExpiry);
    const { data: marketData } = useMarketData(id);
    const { basketItems } = useBasket();

    const activeExpiry = selectedExpiry || expiryDate;

    const renderRow = useCallback(({ item }) => (
        <OptionRow
            item={item}
            atmStrike={atmStrike}
            navigation={navigation}
            symbol={symbol}
            centerLtp={centerLtp}
            activeExpiry={activeExpiry}
        />
    ), [atmStrike, navigation, symbol, centerLtp, activeExpiry]);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.topBar}>
                <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={{ color: 'white' }}>Back</Text>
                </Pressable>
                <Text style={styles.title}>
                    {symbol} {expiryDate ? expiryDate.substring(0, 5) : ''}
                </Text>
                <View style={{ flex: 1 }} />
                <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => navigation.navigate('OptionBasket')} style={styles.basketButton}>
                    <Text style={{ color: 'white', fontWeight: 'bold' }}>Basket {basketItems.length > 0 ? `(${basketItems.length})` : ''}</Text>
                </Pressable>
                <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={refetch} style={styles.refreshButton}>
                    <Text style={{ color: 'white' }}>Refresh</Text>
                </Pressable>
            </View>

            {availableExpiries && availableExpiries.length > 0 && (
                <View style={styles.expiryContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {availableExpiries.map(exp => (
                            <Pressable
                                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                                key={exp}
                                style={[
                                    styles.expiryButton,
                                    (selectedExpiry === exp || (!selectedExpiry && expiryDate === exp)) && styles.activeExpiryButton
                                ]}
                                onPress={() => setSelectedExpiry(exp)}
                            >
                                <Text style={[
                                    styles.expiryText,
                                    (selectedExpiry === exp || (!selectedExpiry && expiryDate === exp)) && styles.activeExpiryText
                                ]}>
                                    {exp}
                                </Text>
                            </Pressable>
                        ))}
                    </ScrollView>
                </View>
            )}

            <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <View style={{ flex: 1 }}>
                    <View style={styles.headerRow}>
                        <View style={styles.column}>
                            <Text style={styles.headerText}>OI</Text>
                            <Text style={styles.subHeaderText}>In Lakhs</Text>
                        </View>
                        <View style={styles.column}>
                            <Text style={styles.headerText}>CE</Text>
                            <Text style={styles.subHeaderText}>LTP</Text>
                        </View>
                        <View style={[styles.strikeColumn, { paddingHorizontal: 5 }]}>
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
                            <Text style={styles.headerText}>OI</Text>
                            <Text style={styles.subHeaderText}>In Lakhs</Text>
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
                </View>
            </ScrollView>
        </SafeAreaView>
    )
}

export default OptionChain

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'white' },
    topBar: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderColor: '#eee', backgroundColor: 'white' },
    backButton: { padding: 10, backgroundColor: "black", borderRadius: 5, marginRight: 15 },
    basketButton: { padding: 10, backgroundColor: "#ff9800", borderRadius: 5, marginLeft: 10 },
    refreshButton: { padding: 10, backgroundColor: "#0288d1", borderRadius: 5, marginLeft: 10 },
    title: { fontSize: 18, fontWeight: 'bold' },

    expiryContainer: { paddingVertical: 10, paddingHorizontal: 5, backgroundColor: 'white', borderBottomWidth: 1, borderColor: '#eee' },
    expiryButton: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f0f0f0', marginHorizontal: 5 },
    activeExpiryButton: { backgroundColor: '#0288d1' },
    expiryText: { color: '#333', fontWeight: '500' },
    activeExpiryText: { color: 'white', fontWeight: 'bold' },

    headerRow: { flexDirection: 'row', backgroundColor: '#f8f9fa', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#ccc' },

    scrollContent: { minWidth: '100%' },
    column: { width: 90, alignItems: 'center', justifyContent: 'center' },
    strikeColumn: { width: 110, alignItems: 'center', justifyContent: 'center' },

    headerText: { fontWeight: 'bold', fontSize: 16, color: '#333' },
    subHeaderText: { fontSize: 12, color: '#666', marginTop: 2 },

    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    errorText: { color: 'red', fontSize: 16 }
});