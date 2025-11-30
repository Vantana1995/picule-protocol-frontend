import Web3 from "web3";

const FUNDS_MANAGER_ABI = [
  {
    inputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    name: "checkpointAmountToReceive",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "checkpointNumber",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
];

const providerRPC = "https://ethereum-sepolia.gateway.tatum.io";
let web3Instance = null;

const initWeb3 = () => {
  if (!web3Instance) {
    web3Instance = new Web3(providerRPC);
  }
  return web3Instance;
};

export const unpackCheckpointAmount = (packedAmount) => {
  try {
    const bigIntAmount = BigInt(packedAmount);

    const token0Amount = bigIntAmount >> 128n;

    const mask128 = (1n << 128n) - 1n;
    const token1Amount = bigIntAmount & mask128;

    return {
      token0Amount: token0Amount.toString(),
      token1Amount: token1Amount.toString(),
    };
  } catch (error) {
    console.error("Error unpacking checkpoint amount:", error);
    return {
      token0Amount: "0",
      token1Amount: "0",
    };
  }
};

export const getCurrentCheckpointNumber = async (fundsManagerAddress) => {
  try {
    const web3 = initWeb3();
    const contract = new web3.eth.Contract(
      FUNDS_MANAGER_ABI,
      fundsManagerAddress
    );

    const checkpointNumber = await contract.methods.checkpointNumber().call();
    return parseInt(checkpointNumber);
  } catch (error) {
    console.error(
      `Error getting current checkpoint number from ${fundsManagerAddress}:`,
      error
    );
    throw error;
  }
};

export const getCheckpointAmountToReceive = async (
  fundsManagerAddress,
  checkpointNumber
) => {
  try {
    const web3 = initWeb3();
    const contract = new web3.eth.Contract(
      FUNDS_MANAGER_ABI,
      fundsManagerAddress
    );

    const packedAmount = await contract.methods
      .checkpointAmountToReceive(checkpointNumber)
      .call();

    return unpackCheckpointAmount(packedAmount);
  } catch (error) {
    console.error(
      `Error getting checkpoint ${checkpointNumber} from ${fundsManagerAddress}:`,
      error
    );
    throw error;
  }
};

export const getBatchCheckpointAmounts = async (
  fundsManagerAddress,
  checkpointNumbers
) => {
  try {
    if (!checkpointNumbers || checkpointNumbers.length === 0) {
      return {};
    }

    const web3 = initWeb3();
    const contract = new web3.eth.Contract(
      FUNDS_MANAGER_ABI,
      fundsManagerAddress
    );

    const promises = checkpointNumbers.map(async (checkpointNumber) => {
      try {
        const packedAmount = await contract.methods
          .checkpointAmountToReceive(checkpointNumber)
          .call();
        return {
          checkpointNumber,
          ...unpackCheckpointAmount(packedAmount),
        };
      } catch (error) {
        console.error(`Error getting checkpoint ${checkpointNumber}:`, error);
        return {
          checkpointNumber,
          token0Amount: "0",
          token1Amount: "0",
          error: error.message,
        };
      }
    });

    const results = await Promise.all(promises);

    const checkpointData = {};
    results.forEach((result) => {
      checkpointData[result.checkpointNumber] = {
        token0Amount: result.token0Amount,
        token1Amount: result.token1Amount,
        error: result.error,
      };
    });

    return checkpointData;
  } catch (error) {
    console.error(
      `Error getting batch checkpoints from ${fundsManagerAddress}:`,
      error
    );
    throw error;
  }
};
