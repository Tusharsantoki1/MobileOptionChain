import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

const OptionRow = React.memo(({ item, atmStrike, navigation, symbol, centerLtp, activeExpiry }) => {
    const isAtm = item.strike === atmStrike;

    const handleCEPress = useCallback(() => {
        navigation.navigate('OptionHandel', {
            symbol: symbol,
            optionData: item,
            centerLtp: centerLtp,
            selectedType: 'CE',
            selectedExpiry: activeExpiry,
        });
    }, [navigation, symbol, item, centerLtp, activeExpiry]);

    const handlePEPress = useCallback(() => {
        navigation.navigate('OptionHandel', {
            symbol: symbol,
            optionData: item,
            centerLtp: centerLtp,
            selectedType: 'PE',
            selectedExpiry: activeExpiry,
        });
    }, [navigation, symbol, item, centerLtp, activeExpiry]);

    // Pre-format values to optimize render cycle
    const formattedCeOi = item.ceOi != null ? (item.ceOi / 100000).toFixed(2) : '--';
    const formattedPeOi = item.peOi != null ? (item.peOi / 100000).toFixed(2) : '--';
    const formattedCeLtp = item.ceLtp?.toFixed(2) ?? '--';
    const formattedPeLtp = item.peLtp?.toFixed(2) ?? '--';

    return (
        <View style={[styles.row, isAtm && styles.atmRow]}>
            {/* CE Side — pressable */}
            <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={handleCEPress} style={styles.ceSide}>
                <View style={styles.column}>
                    <Text style={[styles.cellText, isAtm && styles.atmText]}>
                        {formattedCeOi}
                    </Text>
                </View>
                <View style={styles.column}>
                    <Text style={[styles.cellText, isAtm && styles.atmText]}>{formattedCeLtp}</Text>
                </View>
            </Pressable>

            {/* Strike — center, non-pressable */}
            <View style={styles.strikeColumn}>
                <Text style={[styles.cellText, styles.strikeText, isAtm && styles.atmText]}>{item.strike}</Text>
            </View>

            {/* PE Side — pressable */}
            <Pressable hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={handlePEPress} style={styles.peSide}>
                <View style={styles.column}>
                    <Text style={[styles.cellText, isAtm && styles.atmText]}>{formattedPeLtp}</Text>
                </View>
                <View style={styles.column}>
                    <Text style={[styles.cellText, isAtm && styles.atmText]}>
                        {formattedPeOi}
                    </Text>
                </View>
            </Pressable>
        </View>
    );
}, (prevProps, nextProps) => {
    // 1. Check non-item props to ensure accurate navigation context
    if (
        prevProps.symbol !== nextProps.symbol ||
        prevProps.centerLtp !== nextProps.centerLtp ||
        prevProps.activeExpiry !== nextProps.activeExpiry
    ) {
        return false;
    }

    // 2. Check ATM status
    const wasAtm = prevProps.item.strike === prevProps.atmStrike;
    const isAtm = nextProps.item.strike === nextProps.atmStrike;
    if (wasAtm !== isAtm) {
        return false; // Re-render if ATM status for this row changes
    }

    // 3. Only re-render if data for this specific row changes
    return prevProps.item.ceLtp === nextProps.item.ceLtp &&
        prevProps.item.peLtp === nextProps.item.peLtp &&
        prevProps.item.ceOi === nextProps.item.ceOi &&
        prevProps.item.peOi === nextProps.item.peOi &&
        prevProps.item.strike === nextProps.item.strike;
});

export default OptionRow;

const styles = StyleSheet.create({
    row: { flexDirection: 'row', height: 48, alignItems: 'center', borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0' },
    atmRow: { backgroundColor: '#e3f2fd' },
    atmText: { color: '#0288d1', fontWeight: 'bold' },
    column: { width: 90, alignItems: 'center', justifyContent: 'center' },
    strikeColumn: { width: 110, alignItems: 'center', justifyContent: 'center' },
    ceSide: { flexDirection: 'row', alignItems: 'center' },
    peSide: { flexDirection: 'row', alignItems: 'center' },
    cellText: { fontSize: 15, color: '#333' },
    strikeText: { fontWeight: 'bold', color: '#000' },
});
