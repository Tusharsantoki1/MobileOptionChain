import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useBasket } from '../context/BasketContext';
import { MultiTradeInstrumentIDs } from '../data/instrumentid';
import allOptions from '../data/multi_trade_response_data.json';
import { useMarketContext } from './marketSocket';
import { useMarketData } from './useMarketData';

const monthMap = {
    JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
    JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11
};

// A more robust date parser for DDMMMYYYY format (e.g., 07MAY2026)
const parseExpiryDate = (dateStr) => {
    if (!dateStr || dateStr.length !== 9) return null;
    const day = parseInt(dateStr.substring(0, 2), 10);
    const monthStr = dateStr.substring(2, 5).toUpperCase();
    const year = parseInt(dateStr.substring(5, 9), 10);
    const month = monthMap[monthStr];

    if (!isNaN(day) && month !== undefined && !isNaN(year)) {
        // Create date in UTC to avoid timezone issues during comparison
        return new Date(Date.UTC(year, month, day));
    }
    return null;
};

// Helper to process the raw options data into a structured format
const processOptionsForSymbol = (symbol, centerLtp, selectedExpiry) => {
    // Filter options for the given symbol
    let symbolOptions = allOptions.filter(opt => opt.symbol === symbol);

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    
    const expiries = [...new Set(symbolOptions.map(opt => opt.expiry_date).filter(Boolean))];
    const availableExpiries = expiries
        .filter(exp => parseExpiryDate(exp) >= today)
        .sort((a, b) => parseExpiryDate(a) - parseExpiryDate(b));

    const nextExpiry = availableExpiries[0];
    const activeExpiry = selectedExpiry || nextExpiry;

    // 1. Filter by the selected/upcoming expiry to drastically reduce data size
    if (activeExpiry) {
        symbolOptions = symbolOptions.filter(opt => opt.expiry_date === activeExpiry);
    }

    const strikes = {};

    symbolOptions.forEach(option => {
        // Fallbacks for common JSON key variations
        const strike = option.strike_price;
        const type = option.option_type;
        const secid = String(option.security_id);
        const exc = option.exchange;

        if (!strike || !type || !secid) return;

        if (!strikes[strike]) {
            strikes[strike] = {
                id: String(strike),
                strike: strike,
                ceLtp: null,
                peLtp: null,
                ceOi: null,
                peOi: null,
                ceBids: [],
                peBids: [],
                ceAsks: [],
                peAsks: [],
            };
        }

        if (type.toUpperCase() === 'CE') {
            strikes[strike].ceSecid = secid;
            strikes[strike].ceExc = exc;
        } else if (type.toUpperCase() === 'PE') {
            strikes[strike].peSecid = secid;
            strikes[strike].peExc = exc;
        }
    });

    const allStrikeData = Object.values(strikes).sort((a, b) => Number(a.strike) - Number(b.strike));

    let middleIndex = Math.floor(allStrikeData.length / 2);

    if (centerLtp) {
        let minDiff = Infinity;
        for (let i = 0; i < allStrikeData.length; i++) {
            const diff = Math.abs(Number(allStrikeData[i].strike) - centerLtp);
            if (diff < minDiff) {
                minDiff = diff;
                middleIndex = i;
            }
        }
    }

    // 2. Filter to show only 50 strikes on each side of the "middle" strike
    let initialData = allStrikeData;
    if (allStrikeData.length > 101) {
        // Calculate start and end index for the slice
        const startIndex = Math.max(0, middleIndex - 50);
        const endIndex = Math.min(allStrikeData.length, middleIndex + 51); // 50 before + ATM + 50 after

        initialData = allStrikeData.slice(startIndex, endIndex);
    }

    const atmStrike = allStrikeData[middleIndex]?.strike || null;

    const secidToStrikeMap = {};
    initialData.forEach(strikeData => {
        if (strikeData.ceSecid) {
            secidToStrikeMap[String(strikeData.ceSecid)] = { strike: strikeData.strike, type: 'CE' };
        }
        if (strikeData.peSecid) {
            secidToStrikeMap[String(strikeData.peSecid)] = { strike: strikeData.strike, type: 'PE' };
        }
    });

    return { initialData, secidToStrikeMap, atmStrike, expiryDate: activeExpiry, availableExpiries };
};

