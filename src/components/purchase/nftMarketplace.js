import { writeContract } from "wagmi/actions";
import { parseEther } from "viem";
import Web3 from "web3";

export const MARKETPLACE_ADDRESS = "0x6b705c2e5ab18eb9b888ba317420d9f1c5a46dc2";
const web3 = new Web3("https://ethereum-sepolia.gateway.tatum.io");

const MARKETPLACE_ABI = [
  {
    inputs: [
      { internalType: "address", name: "nftContract", type: "address" },
      { internalType: "uint256", name: "tokenId", type: "uint256" },
    ],
    name: "buyToken",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "nftContract", type: "address" },
      { internalType: "uint256", name: "tokenId", type: "uint256" },
    ],
    name: "getListing",
    outputs: [
      {
        components: [
          { internalType: "uint256", name: "price", type: "uint256" },
          { internalType: "address", name: "seller", type: "address" },
        ],
        internalType: "struct Marketplace.Listing",
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "nftContract", type: "address" },
      { internalType: "uint256", name: "tokenId", type: "uint256" },
    ],
    name: "isItemListed",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "nftContract", type: "address" },
      { internalType: "uint256", name: "tokenId", type: "uint256" },
      { internalType: "uint256", name: "price", type: "uint256" },
    ],
    name: "listItem",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "nftContract", type: "address" },
      { internalType: "uint256", name: "tokenId", type: "uint256" },
    ],
    name: "cancelListing",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "nftContract", type: "address" },
      { internalType: "uint256", name: "tokenId", type: "uint256" },
      { internalType: "uint256", name: "newPrice", type: "uint256" },
    ],
    name: "updateListing",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
];

/**
 * Buy an NFT from the marketplace
 * @param {string} nftContract - The NFT contract address
 * @param {string} tokenId - The token ID
 * @param {string} price - The price in ETH/MON
 * @param {string} userAddress - Buyer's address
 * @param {object} wagmiConfig - Wagmi configuration
 * @returns {Promise<object>} Transaction result
 */
export const buyNFT = async (
  nftContract,
  tokenId,
  price,
  userAddress,
  wagmiConfig
) => {
  try {
    // Validate inputs
    if (!nftContract || !tokenId || !price || !userAddress) {
      throw new Error("Missing required parameters");
    }

    // Check if item is still listed
    const isListed = await checkItemListing(nftContract, tokenId);
    if (!isListed) {
      throw new Error("Item is no longer listed for sale");
    }

    // Get current listing info to verify price
    const listing = await getListingInfo(nftContract, tokenId);
    const expectedPrice = parseEther(price.toString());

    if (BigInt(listing.price) !== expectedPrice) {
      throw new Error("Price has changed. Please refresh and try again.");
    }

    // Check if user is trying to buy their own item
    if (listing.seller.toLowerCase() === userAddress.toLowerCase()) {
      throw new Error("Cannot buy your own item");
    }

    // Execute the purchase
    const hash = await writeContract(wagmiConfig, {
      address: MARKETPLACE_ADDRESS,
      abi: MARKETPLACE_ABI,
      functionName: "buyToken",
      args: [nftContract, BigInt(tokenId)],
      value: expectedPrice,
      account: userAddress,
    });

    return {
      success: true,
      hash: hash,
      message: "NFT purchased successfully!",
    };
  } catch (error) {
    console.error("Error buying NFT:", error);

    // Format error message for user
    let errorMessage = "Failed to purchase NFT";

    if (error.message.includes("User denied")) {
      errorMessage = "Transaction was rejected by user";
    } else if (error.message.includes("insufficient funds")) {
      errorMessage = "Insufficient funds to complete purchase";
    } else if (error.message.includes("Incorrect amount")) {
      errorMessage = "Incorrect payment amount";
    } else if (error.message.includes("Cannot buy your own item")) {
      errorMessage = "Cannot purchase your own NFT";
    } else if (error.message.includes("Item not listed")) {
      errorMessage = "This item is no longer available";
    } else if (error.message.includes("Price has changed")) {
      errorMessage = error.message;
    } else if (error.message) {
      errorMessage = error.message;
    }

    throw new Error(errorMessage);
  }
};

