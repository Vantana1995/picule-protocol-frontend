import "./style/MediumView.css";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../ui/ThemeContent.jsx";

export default function MediumView({ projects, onCardClick, status }) {
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const ProjectItem = ({ project }) => {
    const { target, raised, erc721, numOfRequest } = project;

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

    // ✅ FIXED: Read directly from cache instead of redundant useQuery
    // No more pointless refetchInterval polling - data updates via proper hooks
    const nftMetadata = queryClient.getQueryData(getQueryKey()) || [];
    const allContributions = queryClient.getQueryData(["allContributions"]);

    const foundNFT = nftMetadata?.find(
      (nft) => nft.contractAddress?.toLowerCase() === erc721?.toLowerCase()
    );

    console.log("- foundNFT:", foundNFT);

    const contractName = foundNFT?.contractName || `Project #${numOfRequest}`;
    const projectImageUrl = foundNFT?.image || "/path/to/default-image.png";

    let raisedMON = raised ? Number(raised) / 1e18 : 0;
    const valueMONNumber = target ? Number(target) / 1e18 : 0;
    let progress = valueMONNumber > 0 ? (raisedMON / valueMONNumber) * 100 : 0;

    if (allContributions?.data) {
      const projectContributions = allContributions.data.filter(
        (contrib) => contrib.icoRequest.numOfRequest === project.numOfRequest
      );
      raisedMON = projectContributions.reduce((sum, contrib) => {
        return sum + Number(contrib.amount) / 1e18;
      }, 0);
      progress = valueMONNumber > 0 ? (raisedMON / valueMONNumber) * 100 : 0;
    }

    const renderActualICO = () => (
      <div
        className="ico-card"
        onClick={() => onCardClick(project)}
        style={{ cursor: "pointer" }}
      >
        <div className="frame-wrapper">
          <img src="/images/frame.png" alt="frame" className="frame" />
          <img
            src={projectImageUrl}
            alt={contractName || `Project ${numOfRequest}`}
            className="project-image"
          />
          <div className="ico-stage-badge">ICO STAGE</div>
          <div className="info-overlay">
            <h3>{contractName || `Project #${numOfRequest}`}</h3>
            <p>
              {raisedMON.toFixed(5)} / {valueMONNumber} MON
            </p>
            <div className="progress-bar-overlay">
              <div
                className="progress-overlay"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );

    const renderFailedICO = () => (
      <div
        className="ico-card failed"
        onClick={() => onCardClick(project)}
        style={{ cursor: "pointer" }}
      >
        <div className="frame-wrapper">
          <img src="/images/frame.png" alt="frame" className="frame" />
          <img
            src={projectImageUrl}
            alt={contractName || `Project ${numOfRequest}`}
            className="project-image"
          />
          <div className="ico-failed-badge">FAILED</div>
          <div className="info-overlay">
            <h3>{contractName || `Project #${numOfRequest}`}</h3>
            <p>
              {raisedMON.toFixed(4)} / {valueMONNumber.toFixed(4)} MON
            </p>
            <div className="progress-bar-overlay">
              <div
                className="progress-overlay"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <p className="failed-text">ICO Failed</p>
        </div>
      </div>
    );

    const renderFinishedICO = () => (
      <div
        className="ico-card finished"
        onClick={() => onCardClick(project)}
        style={{ cursor: "pointer" }}
      >
        <div className="frame-wrapper">
          <img src="/images/frame.png" alt="frame" className="frame" />
          <img
            src={projectImageUrl}
            alt={contractName || `Project ${numOfRequest}`}
            className="project-image"
          />
          <div className="ico-finished-badge">POOL CREATED</div>
          <div className="info-overlay">
            <h3>{contractName || `Project #${numOfRequest}`}</h3>
            <p>
              {raisedMON.toFixed(4)} / {valueMONNumber.toFixed(4)} MON
            </p>
            <div className="progress-bar finished">
              <div className="progress-finished-placeholder">
                {/* Здесь будет ваш будущий компонент */}
              </div>
            </div>
          </div>
          <p className="finished-text">Pool Created</p>
        </div>
      </div>
    );

    const renderByStatus = () => {
      switch (status) {
        case "actual":
          return renderActualICO();
        case "failed":
          return renderFailedICO();
        case "finished":
          return renderFinishedICO();
        default:
          return renderActualICO();
      }
    };

    return renderByStatus();
  };

  if (!projects || projects.length === 0) {
    return (
      <div className={`medium-view ${theme}`}>
        <div>No projects available</div>
      </div>
    );
  }

  return (
    <div className={`medium-view ${theme}`}>
      {projects.map((project) => (
        <ProjectItem key={project.numOfRequest} project={project} />
      ))}
    </div>
  );
}
