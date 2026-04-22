import { useQuery } from "@tanstack/react-query";

export function useMarketData(secId) {
  return useQuery({
    queryKey: ["marketData", secId],
    queryFn: () => null, // no API call
    enabled: false,
    initialData: null,
  });
}