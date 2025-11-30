import "./style/ProjectAbout.css";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../ui/ThemeContent";

export default function ProjectAbout({ project, status }) {
  const { theme } = useTheme();
  const projectInfo = project;
  const erc721 = project?.erc721; // Add safety check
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

  // Check if nftMetadata exists and is an array
  if (!nftMetadata || !Array.isArray(nftMetadata)) {
    return (
      <div className={`project-about ${theme}`}>
        <h3>About project</h3>
        <div className="about-content">
          <p>Loading project metadata...</p>
        </div>
      </div>
    );
  }

  // Check if erc721 address exists
  if (!erc721) {
    return (
      <div className={`project-about ${theme}`}>
        <h3>About project</h3>
        <div className="about-content">
          <p>No contract address available</p>
        </div>
      </div>
    );
  }

  const foundNFT = nftMetadata.find(
    (nft) => nft?.contractAddress?.toLowerCase() === erc721.toLowerCase()
  );

  // If NFT not found in metadata
  if (!foundNFT) {
    return (
      <div className={`project-about ${theme}`}>
        <h3>About project</h3>
        <div className="about-content">
          <p>Project metadata not found</p>
        </div>
      </div>
    );
  }

  const description = foundNFT.description || "No description available";

  // Check for loading states
  if (projectInfo?.isLoading || foundNFT?.isLoading) {
    return (
      <div className={`project-about ${theme}`}>
        <h3>About project</h3>
        <div className="about-content">
          <p>Loading project information...</p>
        </div>
      </div>
    );
  }

  // Check for errors
  if (projectInfo?.error) {
    return (
      <div className={`project-about ${theme}`}>
        <h3>About project</h3>
        <div className="about-content">
          <p>Error loading project: {projectInfo.error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`project-about ${theme}`}>
      <h3>About project</h3>
      <div className="about-content">
        <p>{description}</p>
      </div>
    </div>
  );
}
