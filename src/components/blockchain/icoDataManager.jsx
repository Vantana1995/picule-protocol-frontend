import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  fetchICORequests,
  apiRequest,
} from "./ico/fetchGraphICO";
import {
  fetchICOs,
  separateICOs,
  fetchActiveICOsMetadata,
  updateICOs,
  updateICOsMetadata,
  fetchActiveTokensData,
  updateActiveTokensData,
} from "./ico/fetchICOdata";

export default function ICODataManager() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const initializeICO = async () => {
      try {
        await fetchICORequests(queryClient);

        await fetchICOs(queryClient);
        separateICOs(queryClient);

        await Promise.all([
          fetchActiveICOsMetadata(queryClient),
          fetchActiveTokensData(queryClient),
        ]);

        // Initial contributions fetch
        // Note: Subsequent updates handled by useContributions() hook
        const allContributions = await apiRequest("/contributions");
        queryClient.setQueryData(["allContributions"], allContributions);
      } catch (error) {
        console.error("ICO initialization failed:", error);
      }
    };

    initializeICO();

    // ✅ REMOVED: setInterval polling (was causing redundant fetches)
    // Contributions are now automatically updated via useContributions() hook
    // with proper React Query caching and refetch intervals

  }, [queryClient]);

  return null;
}
