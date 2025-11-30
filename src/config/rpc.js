import Web3 from "web3";

// RPC Configuration - Unified endpoint for all dex operations
export const RPC_CONFIG = {
  // Primary RPC endpoint (Alchemy for better reliability and speed)
  primary: import.meta.env.VITE_RPC_URL || "https://eth-sepolia.g.alchemy.com/v2/OrVnzsLq4Nnt8B0SIP5471lFMfw0OnYA",

  // Fallback RPC endpoint (in case primary fails)
  fallback: "https://ethereum-sepolia.gateway.tatum.io",

  // Request timeout in milliseconds
  timeout: 10000,

  // Network configuration
  network: {
    chainId: 11155111, // Sepolia testnet
    name: "Sepolia",
  }
};

// Create a singleton Web3 instance
let web3Instance = null;

/**
 * Get or create Web3 instance with primary RPC
 * @returns {Web3} Web3 instance
 */
export const getWeb3Instance = () => {
  if (!web3Instance) {
    web3Instance = new Web3(RPC_CONFIG.primary);
  }
  return web3Instance;
};

/**
 * Get Web3 instance with fallback RPC
 * @returns {Web3} Web3 instance with fallback endpoint
 */
export const getFallbackWeb3Instance = () => {
  return new Web3(RPC_CONFIG.fallback);
};

/**
 * Reset Web3 instance (useful for testing or switching networks)
 */
export const resetWeb3Instance = () => {
  web3Instance = null;
};

/**
 * Validate current network matches expected network
 * @param {Web3} web3 - Web3 instance
 * @returns {Promise<boolean>} True if network matches
 */
export const validateNetwork = async (web3) => {
  try {
    const chainId = await web3.eth.getChainId();
    return Number(chainId) === RPC_CONFIG.network.chainId;
  } catch (error) {
    console.error("Network validation error:", error);
    return false;
  }
};

export default getWeb3Instance;
