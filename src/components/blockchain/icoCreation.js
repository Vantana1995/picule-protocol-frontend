import Web3 from "web3";

// Contract address and ABI
const CONTRACT_ADDRESS = "0x442684ab0402b272916d9600ca3f354f6d58b0e7";

const ICO_FACTORY_ABI = [
  {
    inputs: [
      { internalType: "string", name: "tokenName", type: "string" },
      { internalType: "string", name: "tokenSymbol", type: "string" },
      { internalType: "string", name: "erc721Name", type: "string" },
      { internalType: "string", name: "erc721Symbol", type: "string" },
      { internalType: "string", name: "baseURI", type: "string" },
    ],
    name: "createProject",
    outputs: [
      { internalType: "address", name: "token", type: "address" },
      { internalType: "address", name: "erc721", type: "address" },
      { internalType: "address", name: "_fundsManager", type: "address" },
      { internalType: "uint256", name: "icoID", type: "uint256" },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },
];

// Initialize Web3
let web3Instance = null;

const initWeb3 = () => {
  if (typeof window !== "undefined" && window.ethereum) {
    web3Instance = new Web3(window.ethereum);
    return web3Instance;
  }
  throw new Error("MetaMask is not installed");
};

// Validate string length (max 32 bytes)
const validateStringLength = (str, fieldName) => {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(str);
  if (bytes.length > 32) {
    throw new Error(
      `${fieldName} exceeds 32 bytes limit (current: ${bytes.length} bytes)`
    );
  }
  return true;
};

// Main function to create project
export const createProject = async (projectData) => {
  try {
    const { tokenName, tokenSymbol, erc721Name, erc721Symbol, baseURI } =
      projectData;

    // Validate all inputs
    validateStringLength(tokenName, "Token Name");
    validateStringLength(tokenSymbol, "Token Symbol");
    validateStringLength(erc721Name, "NFT Collection Name");
    validateStringLength(erc721Symbol, "NFT Collection Symbol");

    // Initialize Web3 and get accounts
    const web3 = initWeb3();
    const accounts = await web3.eth.getAccounts();

    if (accounts.length === 0) {
      throw new Error("No wallet connected");
    }

    const userAccount = accounts[0];

    // Create contract instance
    const contract = new web3.eth.Contract(ICO_FACTORY_ABI, CONTRACT_ADDRESS);

    // Estimate gas
    const gasEstimate = await contract.methods
      .createProject(tokenName, tokenSymbol, erc721Name, erc721Symbol, baseURI)
      .estimateGas({ from: userAccount });

    // Add 20% buffer to gas estimate
    const gasLimit = Math.floor(gasEstimate * 1.2);

    // Send transaction
    const tx = await contract.methods
      .createProject(tokenName, tokenSymbol, erc721Name, erc721Symbol, baseURI)
      .send({
        from: userAccount,
        gas: gasLimit,
      });

    // Parse return values from transaction receipt
    const createProjectEvent = tx.events?.ProjectCreated;

    if (createProjectEvent) {
      const { token, erc721, _fundsManager, icoID } =
        createProjectEvent.returnValues;

      return {
        success: true,
        transactionHash: tx.transactionHash,
        blockNumber: tx.blockNumber,
        results: {
          token,
          erc721,
          fundsManager: _fundsManager,
          icoID: icoID.toString(),
        },
      };
    } else {
      // Fallback: try to get return values from transaction logs
      return {
        success: true,
        transactionHash: tx.transactionHash,
        blockNumber: tx.blockNumber,
        results: {
          message:
            "Project created successfully. Return values will be available after block confirmation.",
        },
      };
    }
  } catch (error) {
    console.error("Error creating project:", error);

    // Handle specific error types
    if (error.message.includes("User denied")) {
      throw new Error("Transaction was rejected by user");
    } else if (error.message.includes("insufficient funds")) {
      throw new Error("Insufficient funds to complete transaction");
    } else if (error.message.includes("exceeds 32 bytes")) {
      throw error; // Re-throw validation errors as-is
    } else if (error.message.includes("Base URI must be")) {
      throw error; // Re-throw validation errors as-is
    } else {
      throw new Error(`Failed to create project: ${error.message}`);
    }
  }
};
