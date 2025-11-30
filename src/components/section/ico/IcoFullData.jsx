import { useState } from "react";
import TokenPurchasePanel from "../../ux/TokenPurchasePanel";
import ProjectFundingInfo from "../../projectDetail/ProjectFundingInfo";
import ProjectAbout from "../../projectDetail/ProjectAbout";
import IcoTimeline from "../../projectDetail/IcoTimeline";
import ClickableImage from "../../ux/ClickableImage";
import InvestButton from "../../ux/InvestButton";
import BackButton from "../../ux/BackButton";
import ProjectImage from "../../projectDetail/ProjectImage";
import { useConfig } from "wagmi";
import { refund, requestYourToken } from "../../purchase/tokenService";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../../ui/ThemeContent";
import "./style/IcoFullData.css";

export default function IcoFullData({ project, onBack, status }) {
  const [showPurchasePanel, setShowPurchasePanel] = useState(false);
  const { theme } = useTheme();

  let projectImageUrl = null;

  projectImageUrl = ProjectImage({ project, status });

  const wagmiConfig = useConfig();
  const ICO_CONTRACT_ADDRESS = "0x442684ab0402b272916d9600ca3f354f6d58b0e7";
  const erc20Address = project?.ercToken;
  const queryClient = useQueryClient();

  let ercMetadata = null;

  if (status == "actual") {
    try {
      ercMetadata = queryClient.getQueryData(["activeICOsERCMetadata"]);
    } catch (error) {
      console.error("  ❌ Error getting active ERC metadata:", error);
    }
  }

  if (status == "finished") {
    try {
      ercMetadata = queryClient.getQueryData(["finishedICOsERCMetadata"]);
    } catch (error) {
      console.error("  ❌ Error getting finished ERC metadata:", error);
    }
  }

  let ercData = null;
  if (ercMetadata && Array.isArray(ercMetadata) && erc20Address) {
    ercData = ercMetadata.find(
      (erc) =>
        erc?.contractAddress?.toLowerCase() === erc20Address?.toLowerCase()
    );
  }

  const handleBackFromPurchase = () => {
    setShowPurchasePanel(false);
  };

  if (showPurchasePanel) {
    return (
      <TokenPurchasePanel
        project={project}
        onBack={handleBackFromPurchase}
        status={status}
      />
    );
  }

  try {
    return (
      <div className={`ico-full-data ${theme}`}>
        <BackButton
          onClick={() => {
            onBack();
          }}
          text="← Back to list"
          variant="filled"
          size="compact"
        />
        <div className="full-data-content">
          <div className="project-head">
            <h1>Project #{Number(project?.numOfRequest || 0) + 1} ICO info</h1>
          </div>
          <div className="project-header">
            <div className="project-image-large">
              <ClickableImage
                src={projectImageUrl || "/path/to/default-image.png"}
                alt={`Project ${project?.numOfRequest || "Unknown"}`}
              />
            </div>
            <ProjectFundingInfo project={project} />
          </div>
          <div className="project-details">
            <div className="details-section">
              <ProjectAbout project={project} status={status} />
            </div>
            <div className="details-section">
              <IcoTimeline project={project} status={status} />
            </div>
          </div>
          <div className="action-section">
            <InvestButton
              onClick={() => {
                if (status === "actual") {
                  setShowPurchasePanel(true);
                } else if (status === "failed") {
                  refund(
                    wagmiConfig,
                    ICO_CONTRACT_ADDRESS,
                    project?.numOfRequest,
                    ercData?.chainId
                  );
                } else if (status === "finished") {
                  requestYourToken(
                    wagmiConfig,
                    ICO_CONTRACT_ADDRESS,
                    project?.numOfRequest,
                    ercData?.chainId
                  );
                }
              }}
              text={
                status === "actual"
                  ? "Buy Tokens"
                  : status === "failed"
                  ? "Refund your MON"
                  : status === "finished"
                  ? "Request your tokens"
                  : "Buy Tokens"
              }
            />
          </div>
        </div>
      </div>
    );
  } catch (renderError) {
    console.error("❌ Error during render:", renderError);
    return <div>Error rendering IcoFullData component</div>;
  }
}
