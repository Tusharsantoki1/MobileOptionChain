import { useNavigation } from '@react-navigation/native';
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMarketData } from "../hooks/useMarketData";

function StockItem({ id, name }) {
    const navigation = useNavigation();
    const { data } = useMarketData(id);

    return (
        <View style={styles.container}>
            {/* Left side: Stock Info */}
            <View style={styles.infoContainer}>
                <Text style={styles.nameText} numberOfLines={1}>{name}</Text>
                <Text style={styles.priceText}>
                    ₹{data?.ltp ?? "--"}
                </Text>
            </View>

            {/* Right side: Action Buttons */}
            <View style={styles.actionContainer}>
                <Pressable
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={({ pressed }) => [
                        styles.button,
                        styles.chartButton,
                        pressed && styles.buttonPressed
                    ]}
                    onPress={() => navigation.navigate('Chart', { symbol: name, id: id })}
                >
                    <Text style={styles.chartButtonText}>Chart</Text>
                </Pressable>

                <Pressable
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={({ pressed }) => [
                        styles.button,
                        styles.optionButton,
                        pressed && styles.buttonPressed
                    ]}
                    onPress={() => navigation.navigate('OptionChain', { symbol: name, id: id })}
                >
                    <Text style={styles.optionButtonText}>Options Chain</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor: "#ffffff",
        borderBottomWidth: 1,
        borderBottomColor: "#f0f2f5",
    },
    infoContainer: {
        flex: 1,
        justifyContent: "center",
        paddingRight: 10,
    },
    nameText: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1a1a1a",
        marginBottom: 4,
    },
    priceText: {
        fontSize: 14,
        fontWeight: "600",
        color: "#4a4a4a",
    },
    actionContainer: {
        flexDirection: "row",
        alignItems: "center",
    },
    button: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 6,
        marginLeft: 8,
        justifyContent: "center",
        alignItems: "center",
    },
    chartButton: {
        backgroundColor: "#fff0f0", // Light soft red background
    },
    chartButtonText: {
        color: "#e53935", // Deeper red text
        fontWeight: "600",
        fontSize: 13,
    },
    optionButton: {
        backgroundColor: "#f0f8ff", // Light soft blue background
    },
    optionButtonText: {
        color: "#0288d1", // Deeper blue text
        fontWeight: "600",
        fontSize: 13,
    },
    buttonPressed: {
        opacity: 0.6,
    }
});

export default React.memo(StockItem);
