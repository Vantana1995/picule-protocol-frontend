export const API_ENDPOINTS = {
  ICO_REQUESTS: "/ico-requests",
  CONTRIBUTIONS: "/contributions",
  ACCOUNTS: "/accounts",
  STATS: "/stats/global",
};

export const QUERY_KEYS = {
  ICO_REQUESTS: "icoRequests",
  ALL_CONTRIBUTIONS: "allContributions",
  COMPLETED_ICOS: "completedICOs",
  ACTIVE_ICOS: "activeICOs",
  FAILED_ICOS: "failedICOs",
  ACTIVE_METADATA: "activeICOsMetadata",
  FINISHED_METADATA: "finishedICOsMetadata",
  FAILED_METADATA: "failedICOsMetadata",
  ACCOUNT: "account",
  STATS: "stats",
};

export const CACHE_TIMES = {
  STALE_TIME_INFINITE: Infinity,
  STALE_TIME_30_SECONDS: 30000,
  STALE_TIME_5_MINUTES: 300000,
  REFETCH_INTERVAL_10_SECONDS: 10000,
  REFETCH_INTERVAL_1_MINUTE: 60000,
};