/**
 * Check if an item is currently listed
 * @param {string} nftContract - The NFT contract address
 * @param {string} tokenId - The token ID
 * @returns {Promise<boolean>} Whether the item is listed
 */
export const checkItemListing = async (nftContract, tokenId) => {
  try {
    const contract = new web3.eth.Contract(
      MARKETPLACE_ABI,
      MARKETPLACE_ADDRESS
    );
    const isListed = await contract.methods
      .isItemListed(nftContract, tokenId)
      .call();
    return isListed;
  } catch (error) {
    console.error("Error checking item listing:", error);
    return false;
  }
};

/**
 * Get listing information for an item
 * @param {string} nftContract - The NFT contract address
 * @param {string} tokenId - The token ID
 * @returns {Promise<object>} Listing information
 */
export const getListingInfo = async (nftContract, tokenId) => {
  try {
    const contract = new web3.eth.Contract(
      MARKETPLACE_ABI,
      MARKETPLACE_ADDRESS
    );
    const listing = await contract.methods
      .getListing(nftContract, tokenId)
      .call();
    return {
      price: listing.price,
      seller: listing.seller,
    };
  } catch (error) {
    console.error("Error getting listing info:", error);
    throw new Error("Could not fetch listing information");
  }
};

/**
 * Estimate gas for buying an NFT
 * @param {string} nftContract - The NFT contract address
 * @param {string} tokenId - The token ID
 * @param {string} price - The price in ETH/MON
 * @param {string} userAddress - Buyer's address
 * @returns {Promise<string>} Estimated gas
 */
export const estimateBuyGas = async (
  nftContract,
  tokenId,
  price,
  userAddress
) => {
  try {
    const contract = new web3.eth.Contract(
      MARKETPLACE_ABI,
      MARKETPLACE_ADDRESS
    );
    const expectedPrice = parseEther(price.toString());

    const gasEstimate = await contract.methods
      .buyToken(nftContract, tokenId)
      .estimateGas({
        from: userAddress,
        value: expectedPrice.toString(),
      });

    return gasEstimate.toString();
  } catch (error) {
    console.error("Error estimating gas:", error);
    return "300000"; // Default gas estimate
  }
};

/**
 * List an NFT for sale on the marketplace
 * @param {string} nftContract - The NFT contract address
 * @param {string} tokenId - The token ID
 * @param {string} price - The price in ETH/MON
 * @param {string} userAddress - Seller's address
 * @param {object} wagmiConfig - Wagmi configuration
 * @returns {Promise<object>} Transaction result
 */
export const listNFT = async (
  nftContract,
  tokenId,
  price,
  userAddress,
  wagmiConfig
) => {
  try {
    // Validate inputs
    if (!nftContract || !tokenId || !price || !userAddress) {
      throw new Error("Missing required parameters");
    }

    const priceInWei = parseEther(price.toString());

    if (priceInWei <= 0n) {
      throw new Error("Price must be greater than 0");
    }

    // Check if item is already listed
    const isListed = await checkItemListing(nftContract, tokenId);
    if (isListed) {
      throw new Error("Item is already listed for sale");
    }

    // Execute the listing
    const hash = await writeContract(wagmiConfig, {
      address: MARKETPLACE_ADDRESS,
      abi: MARKETPLACE_ABI,
      functionName: "listItem",
      args: [nftContract, BigInt(tokenId), priceInWei],
      account: userAddress,
    });

    return {
      success: true,
      hash: hash,
      message: "NFT listed successfully!",
    };
  } catch (error) {
    console.error("Error listing NFT:", error);
    throw new Error(formatListingError(error));
  }
};

/**
 * Cancel an NFT listing
 * @param {string} nftContract - The NFT contract address
 * @param {string} tokenId - The token ID
 * @param {string} userAddress - Seller's address
 * @param {object} wagmiConfig - Wagmi configuration
 * @returns {Promise<object>} Transaction result
 */
