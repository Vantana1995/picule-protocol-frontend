import Web3 from "web3";
import { fetchMultipleNFTMetadataManual } from "../fetchNFTMetadata.js";
import { fetchMultipleERCdata } from "../fetchERCdata.js";

const ICO_ABI = [
  {
    inputs: [
      { internalType: "uint256", name: "_numOfRequest", type: "uint256" },
    ],
    name: "getRequestInfo",
    outputs: [
      { internalType: "address", name: "ercToken", type: "address" },
      { internalType: "address", name: "erc721", type: "address" },
      { internalType: "address", name: "manager", type: "address" },
      { internalType: "address", name: "fundsManager_", type: "address" },
      { internalType: "uint256", name: "target", type: "uint256" },
      { internalType: "uint256", name: "deadline", type: "uint256" },
      { internalType: "uint256", name: "minimum", type: "uint256" },
      { internalType: "uint256", name: "value", type: "uint256" },
      { internalType: "uint256", name: "raised", type: "uint256" },
      { internalType: "bool", name: "completed", type: "bool" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_numOfProject", type: "uint256" },
      { internalType: "address", name: "contributor", type: "address" },
    ],
    name: "getContributorValue",
    outputs: [{ internalType: "uint256", name: "value", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
];
const providerRPC =
  "https://eth-sepolia.g.alchemy.com/v2/OrVnzsLq4Nnt8B0SIP5471lFMfw0OnYA";

const ICO_CONTRACT_ADDRESS = "0x442684ab0402b272916d9600ca3f354f6d58b0e7";

const getContributorValue = async (numOfProject, address) => {
  const web3 = new Web3(providerRPC);
  const icoContract = new web3.eth.Contract(ICO_ABI, ICO_CONTRACT_ADDRESS);
  const contributorValue = await icoContract.methods
    .getContributorValue(numOfProject, address)
    .call();

  return contributorValue;
};
const fetchICOs = async (queryClient) => {
  const cachedData = queryClient.getQueryData(["icoRequests"]);

  if (!cachedData?.data) {
    return [];
  }
  const activeNumbers = cachedData.data.map((ico) => ico.numOfRequest);

  if (activeNumbers.length === 0) {
    return [];
  }

  const web3 = new Web3(providerRPC);
  const icoContract = new web3.eth.Contract(ICO_ABI, ICO_CONTRACT_ADDRESS);

  const activeICOsData = await Promise.all(
    activeNumbers.map(async (numOfRequest) => {
      try {
        const requestInfo = await icoContract.methods
          .getRequestInfo(numOfRequest)
          .call();

        return {
          numOfRequest,
          ercToken: requestInfo.ercToken,
          erc721: requestInfo.erc721,
          manager: requestInfo.manager,
          fundsManager: requestInfo.fundsManager_,
          target: requestInfo.target.toString(),
          deadline: requestInfo.deadline.toString(),
          minimum: requestInfo.minimum.toString(),
          value: requestInfo.value.toString(),
          raised: requestInfo.raised.toString(),
          completed: requestInfo.completed,
        };
      } catch (error) {
        console.error(`Error getting info for ICO ${numOfRequest}:`, error);
        return null;
      }
    })
  );

  const validData = activeICOsData.filter((data) => data !== null);

  queryClient.setQueryData(["icoS"], validData);

  return validData;
};
const separateICOs = (queryClient) => {
  const validData = queryClient.getQueryData(["icoS"]);

  if (!validData) {
    return;
  }
  const currentTime = Math.floor(Date.now() / 1000);

  const completedICOs = validData.filter((ico) => ico.completed === true);
  const activeICOs = validData.filter(
    (ico) => ico.completed === false && parseInt(ico.deadline) > currentTime
  );
  const failedICOs = validData.filter(
    (ico) => ico.completed === false && parseInt(ico.deadline) <= currentTime
  );
  queryClient.setQueryData(["completedICOs"], completedICOs);
  queryClient.setQueryData(["activeICOs"], activeICOs);
  queryClient.setQueryData(["failedICOs"], failedICOs);
};
const fetchActiveICOsMetadata = async (queryClient) => {
  const activeICOs = queryClient.getQueryData(["activeICOs"]) || [];
  const completedICOs = queryClient.getQueryData(["completedICOs"]) || [];
  const failedICOs = queryClient.getQueryData(["failedICOs"]) || [];

  if (activeICOs.length > 0) {
    const activeErc721Addresses = activeICOs.map((ico) => ico.erc721);
    const activeMetadataResults = await fetchMultipleNFTMetadataManual(
      activeErc721Addresses
    );
    queryClient.setQueryData(["activeICOsMetadata"], activeMetadataResults);
  }

  if (completedICOs.length > 0) {
    const completedErc721Addresses = completedICOs.map((ico) => ico.erc721);
    const completedMetadataResults = await fetchMultipleNFTMetadataManual(
      completedErc721Addresses
    );
    queryClient.setQueryData(
      ["finishedICOsMetadata"],
      completedMetadataResults
    );
  }

  if (failedICOs.length > 0) {
    const failedErc721Addresses = failedICOs.map((ico) => ico.erc721);
    const failedMetadataResults = await fetchMultipleNFTMetadataManual(
      failedErc721Addresses
    );
    queryClient.setQueryData(["failedICOsMetadata"], failedMetadataResults);
  }

  return {
    active:
      activeICOs.length > 0
        ? await fetchMultipleNFTMetadataManual(
            activeICOs.map((ico) => ico.erc721)
          )
        : [],
    completed:
      completedICOs.length > 0
        ? await fetchMultipleNFTMetadataManual(
            completedICOs.map((ico) => ico.erc721)
          )
        : [],
    failed:
      failedICOs.length > 0
        ? await fetchMultipleNFTMetadataManual(
            failedICOs.map((ico) => ico.erc721)
          )
        : [],
  };
};
const updateICOs = async (queryClient, newNumbers) => {
  const web3 = new Web3(providerRPC);
  const icoContract = new web3.eth.Contract(ICO_ABI, ICO_CONTRACT_ADDRESS);

  const newICOsData = await Promise.all(
    newNumbers.map(async (numOfRequest) => {
      try {
        const requestInfo = await icoContract.methods
          .getRequestInfo(numOfRequest)
          .call();

        return {
          numOfRequest,
          ercToken: requestInfo.ercToken,
          erc721: requestInfo.erc721,
          manager: requestInfo.manager,
          fundsManager: requestInfo.fundsManager_,
          target: requestInfo.target.toString(),
          deadline: requestInfo.deadline.toString(),
          minimum: requestInfo.minimum.toString(),
          value: requestInfo.value.toString(),
          raised: requestInfo.raised.toString(),
          completed: requestInfo.completed,
        };
      } catch (error) {
        console.error(`Error getting info for ICO ${numOfRequest}:`, error);
        return null;
      }
    })
  );

  const validNewData = newICOsData.filter((data) => data !== null);
  const existingData = queryClient.getQueryData(["icoS"]) || [];
  const updatedData = [...existingData, ...validNewData];
  queryClient.setQueryData(["icoS"], updatedData);
  console.log(validNewData);

  return validNewData;
};
const updateICOsMetadata = async (queryClient, newNumbers) => {
  const activeICOs = queryClient.getQueryData(["activeICOs"]) || [];
  const completedICOs = queryClient.getQueryData(["completedICOs"]) || [];
  const failedICOs = queryClient.getQueryData(["failedICOs"]) || [];

  const newActiveICOs = activeICOs.filter((ico) =>
    newNumbers.includes(ico.numOfRequest)
  );
  if (newActiveICOs.length > 0) {
    const newActiveErc721Addresses = newActiveICOs.map((ico) => ico.erc721);
    const newActiveMetadata = await fetchMultipleNFTMetadataManual(
      newActiveErc721Addresses
    );
    const existingActiveMetadata =
      queryClient.getQueryData(["activeICOsMetadata"]) || [];
    const updatedActiveMetadata = [
      ...existingActiveMetadata,
      ...newActiveMetadata,
    ];
    queryClient.setQueryData(["activeICOsMetadata"], updatedActiveMetadata);
  }

  const newCompletedICOs = completedICOs.filter((ico) =>
    newNumbers.includes(ico.numOfRequest)
  );
  if (newCompletedICOs.length > 0) {
    const newCompletedErc721Addresses = newCompletedICOs.map(
      (ico) => ico.erc721
    );
    const newCompletedMetadata = await fetchMultipleNFTMetadataManual(
      newCompletedErc721Addresses
    );
    const existingCompletedMetadata =
      queryClient.getQueryData(["finishedICOsMetadata"]) || [];
    const updatedCompletedMetadata = [
      ...existingCompletedMetadata,
      ...newCompletedMetadata,
    ];
    queryClient.setQueryData(
      ["finishedICOsMetadata"],
      updatedCompletedMetadata
    );
  }

  const newFailedICOs = failedICOs.filter((ico) =>
    newNumbers.includes(ico.numOfRequest)
  );
  if (newFailedICOs.length > 0) {
    const newFailedErc721Addresses = newFailedICOs.map((ico) => ico.erc721);
    const newFailedMetadata = await fetchMultipleNFTMetadataManual(
      newFailedErc721Addresses
    );
    const existingFailedMetadata =
      queryClient.getQueryData(["failedICOsMetadata"]) || [];
    const updatedFailedMetadata = [
      ...existingFailedMetadata,
      ...newFailedMetadata,
    ];
    queryClient.setQueryData(["failedICOsMetadata"], updatedFailedMetadata);
  }

  return {
    active:
      newActiveICOs.length > 0
        ? await fetchMultipleNFTMetadataManual(
            newActiveICOs.map((ico) => ico.erc721)
          )
        : [],
    completed:
      newCompletedICOs.length > 0
        ? await fetchMultipleNFTMetadataManual(
            newCompletedICOs.map((ico) => ico.erc721)
          )
        : [],
    failed:
      newFailedICOs.length > 0
        ? await fetchMultipleNFTMetadataManual(
            newFailedICOs.map((ico) => ico.erc721)
          )
        : [],
  };
};
const fetchActiveTokensData = async (queryClient) => {
  const activeICOs = queryClient.getQueryData(["activeICOs"]);
  if (!activeICOs || activeICOs.length === 0) {
    return;
  }
  const erc20s = activeICOs.map((ico) => ico.ercToken);
  const metadataResults = await fetchMultipleERCdata(erc20s);
  queryClient.setQueryData(["activeICOsERCMetadata"], metadataResults);
  return metadataResults;
};
const updateActiveTokensData = async (queryClient, newNumbers) => {
  const activeICOs = queryClient.getQueryData(["activeICOs"]);
  const newActiveICOs = activeICOs.filter((ico) =>
    newNumbers.includes(ico.numOfRequest)
  );
  const newErc20s = newActiveICOs.map((ico) => ico.ercToken);
  const newMetadata = await fetchMultipleERCdata(newErc20s);
  if (!Array.isArray(newMetadata)) {
    console.error("fetchMultipleERCdata returned non-array:", newMetadata);
    return [];
  }
  const existingMetadata =
    queryClient.getQueryData(["activeICOsERCMetadata"]) || [];
  const updatedMetadata = [...existingMetadata, ...newMetadata];
  queryClient.setQueryData(["activeICOsERCMetadata"], updatedMetadata);
  return newMetadata;
};

export {
  fetchICOs,
  separateICOs,
  fetchActiveICOsMetadata,
  updateICOs,
  updateICOsMetadata,
  fetchActiveTokensData,
  updateActiveTokensData,
  getContributorValue,
};
