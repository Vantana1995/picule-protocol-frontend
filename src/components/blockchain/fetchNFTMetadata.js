import Web3 from "web3";

const PRC_URL =
  "https://eth-sepolia.g.alchemy.com/v2/OrVnzsLq4Nnt8B0SIP5471lFMfw0OnYA";
const NFT_ABI = [
  {
    inputs: [{ internalType: "uint256", name: "tokenId", type: "uint256" }],
    name: "tokenURI",
    outputs: [{ internalType: "string", name: "", type: "string" }],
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
    name: "nextTokenId",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "tokenId", type: "uint256" }],
    name: "ownerOf",
    outputs: [{ internalType: "address", name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
];
const web3 = new Web3(PRC_URL);

const fetchAndFormatNFTMetadata = async (contractAddress, tokenId) => {
  try {
    const contract = new web3.eth.Contract(NFT_ABI, contractAddress);
    const contractName = await Promise.race([
      contract.methods.name().call(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Contract name call timeout")), 10000)
      ),
    ]);

    console.log(`Contract name: ${contractName}`);

    let nextTokenId = 0;
    try {
      const nextTokenIdResult = await Promise.race([
        contract.methods.nextTokenId().call(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("NextTokenId call timeout")), 10000)
        ),
      ]);
      nextTokenId = parseInt(nextTokenIdResult);
      console.log(`Next token ID: ${nextTokenId}`);
    } catch (error) {
      console.log(`Cannot get nextTokenId: ${error.message}`);
    }

    let tokenURI;
    let actualTokenId = tokenId;

    if (!tokenURI || tokenURI.trim() === "") {
      return {
        contractAddress: contractAddress,
        contractName: contractName,
        tokenId: actualTokenId.toString(),
        name: `${contractName} Token #${actualTokenId}`,
        description: "Token URI is empty or not set",
        image: "",
        attributes: [],
        tokenURI: tokenURI,
        error: "Empty token URI",
      };
    }

    console.log(`Fetching metadata from URI: ${tokenURI}`);

    const response = await Promise.race([
      fetch(tokenURI),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Metadata fetch timeout")), 15000)
      ),
    ]);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const metadata = await response.json();
    console.log(`Metadata for ${contractAddress}:`, metadata);

    const result = {
      contractAddress: contractAddress,
      contractName: contractName,
      tokenId: metadata.edition,
      name: metadata.name || `${contractName} Token #${actualTokenId}`,
      description: metadata.description || "",
      image: metadata.image || "",
      attributes: metadata.attributes || [],
      tokenURI,
      nextTokenId: nextTokenId,
    };

    console.log(`Final result for ${contractAddress}:`, result);
    return result;
  } catch (error) {
    console.error(`Error fetching metadata for ${contractAddress}:`, error);
    throw error;
  }
};

export const fetchMultipleNFTMetadata = async (contractAddresses) => {
  try {
    const promises = contractAddresses.map(async (contractAddress) => {
      try {
        return await fetchAndFormatNFTMetadata(contractAddress, 1);
      } catch (error) {
        console.error(
          `Failed to fetch data from NFT ${contractAddress}:`,
          error
        );
        return null;
      }
    });

    const result = await Promise.all(promises);
    const validResults = result.filter((result) => result !== null);

    return validResults;
  } catch (error) {
    console.error("Failed to get NFT data:", error);
    throw error;
  }
};

const fetchSpecificNFTMetadata = async (contractAddress, tokenId) => {
  try {
    const contract = new web3.eth.Contract(NFT_ABI, contractAddress);

    const contractName = await Promise.race([
      contract.methods.name().call(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Contract name call timeout")), 10000)
      ),
    ]);

    const tokenURI = await Promise.race([
      contract.methods.tokenURI(tokenId).call(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("TokenURI call timeout")), 10000)
      ),
    ]);

    if (!tokenURI || tokenURI.trim() === "") {
      return {
        contractAddress: contractAddress,
        contractName: contractName,
        tokenId: tokenId.toString(),
        name: `${contractName} #${tokenId}`,
        description: "Token URI is empty or not set",
        image: "",
        attributes: [],
        tokenURI: tokenURI,
        error: "Empty token URI",
      };
    }

    const response = await Promise.race([
      fetch(tokenURI),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Metadata fetch timeout")), 15000)
      ),
    ]);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const metadata = await response.json();

    return {
      contractAddress: contractAddress,
      contractName: contractName,
      tokenId: tokenId.toString(),
      name: metadata.name || `${contractName} #${tokenId}`,
      description: metadata.description || "",
      image: metadata.image || "",
      artist: metadata.artist || metadata.creator || "",
      attributes: metadata.attributes || [],
      tokenURI,
      edition: metadata.edition,
    };
  } catch (error) {
    console.error(
      `Error fetching metadata for ${contractAddress}#${tokenId}:`,
      error
    );
    return {
      contractAddress: contractAddress,
      contractName: "Unknown Contract",
      tokenId: tokenId.toString(),
      name: `NFT #${tokenId}`,
      description: "",
      image: "",
      attributes: [],
      tokenURI: "",
      error: error.message,
    };
  }
};

