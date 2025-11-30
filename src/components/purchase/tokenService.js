import { writeContract } from "wagmi/actions";
import { parseEther } from "viem";

const ICO_ABI = [
  {
    inputs: [
      { internalType: "uint256", name: "_numOfRequest", type: "uint256" },
    ],
    name: "contribution",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_numOfRequest", type: "uint256" },
    ],
    name: "requestYourToken",
    outputs: [{ internalType: "uint256", name: "amount", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_numOfRequest", type: "uint256" },
    ],
    name: "refund",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
];

export const requestYourToken = async (
  wagmiConfig,
  icoContract,
  projectNum,
  chainId
) => {
  const args = [parseEther(projectNum.toString())];
  const hash = await writeContract(wagmiConfig, {
    address: icoContract,
    abi: ICO_ABI,
    functionName: "requestYourToken",
    args: args,
    chainId: chainId,
    value: 0,
  });
  return hash;
};

export const refund = async (wagmiConfig, icoContract, projectNum, chainId) => {
  const args = [parseEther(projectNum.toString())];
  const hash = await writeContract(wagmiConfig, {
    address: icoContract,
    abi: ICO_ABI,
    functionName: "refund",
    args: args,
    chainId: chainId,
    value: 0,
  });
  return hash;
};

export const buyTokens = async (
  wagmiConfig,
  icoContract,
  projectNum,
  amount,
  chainId
) => {
  try {
    const args = [parseEther(projectNum.toString())];

    const hash = await writeContract(wagmiConfig, {
      address: icoContract,
      abi: ICO_ABI,
      functionName: "contribution",
      args: args,
      chainId: chainId,
      value: parseEther(amount.toString()),
    });

    return hash;
  } catch (error) {
    console.error("Error buying tokens:", error);
    throw error;
  }
};

export const checkIcoStatus = (project) => {
  if (!project.endTime) {
    return false;
  }

  const endDate = new Date(project.endTime);
  const now = new Date();

  return now > endDate;
};