export const cancelListing = async (
  nftContract,
  tokenId,
  userAddress,
  wagmiConfig
) => {
  try {
    // Validate inputs
    if (!nftContract || !tokenId || !userAddress) {
      throw new Error("Missing required parameters");
    }

    // Check if item is listed
    const isListed = await checkItemListing(nftContract, tokenId);
    if (!isListed) {
      throw new Error("Item is not currently listed");
    }

    // Verify ownership through listing info
    const listing = await getListingInfo(nftContract, tokenId);
    if (listing.seller.toLowerCase() !== userAddress.toLowerCase()) {
      throw new Error("You are not the seller of this item");
    }

    // Execute the cancellation
    const hash = await writeContract(wagmiConfig, {
      address: MARKETPLACE_ADDRESS,
      abi: MARKETPLACE_ABI,
      functionName: "cancelListing",
      args: [nftContract, BigInt(tokenId)],
      account: userAddress,
    });

    return {
      success: true,
      hash: hash,
      message: "Listing cancelled successfully!",
    };
  } catch (error) {
    console.error("Error cancelling listing:", error);
    throw new Error(formatListingError(error));
  }
};

/**
 * Update the price of an existing listing
 * @param {string} nftContract - The NFT contract address
 * @param {string} tokenId - The token ID
 * @param {string} newPrice - The new price in ETH/MON
 * @param {string} userAddress - Seller's address
 * @param {object} wagmiConfig - Wagmi configuration
 * @returns {Promise<object>} Transaction result
 */
export const updateListingPrice = async (
  nftContract,
  tokenId,
  newPrice,
  userAddress,
  wagmiConfig
) => {
  try {
    // Validate inputs
    if (!nftContract || !tokenId || !newPrice || !userAddress) {
      throw new Error("Missing required parameters");
    }

    const priceInWei = parseEther(newPrice.toString());

    if (priceInWei <= 0n) {
      throw new Error("Price must be greater than 0");
    }

    // Check if item is listed
    const isListed = await checkItemListing(nftContract, tokenId);
    if (!isListed) {
      throw new Error("Item is not currently listed");
    }

    // Verify ownership
    const listing = await getListingInfo(nftContract, tokenId);
    if (listing.seller.toLowerCase() !== userAddress.toLowerCase()) {
      throw new Error("You are not the seller of this item");
    }

    // Execute the price update
    const hash = await writeContract(wagmiConfig, {
      address: MARKETPLACE_ADDRESS,
      abi: MARKETPLACE_ABI,
      functionName: "updateListing",
      args: [nftContract, BigInt(tokenId), priceInWei],
      account: userAddress,
    });

    return {
      success: true,
      hash: hash,
      message: "Listing price updated successfully!",
    };
  } catch (error) {
    console.error("Error updating listing price:", error);
    throw new Error(formatListingError(error));
  }
};

/**
 * Format listing error messages
 * @param {Error} error - The error object
 * @returns {string} User-friendly error message
 */
export const formatListingError = (error) => {
  const message = error.message || error.toString();

  if (message.includes("User denied")) {
    return "Transaction was rejected by user";
  } else if (message.includes("Not an owner")) {
    return "You don't own this NFT";
  } else if (message.includes("Item already listed")) {
    return "This NFT is already listed for sale";
  } else if (message.includes("Item not listed")) {
    return "This NFT is not currently listed";
  } else if (message.includes("Marketplace not approved")) {
    return "Please approve the marketplace to manage this NFT";
  } else if (message.includes("Price must be greater than 0")) {
    return "Price must be greater than 0";
  } else if (message.includes("You are not the seller")) {
    return "You are not authorized to modify this listing";
  } else if (message.includes("EXPIRED")) {
    return "Transaction deadline exceeded";
  } else {
    return message;
  }
};

/**
 * Format marketplace error messages
 * @param {Error} error - The error object
 * @returns {string} User-friendly error message
 */
export const formatMarketplaceError = (error) => {
  const message = error.message || error.toString();

  if (message.includes("User denied")) {
    return "Transaction was rejected by user";
  } else if (message.includes("insufficient funds")) {
    return "Insufficient funds for transaction";
  } else if (message.includes("Incorrect amount")) {
    return "Incorrect payment amount sent";
  } else if (message.includes("Cannot buy your own item")) {
    return "You cannot buy your own NFT";
  } else if (message.includes("Item not listed")) {
    return "This NFT is no longer listed for sale";
  } else if (message.includes("Marketplace not approved")) {
    return "NFT is not approved for marketplace sale";
  } else if (message.includes("EXPIRED")) {
    return "Transaction deadline exceeded";
  } else {
    return `Purchase failed: ${message}`;
  }
};