export const fetchMultipleSpecificNFTMetadata = async (nftList) => {
  try {
    if (!Array.isArray(nftList) || nftList.length === 0) {
      return [];
    }

    const promises = nftList.map(async ({ contractAddress, tokenId }) => {
      try {
        return await fetchSpecificNFTMetadata(contractAddress, tokenId);
      } catch (error) {
        console.error(
          `Failed to fetch data for ${contractAddress}#${tokenId}:`,
          error
        );
        return {
          contractAddress: contractAddress,
          tokenId: tokenId.toString(),
          name: `NFT #${tokenId}`,
          description: "",
          image: "",
          attributes: [],
          tokenURI: "",
          error: error.message,
        };
      }
    });

    const results = await Promise.all(promises);
    return results;
  } catch (error) {
    console.error("Failed to get multiple NFT metadata:", error);
    throw error;
  }
};

export const fetchSingleNFTMetadata = async (contractAddress, tokenId) => {
  return await fetchSpecificNFTMetadata(contractAddress, tokenId);
};

async function decodeSlot12AsURI(contractAddress) {
  const slot12 = await web3.eth.getStorageAt(contractAddress, 13);
  const lastByte = parseInt(slot12.slice(-2), 16);

  if (lastByte % 2 === 1) {
    const actualLength = (lastByte - 1) / 2;
    const dataSlotHash = web3.utils.keccak256(
      web3.utils.padLeft(web3.utils.toHex(13), 64)
    );

    let fullData = "";
    const slotsNeeded = Math.ceil(actualLength / 32);

    for (let i = 0; i < slotsNeeded; i++) {
      const slotIndex = BigInt(dataSlotHash) + BigInt(i);
      const slotIndexHex = "0x" + slotIndex.toString(16);
      const slotData = await web3.eth.getStorageAt(
        contractAddress,
        slotIndexHex
      );
      fullData += slotData.slice(2);
    }

    return web3.utils.hexToUtf8("0x" + fullData.slice(0, actualLength * 2));
  } else if (lastByte % 2 === 0 && lastByte > 0) {
    const actualLength = lastByte / 2;
    const hexData = slot12.slice(2, 2 + actualLength * 2);
    return web3.utils.hexToUtf8("0x" + hexData);
  } else {
    return null;
  }
}

const manualFetchMetadata = async (contractAddress) => {
  try {
    const contract = new web3.eth.Contract(NFT_ABI, contractAddress);
    const tokenId = 1;
    const contractName = await Promise.race([
      contract.methods.name().call(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Contract name call timeout")), 10000)
      ),
    ]);

    const baseURI = await decodeSlot12AsURI(contractAddress);

    if (!baseURI) {
      return {
        contractAddress: contractAddress,
        contractName: contractName,
        tokenId: tokenId.toString(),
        name: `${contractName} Token #${tokenId}`,
        description: "Base URI not found in storage slot 12",
        image: "",
        attributes: [],
        tokenURI: "",
        error: "No base URI found",
      };
    }

    const fullURI = baseURI + tokenId.toString() + ".json";

    const response = await Promise.race([
      fetch(fullURI),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Metadata fetch timeout")), 15000)
      ),
    ]);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const metadata = await response.json();

    return {
      contractAddress: contractAddress,
      contractName: contractName,
      tokenId: metadata.edition,
      name: metadata.name || `${contractName} Token #${tokenId}`,
      description: metadata.description || "",
      image: metadata.image || "",
      url: metadata.external_url || "",
      artist: metadata.artist || "",
      attributes: metadata.attributes || [],
      tokenURI: fullURI,
    };
  } catch (error) {
    throw new Error(
      `Error in manual fetch for ${contractAddress}: ${error.message}`
    );
  }
};
export const fetchMultipleNFTMetadataManual = async (contractAddresses) => {
  try {
    const promises = contractAddresses.map(async (contractAddress) => {
      try {
        return await manualFetchMetadata(contractAddress);
      } catch (error) {
        console.error(
          `Failed to fetch data from NFT ${contractAddress}:`,
          error
        );
        return null;
      }
    });

    const result = await Promise.all(promises);
    const validResults = result.filter((result) => result !== null);

    return validResults;
  } catch (error) {
    console.error("Failed to get NFT data:", error);
    throw error;
  }
};
export const checkNFTOwner = async (contractAddress, tokenId) => {
  try {
    const contract = new web3.eth.Contract(NFT_ABI, contractAddress);
    const owner = await contract.methods.ownerOf(tokenId).call();
    return owner;
  } catch (error) {
    console.error(
      `Error checking owner for ${contractAddress}#${tokenId}:`,
      error
    );
    return null;
  }
};
