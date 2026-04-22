import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { INDEXES, MultiTradeInstrumentIDs } from "../data/instrumentid";

export default function useMarketSocket() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const ws = new WebSocket("wss://ctrade.jainam.in:31102");

    ws.onopen = () => {
      console.log("WebSocket Connected");

      INDEXES.forEach((instrument) => {
        const exchange =
          instrument === "SENSEX" || instrument === "BANKEX"
            ? "BSECM"
            : "NSECM";

        const payload = {
          Message: "Broadcast",
          EXC: exchange,
          SECID: MultiTradeInstrumentIDs[instrument],
        };

        ws.send(JSON.stringify(payload));
      });
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.Message === "Broadcast") {
        const secId = parseInt(data.SECID) || data.SECID;

        const marketDataUpdate = {
          ltp: data.LTP || data.ltp || null,
          change: data.CHN || data.change || 0,
        };

        // ✅ UPDATE ONLY THIS STOCK
        queryClient.setQueryData(
          ["marketData", secId],
          marketDataUpdate
        );
      }
    };

    ws.onerror = (err) => {
      console.error("WebSocket Error", err);
    };

    ws.onclose = () => {
      console.log("WebSocket Closed");
    };

    return () => {
      ws.close();
    };
  }, [queryClient]);
}