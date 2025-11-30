import "./style/ProjectHeader.css";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../ui/ThemeContent";

export default function ProjectHeader({
  project,
  showDescription = true,
  status,
}) {
  const { theme } = useTheme();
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

  const foundNFT = nftMetadata.find(
    (nft) => nft.contractAddress?.toLowerCase() === erc721?.toLowerCase()
  );
  return (
    <div className={`project-header-info ${theme}`}>
      <img
        src={foundNFT.image}
        alt={foundNFT.contractName}
        className="project-logo"
      />
      <div className="project-text">
        <h1>{foundNFT.contractName}</h1>
        {showDescription && (
          <p className="project-description">
            {foundNFT.description || "Project description..."}
          </p>
        )}
      </div>
    </div>
  );
}
