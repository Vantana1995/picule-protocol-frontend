import Web3 from "web3";

const web3 = new Web3("https://ethereum-sepolia.gateway.tatum.io");

const ERC20_ABI = [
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
    inputs: [],
    name: "decimals",
    outputs: [{ internalType: "uint8", name: "", type: "uint8" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "totalSupply",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "MAX_SUPPLY",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
];

const ERC721_ABI = [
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
    inputs: [],
    name: "nextTokenId",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
];

const fetchERC20Data = async (contractAddress) => {
  try {
    const contract = new web3.eth.Contract(ERC20_ABI, contractAddress);

    const [name, symbol, decimals, totalSupply, maxSupply] = await Promise.all([
      contract.methods.name().call(),
      contract.methods.symbol().call(),
      contract.methods.decimals().call(),
      contract.methods.totalSupply().call(),
      contract.methods
        .MAX_SUPPLY()
        .call()
        .catch(() => "0"),
    ]);

    return {
      id: contractAddress,
      name,
      symbol,
      decimals: parseInt(decimals),
      totalSupply,
      maxSupply,
    };
  } catch (error) {
    console.error(`Error fetching ERC20 data for ${contractAddress}:`, error);
    return {
      id: contractAddress,
      name: "Unknown Token",
      symbol: "UNK",
      decimals: 18,
      totalSupply: "0",
      maxSupply: "0",
    };
  }
};

const fetchERC721Data = async (contractAddress) => {
  try {
    const contract = new web3.eth.Contract(ERC721_ABI, contractAddress);

    const [name, symbol, nextTokenId] = await Promise.all([
      contract.methods.name().call(),
      contract.methods.symbol().call(),
      contract.methods
        .nextTokenId()
        .call()
        .catch(() => "0"),
    ]);

    const totalSupply =
      nextTokenId > 0 ? (parseInt(nextTokenId) - 1).toString() : "0";

    return {
      id: contractAddress,
      name,
      symbol,
      totalSupply,
    };
  } catch (error) {
    console.error(`Error fetching ERC721 data for ${contractAddress}:`, error);
    return {
      id: contractAddress,
      name: "Unknown NFT",
      symbol: "UNKNFT",
      totalSupply: "0",
    };
  }
};

export const fetchLegacyProjectData = async (legacyICO) => {
  try {
    const [tokenData, nftData] = await Promise.all([
      fetchERC20Data(legacyICO.ercToken),
      fetchERC721Data(legacyICO.erc721),
    ]);

    return {
      id: `legacy-project-0`,
      icoId: 0,
      creator: {
        id: "0x8b78EbA33460Ad98004dcE874e8Ed29cBd99EF98",
      },
      token: tokenData,
      nft: nftData,
      fundsManager: {
        id: legacyICO.fundsManager,
      },
      createdAt: "0",
      transaction: {
        id: "legacy-tx",
        blockNumber: "0",
        timestamp: "0",
      },
      isLegacyProject: true,
      legacyContractData: {
        target: legacyICO.target,
        deadline: legacyICO.deadline,
        minimum: legacyICO.minimum,
        value: legacyICO.value,
        raised: legacyICO.raised,
        completed: legacyICO.completed,
        ercToken: legacyICO.ercToken,
        erc721: legacyICO.erc721,
        manager: legacyICO.manager,
        fundsManager: legacyICO.fundsManager,
        numOfRequest: legacyICO.numOfRequest,
      },
    };
  } catch (error) {
    console.error("Error fetching legacy project data:", error);
    throw error;
  }
};

export const fetchMultipleERC20Data = async (contractAddresses) => {
  const promises = contractAddresses.map((address) => fetchERC20Data(address));
  const results = await Promise.all(promises);
  return results.filter((result) => result !== null);
};

export const fetchMultipleERC721Data = async (contractAddresses) => {
  const promises = contractAddresses.map((address) => fetchERC721Data(address));
  const results = await Promise.all(promises);
  return results.filter((result) => result !== null);
};
