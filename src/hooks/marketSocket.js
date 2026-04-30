/**
 * marketSocket.js
 *
 * SINGLE WebSocket context for the entire app.
 * One connection → feeds watchlist, option chain, chart, and anything else.
 *
 * API:
 *   subscribe(secId, callback)   → returns unsubscribe fn
 *   addSymbol(exchange, secId)   → request broadcast for one symbol
 *   addSymbols(items)            → batch broadcast [{exc, secId}, ...]
 *   isConnected                  → boolean
 */

import { useQueryClient } from "@tanstack/react-query";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { INDEXES, MultiTradeInstrumentIDs } from "../data/instrumentid";

// ─── Context ─────────────────────────────────────────────────────────────────
const MarketContext = createContext(null);

// ─── Provider ────────────────────────────────────────────────────────────────
export const MarketProvider = ({ children }) => {
  const queryClient = useQueryClient();
  const wsRef = useRef(null);
  const listeners = useRef(new Map()); // Map<string secId, Set<callback>>
  const pendingQueue = useRef([]); // messages queued before WS is open
  const reconnectTimer = useRef(null);
  const reconnectDelay = useRef(1000); // exponential back-off start
  const isMounted = useRef(true);
  const [isConnected, setIsConnected] = useState(false);

  // ── Send helper (queues if not yet open) ─────────────────────────────────
  const safeSend = useCallback((payload) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(typeof payload === "string" ? payload : JSON.stringify(payload));
    } else {
      pendingQueue.current.push(payload);
    }
  }, []);

  // ── Flush queued messages ────────────────────────────────────────────────
  const flushQueue = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    while (pendingQueue.current.length > 0) {
      const msg = pendingQueue.current.shift();
      ws.send(typeof msg === "string" ? msg : JSON.stringify(msg));
    }
  }, []);

  // ── Connect / reconnect ──────────────────────────────────────────────────
  const connect = useCallback(() => {
    if (!isMounted.current) return;

    // Clean up any existing connection
    if (wsRef.current) {
      wsRef.current.onclose = null; // prevent reconnect loop
      wsRef.current.close();
    }

    const ws = new WebSocket("wss://ctrade.jainam.in:31102");
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("[MarketSocket] Connected");
      setIsConnected(true);
      reconnectDelay.current = 1000; // reset back-off

      // Subscribe to all index instruments on connect
      INDEXES.forEach((instrument) => {
        const exchange =
          instrument === "SENSEX" || instrument === "BANKEX"
            ? "BSECM"
            : "NSECM";

        ws.send(
          JSON.stringify({
            Message: "Broadcast",
            EXC: exchange,
            SECID: MultiTradeInstrumentIDs[instrument],
          })
        );
      });

      // Flush anything that was queued while disconnected
      flushQueue();
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.Message !== "Broadcast" || !data.SECID) return;

        const strSecId = String(data.SECID);


        // Build a normalized tick object
        const tick = {
          ltp: data.LTP !== undefined ? parseFloat(data.LTP) : data.ltp !== undefined ? parseFloat(data.ltp) : null,
          change: data.CHN || data.change || 0,
          vol: data.VOL || data.volume || 0,
          oi: data.OI !== undefined ? parseFloat(data.OI) : data.oi !== undefined ? parseFloat(data.oi) : null,
          bids: data.B || null,
          asks: data.A || null,
        };

        // Update react-query cache (used by useMarketData hook)
        // Always set BOTH numeric and string keys so the cache hit works
        // regardless of whether the consumer passed id as number or string.
        const numSecId = Number(data.SECID);
        queryClient.setQueryData(["marketData", numSecId], tick);   // numeric key (e.g. 1, 12)
        queryClient.setQueryData(["marketData", strSecId], tick);   // string key (e.g. "1", "12")

        // Notify all listeners registered for this secId
        if (listeners.current.has(strSecId)) {
          listeners.current.get(strSecId).forEach((cb) => {
            try {
              cb(tick);
            } catch (e) {
              // Don't let a bad listener crash the WS handler
            }
          });
        }
      } catch (e) {
        // ignore parse errors
      }
    };

    ws.onerror = (err) => {
      console.error("[MarketSocket] Error", err);
    };

    ws.onclose = () => {
      console.log("[MarketSocket] Closed");
      setIsConnected(false);
      if (!isMounted.current) return;

      // Exponential back-off reconnect (max 30s)
      const delay = reconnectDelay.current;
      reconnectDelay.current = Math.min(delay * 2, 30000);
      console.log(`[MarketSocket] Reconnecting in ${delay}ms...`);
      reconnectTimer.current = setTimeout(connect, delay);
    };
  }, [queryClient, flushQueue]);

  // ── Boot on mount, teardown on unmount ───────────────────────────────────
  useEffect(() => {
    isMounted.current = true;
    connect();

    return () => {
      isMounted.current = false;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  // ── Public API ───────────────────────────────────────────────────────────

  /**
   * Subscribe to ticks for a secId.
   * Returns an unsubscribe function.
   */
  const subscribe = useCallback((secId, callback) => {
    const id = String(secId);
    if (!listeners.current.has(id)) {
      listeners.current.set(id, new Set());
    }
    listeners.current.get(id).add(callback);

    return () => {
      if (listeners.current.has(id)) {
        listeners.current.get(id).delete(callback);
        // Clean up empty sets
        if (listeners.current.get(id).size === 0) {
          listeners.current.delete(id);
        }
      }
    };
  }, []);

  /**
   * Request the server to broadcast data for a single symbol.
   */
  const addSymbol = useCallback(
    (exchange, secId) => {
      safeSend({ Message: "Broadcast", EXC: exchange, SECID: secId });
    },
    [safeSend]
  );

  /**
   * Batch subscribe to many symbols at once.
   * items = [{ exc: "NSECM", secId: "12345" }, ...]
   * Sends with a small delay between each to avoid rate-limiting.
   */
  const addSymbols = useCallback(
    (items) => {
      items.forEach((item, index) => {
        setTimeout(() => {
          safeSend({
            Message: "Broadcast",
            EXC: item.exc,
            SECID: item.secId,
          });
        }, index * 10); // 10ms gap between sends
      });
    },
    [safeSend]
  );

  return (
    <MarketContext.Provider
      value={{ subscribe, addSymbol, addSymbols, isConnected }}
    >
      {children}
    </MarketContext.Provider>
  );
};

// ─── Hook ────────────────────────────────────────────────────────────────────
export const useMarketContext = () => {
  const context = useContext(MarketContext);
  if (!context) {
    throw new Error("useMarketContext must be used within a MarketProvider");
  }
  return context;
};