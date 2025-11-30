import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useMemo } from "react";
import { QUERY_KEYS } from "../utils/constants.js";

export const useICOData = () => {
  const queryClient = useQueryClient();
  const [, forceUpdate] = useState({});

  // Force rerender function
  const forceRerender = () => forceUpdate({});

  // Subscribe to cache changes for all ICO-related data
  useEffect(() => {
    const relevantKeys = [
      QUERY_KEYS.COMPLETED_ICOS,
      QUERY_KEYS.ACTIVE_ICOS,
      QUERY_KEYS.FAILED_ICOS,
      QUERY_KEYS.ACTIVE_METADATA,
      QUERY_KEYS.FINISHED_METADATA,
      QUERY_KEYS.FAILED_METADATA,
    ];

    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated") {
        const queryKey = event.query.queryKey;
        if (
          relevantKeys.some(
            (key) => JSON.stringify(queryKey) === JSON.stringify([key])
          )
        ) {
          console.log("ICO data updated, forcing rerender:", queryKey);
          forceRerender();
        }
      }
    });

    return unsubscribe;
  }, [queryClient]);

  // Get data directly from cache with memoization
  const data = useMemo(() => {
    const completedICOs =
      queryClient.getQueryData([QUERY_KEYS.COMPLETED_ICOS]) || [];
    const activeICOs = queryClient.getQueryData([QUERY_KEYS.ACTIVE_ICOS]) || [];
    const failedICOs = queryClient.getQueryData([QUERY_KEYS.FAILED_ICOS]) || [];
    const activeMetadata =
      queryClient.getQueryData([QUERY_KEYS.ACTIVE_METADATA]) || [];
    const finishedMetadata =
      queryClient.getQueryData([QUERY_KEYS.FINISHED_METADATA]) || [];
    const failedMetadata =
      queryClient.getQueryData([QUERY_KEYS.FAILED_METADATA]) || [];

    console.log("useICOData cache check:", {
      completedICOs: completedICOs.length,
      activeICOs: activeICOs.length,
      failedICOs: failedICOs.length,
      activeMetadata: activeMetadata.length,
      finishedMetadata: finishedMetadata.length,
      failedMetadata: failedMetadata.length,
    });

    return {
      completedICOs,
      activeICOs,
      failedICOs,
      activeMetadata,
      finishedMetadata,
      failedMetadata,
      isLoading: false, // We're reading from cache, so no loading state
      isLoadingMetadata: false,
      error: null,
      metadataError: null,
    };
  }, [queryClient, forceUpdate]);

  return data;
};

export default useICOData;
