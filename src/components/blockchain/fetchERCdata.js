import Web3 from "web3";

const RPC_URL = "https://ethereum-sepolia.gateway.tatum.io";

const ERC_ABI = [
  {
    inputs: [],
    name: "MAX_SUPPLY",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "name",
    outputs: [{ internalType: "string", name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "symbol",
    outputs: [{ internalType: "string", name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
];

const web3 = new Web3(RPC_URL);

const getNetworkName = (chainId) => {
  const networks = {
    1: "Ethereum Mainnet",
    11155111: "Sepolia Testnet",
    137: "Polygon Mainnet",
    80001: "Polygon Mumbai",
    56: "BSC Mainnet",
    97: "BSC Testnet",
    10: "Optimism",
    42161: "Arbitrum One",
    5: "Goerli Testnet",
  };

  return networks[chainId] || `Unknown Network (Chain ID: ${chainId})`;
};

let networkInfo = null;

const getNetworkInfo = async () => {
  if (!networkInfo) {
    try {
      const chainId = await web3.eth.getChainId();
      const networkName = getNetworkName(Number(chainId));

      networkInfo = {
        chainId: Number(chainId),
        networkName,
      };
    } catch (error) {
      console.error("Error getting network info:", error);
      networkInfo = {
        chainId: null,
        networkName: "Unknown Network",
      };
    }
  }

  return networkInfo;
};

const fetchAndFormatERCdata = async (contractAddress) => {
  const contract = new web3.eth.Contract(ERC_ABI, contractAddress);
  const name = await contract.methods.name().call();
  const symbol = await contract.methods.symbol().call();
  const maxSupply = await contract.methods.MAX_SUPPLY().call();

  const network = await getNetworkInfo();

  return {
    name,
    symbol,
    maxSupply,
    chainId: network.chainId,
    networkName: network.networkName,
    contractAddress,
  };
};

export const fetchMultipleERCdata = async (contractAddresses) => {
  const promises = contractAddresses.map(async (contractAddress) => {
    try {
      const data = await fetchAndFormatERCdata(contractAddress);
      return {
        contractAddress,
        ...data,
      };
    } catch (error) {
      console.error(`Error fetching data for ${contractAddress}:`, error);
      return null;
    }
  });

  const results = await Promise.all(promises);
  const validResults = results.filter((result) => result !== null);

  return validResults;
};

export const getCurrentNetwork = async () => {
  return await getNetworkInfo();
};

class BatchBalanceService {
  constructor() {
    this.web3 = new Web3(RPC_URL);
  }

  /**
   * @param {string} userAddress - user address
   * @param {string[]} tokenAddresses - addresses massive
   * @returns {Promise<Array>} massive of objects
   */
  async getBatchBalances(userAddress, tokenAddresses) {
    try {
      if (
        !userAddress ||
        !Array.isArray(tokenAddresses) ||
        tokenAddresses.length === 0
      ) {
        throw new Error(
          "Invalid parameters: userAddress and tokenAddresses array are required"
        );
      }

      // Use Promise.all for parallel requests instead of batch
      const promises = tokenAddresses.map(async (tokenAddress) => {
        try {
          const contract = new this.web3.eth.Contract(ERC_ABI, tokenAddress);
          const balance = await contract.methods.balanceOf(userAddress).call();

          return {
            tokenAddress: tokenAddress.toLowerCase(),
            balance: balance,
            error: null,
            success: true,
          };
        } catch (error) {
          console.warn(
            `Error fetching balance for token ${tokenAddress}:`,
            error.message
          );
          return {
            tokenAddress: tokenAddress.toLowerCase(),
            balance: "0",
            error: error.message,
            success: false,
          };
        }
      });

      const results = await Promise.all(promises);

      return {
        userAddress: userAddress.toLowerCase(),
        totalTokensChecked: tokenAddresses.length,
        balances: results,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error("Batch balance request failed:", error);
      throw error;
    }
  }

  /**
   * @param {string} balance - balance in wei
   * @param {number} decimals - decimals
   * @returns {string} formatted balance
   */
  formatBalance(balance, decimals = 18) {
    try {
      // ✅ FIXED: Properly handle any decimal count, not just 18
      // Previous bug: used "wei" for non-18 decimals which doesn't format correctly
      const balanceBigInt = BigInt(balance);
      const divisor = BigInt(10) ** BigInt(decimals);

      // Calculate integer and fractional parts
      const integerPart = balanceBigInt / divisor;
      const fractionalPart = balanceBigInt % divisor;

      // Format fractional part with leading zeros
      const fractionalStr = fractionalPart.toString().padStart(decimals, '0');

      // Remove trailing zeros from fractional part
      const trimmedFractional = fractionalStr.replace(/0+$/, '');

      // Return formatted balance
      if (trimmedFractional === '') {
        return integerPart.toString();
      }
      return `${integerPart}.${trimmedFractional}`;
    } catch (error) {
      console.warn("❌ Error formatting balance:", error);
      return "0";
    }
  }

  /**
   * @param {string} userAddress - user address
   * @param {string} tokenAddress - token address
   * @returns {Promise<Object>} object with balance
   */
  async getSingleBalance(userAddress, tokenAddress) {
    try {
      const contract = new this.web3.eth.Contract(ERC_ABI, tokenAddress);
      const balance = await contract.methods.balanceOf(userAddress).call();

      return {
        tokenAddress: tokenAddress.toLowerCase(),
        balance,
        error: null,
        success: true,
      };
    } catch (error) {
      console.error(
        `❌ Error fetching single balance for token ${tokenAddress}:`,
        error
      );
      return {
        tokenAddress: tokenAddress.toLowerCase(),
        balance: "0",
        error: error.message,
        success: false,
      };
    }
  }
}
const batchBalanceService = new BatchBalanceService();

export default batchBalanceService;
