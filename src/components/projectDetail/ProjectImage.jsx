import { useQueryClient } from "@tanstack/react-query";

export default function ProjectImage({ project, status }) {
  const erc721 = project.erc721;
  const queryClient = useQueryClient();
  const getQueryKey = () => {
    switch (status) {
      case "actual":
        return ["activeICOsMetadata"];
      case "finished":
        return ["finishedICOsMetadata"];
      case "failed":
        return ["failedICOsMetadata"];
      default:
        return null;
    }
  };
  const queryKey = getQueryKey();

  const nftMetadata = queryClient.getQueryData(queryKey);
  console.log(nftMetadata);

  const foundNFT = nftMetadata.find(
    (nft) => nft.contractAddress?.toLowerCase() === erc721?.toLowerCase()
  );

  return foundNFT?.image || null;
}
