import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useBasket } from '../context/BasketContext';
import { MultiTradeInstrumentIDs } from '../data/instrumentid';
import allOptions from '../data/multi_trade_response_data.json';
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

const getNextExpiry = (symbolOptions) => {
    const expiries = [...new Set(symbolOptions.map(opt => opt.expiry_date).filter(Boolean))];

    if (expiries.length === 0) return null;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0); // Use UTC for comparison

    // Sort and find the first expiry date that is today or in the future
    const sortedExpiries = expiries.sort((a, b) => parseExpiryDate(a) - parseExpiryDate(b));
    return sortedExpiries.find(exp => parseExpiryDate(exp) >= today) || sortedExpiries[0];
};

// Helper to process the raw options data into a structured format
const processOptionsForSymbol = (symbol, centerLtp) => {
    // Filter options for the given symbol
    let symbolOptions = allOptions.filter(opt => opt.symbol === symbol);

    // 1. Filter by the next upcoming expiry to drastically reduce data size
    const nextExpiry = getNextExpiry(symbolOptions);
    if (nextExpiry) {
        symbolOptions = symbolOptions.filter(opt => opt.expiry_date === nextExpiry);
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

    return { initialData, secidToStrikeMap, atmStrike, expiryDate: nextExpiry };
};

export function useOptionData(symbol, passedCenterLtp = null, enableSubscription = true) {
    const queryClient = useQueryClient();
    const { updateItemLtp } = useBasket();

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

    const queryKey = useMemo(() => ['optionChain', symbol, centerLtp], [symbol, centerLtp]);

    const { initialData, secidToStrikeMap, atmStrike, expiryDate } = useMemo(
        () => processOptionsForSymbol(symbol, centerLtp),
        [symbol, centerLtp]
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

    const wsRef = useRef(null);
    const reconnectTimeoutRef = useRef(null);

    useEffect(() => {
        if (!symbol || !enableSubscription) return;

        function connect() {
            
            const ws = new WebSocket('wss://ctrade.jainam.in:31102');
            wsRef.current = ws;

            ws.onopen = () => {
                console.log('Option Chain WebSocket Connected');
                if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);

                // Subscribe to all relevant secids for the symbol
                // Add a small delay between sends to prevent WebSocket rate-limiting/disconnects
                Object.keys(secidToStrikeMap).forEach((secid, index) => {
                    setTimeout(() => {
                        if (wsRef.current?.readyState !== WebSocket.OPEN) return;
                        const strikeInfo = secidToStrikeMap[secid];
                        const option = strikeDataMap[strikeInfo.strike];
                        const exc = strikeInfo.type === 'CE' ? option.ceExc : option.peExc;

                        const payload = { Message: 'Broadcast', EXC: exc, SECID: secid };
                        wsRef.current.send(JSON.stringify(payload));
                    }, index * 10);
                });
            };

            ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.Message === 'Broadcast' && data.SECID) {
                    const secId = String(data.SECID); // Use String to prevent ID mismatch
                    const strikeInfo = secidToStrikeMap[secId];

                    const ltp = parseFloat(data.LTP !== undefined ? data.LTP : data.ltp);
                    const oi = parseFloat(data.OI !== undefined ? data.OI : data.oi);
                    const bids =  data.B;
                    const asks =data.A;

                    if (strikeInfo && (!isNaN(ltp) || !isNaN(oi) || bids || asks)) {
                        const strike = strikeInfo.strike;

                        // Send live ticks to update basket items
                        if (!isNaN(ltp)) {
                            updateItemLtp(symbol, strike, strikeInfo.type, ltp);
                        }

                        queryClient.setQueryData(queryKey, (oldData) => {
                            if (!oldData) return oldData;
                            return oldData.map(item => {
                                if (item.strike === strike) {
                                    const updatedItem = { ...item };
                                    if (!isNaN(ltp)) updatedItem[strikeInfo.type === 'CE' ? 'ceLtp' : 'peLtp'] = ltp;
                                    if (!isNaN(oi)) updatedItem[strikeInfo.type === 'CE' ? 'ceOi' : 'peOi'] = oi;
                                    if (bids) updatedItem[strikeInfo.type === 'CE' ? 'ceBids' : 'peBids'] = bids;
                                    if (asks) updatedItem[strikeInfo.type === 'CE' ? 'ceAsks' : 'peAsks'] = asks;
                                    return updatedItem;
                                }
                                return item;
                            });
                        });
                    }
                }
            };

            ws.onerror = (err) => console.error('Option Chain WebSocket Error', err);
            ws.onclose = () => {
                console.log('Option Chain WebSocket Closed. Reconnecting in 3s...');
                reconnectTimeoutRef.current = setTimeout(connect, 3000);
            };
        }

        connect();

        return () => {
            if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
            if (wsRef.current) {
                wsRef.current.onclose = null;
                wsRef.current.close();
            }
        };
    }, [symbol, queryClient, queryKey, initialData, secidToStrikeMap, refreshCount, enableSubscription, updateItemLtp]);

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
        expiryDate
    };
}