export function useOptionData(symbol, passedCenterLtp = null, enableSubscription = true, selectedExpiry = null) {
    const queryClient = useQueryClient();
    const { updateItemLtp } = useBasket();
    const { subscribe, addSymbols } = useMarketContext(); // ← shared WS

    const secId = MultiTradeInstrumentIDs[symbol];
    const { data: marketData } = useMarketData(secId);
    const ltp = marketData?.ltp;

    // Freeze the LTP used for centering so we don't re-render/re-subscribe continuously
    const [centerLtp, setCenterLtp] = useState(passedCenterLtp || ltp || null);

    useEffect(() => {
        if (ltp && !centerLtp) {
            setCenterLtp(ltp);
        }
    }, [ltp, centerLtp]);

    const queryKey = useMemo(() => ['optionChain', symbol, centerLtp, selectedExpiry], [symbol, centerLtp, selectedExpiry]);

    const { initialData, secidToStrikeMap, atmStrike, expiryDate, availableExpiries } = useMemo(
        () => processOptionsForSymbol(symbol, centerLtp, selectedExpiry),
        [symbol, centerLtp, selectedExpiry]
    );

    const strikeDataMap = useMemo(() => {
        const map = {};
        initialData.forEach(d => { map[d.strike] = d; });
        return map;
    }, [initialData]);

    // State used to force a refresh/reconnect
    const [refreshCount, setRefreshCount] = useState(0);
    const refetch = () => {
        setRefreshCount(prev => prev + 1);
    };

    // ── Use shared WebSocket via MarketContext ──────────────────────────────
    useEffect(() => {
        if (!symbol || !enableSubscription) return;

        // 1. Tell the shared WS to request broadcast for all option secids
        const items = Object.keys(secidToStrikeMap).map((secid) => {
            const strikeInfo = secidToStrikeMap[secid];
            const option = strikeDataMap[strikeInfo.strike];
            const exc = strikeInfo.type === 'CE' ? option?.ceExc : option?.peExc;
            return { exc: exc || 'NSECM', secId: secid };
        });

        addSymbols(items);

        // 2. Subscribe to ticks for each secid via the shared listener system
        const unsubscribers = [];

        Object.keys(secidToStrikeMap).forEach((secid) => {
            const unsub = subscribe(secid, (tick) => {
                const strikeInfo = secidToStrikeMap[secid];
                if (!strikeInfo) return;

                const ltpVal = tick.ltp;
                const oiVal = tick.oi;
                const bids = tick.bids;
                const asks = tick.asks;

                if (isNaN(ltpVal) && isNaN(oiVal) && !bids && !asks) return;

                const strike = strikeInfo.strike;

                // Send live ticks to update basket items
                if (!isNaN(ltpVal)) {
                    updateItemLtp(symbol, strike, strikeInfo.type, ltpVal);
                }

                queryClient.setQueryData(queryKey, (oldData) => {
                    if (!oldData) return oldData;
                    return oldData.map(item => {
                        if (item.strike === strike) {
                            const updatedItem = { ...item };
                            if (!isNaN(ltpVal)) updatedItem[strikeInfo.type === 'CE' ? 'ceLtp' : 'peLtp'] = ltpVal;
                            if (!isNaN(oiVal)) updatedItem[strikeInfo.type === 'CE' ? 'ceOi' : 'peOi'] = oiVal;
                            if (bids) updatedItem[strikeInfo.type === 'CE' ? 'ceBids' : 'peBids'] = bids;
                            if (asks) updatedItem[strikeInfo.type === 'CE' ? 'ceAsks' : 'peAsks'] = asks;
                            return updatedItem;
                        }
                        return item;
                    });
                });
            });

            unsubscribers.push(unsub);
        });

        // 3. Cleanup: unsubscribe all on unmount or dependency change
        return () => {
            unsubscribers.forEach(unsub => unsub());
        };
    }, [symbol, queryClient, queryKey, secidToStrikeMap, strikeDataMap, refreshCount, enableSubscription, updateItemLtp, subscribe, addSymbols]);

    const queryResult = useQuery({
        queryKey,
        queryFn: () => initialData,
        initialData,
        staleTime: Infinity,
        gcTime: Infinity,
    });

    return {
        ...queryResult,
        atmStrike,
        centerLtp,
        refetch,
        expiryDate,
        availableExpiries
    };
}