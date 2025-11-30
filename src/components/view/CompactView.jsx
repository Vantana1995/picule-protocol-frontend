import "./style/CompactView.css";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../ui/ThemeContent";

export default function CompactView({ projects, onCardClick, status }) {
  const { theme } = useTheme();

  const ProjectItem = ({ project }) => {
    const { target, raised, erc721 } = project;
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

    // ✅ FIXED: Read directly from cache instead of broken useQuery with empty queryFn
    // No more redundant refetchInterval polling - data updates via proper hooks
    const nftMetadata = queryClient.getQueryData(getQueryKey()) || [];
    const allContributions = queryClient.getQueryData(["allContributions"]);

    const foundNFT = nftMetadata?.find(
      (nft) => nft.contractAddress?.toLowerCase() === erc721?.toLowerCase()
    );

    const contractName =
      foundNFT?.contractName || `Project #${project.numOfRequest}`;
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
        key={project.numOfRequest}
        className="compact-item"
        onClick={() => onCardClick(project)}
      >
        <img
          src={projectImageUrl}
          alt={contractName || `Project ${project.numOfRequest}`}
          className="compact-image"
        />
        <div className="compact-info">
          <h4>{contractName || `Project #${project.numOfRequest}`}</h4>
          <span className="status-label ico-stage">ICO STAGE</span>
          <p>
            {raisedMON.toFixed(5)} / {valueMONNumber} MON
          </p>
          <div className="progress-bar-compact">
            <div
              className="progress-compact"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    );

    const renderFailedICO = () => (
      <div
        key={project.numOfRequest}
        className="compact-item failed"
        onClick={() => onCardClick(project)}
      >
        <img
          src={projectImageUrl}
          alt={contractName || `Project ${project.numOfRequest}`}
          className="compact-image"
        />
        <div className="compact-info">
          <h4>{contractName || `Project #${project.numOfRequest}`}</h4>
          <span className="status-label failed">FAILED</span>
          <p>
            {raisedMON.toFixed(4)} / {valueMONNumber.toFixed(4)} MON
          </p>
          <div className="progress-bar-compact failed">
            <div className="progress-failed-compact">FAILED</div>
          </div>
        </div>
      </div>
    );

    const renderFinishedICO = () => (
      <div
        key={project.numOfRequest}
        className="compact-item finished"
        onClick={() => onCardClick(project)}
      >
        <img
          src={projectImageUrl}
          alt={contractName || `Project ${project.numOfRequest}`}
          className="compact-image"
        />
        <div className="compact-info">
          <h4>{contractName || `Project #${project.numOfRequest}`}</h4>
          <span className="status-label pool-created">POOL CREATED</span>
          <p>
            {raisedMON.toFixed(4)} / {valueMONNumber.toFixed(4)} MON
          </p>
          <div className="progress-bar-compact finished">
            {/* Место для импорта другого элемента */}
            <div className="progress-finished-compact-placeholder">
              {/* Здесь будет ваш будущий компонент */}
            </div>
          </div>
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
          return renderActualICO(); // fallback
      }
    };

    return renderByStatus();
  };

  return (
    <div className={`compact-view ${theme}`}>
      <div className="compact-column">
        {projects &&
          projects
            .filter((_, index) => index % 3 === 0)
            .map((project) => (
              <ProjectItem
                key={`col1-${project.numOfRequest}`}
                project={project}
              />
            ))}
      </div>
      <div className="compact-column">
        {projects &&
          projects
            .filter((_, index) => index % 3 === 1)
            .map((project) => (
              <ProjectItem
                key={`col2-${project.numOfRequest}`}
                project={project}
              />
            ))}
      </div>
      <div className="compact-column">
        {projects &&
          projects
            .filter((_, index) => index % 3 === 2)
            .map((project) => (
              <ProjectItem
                key={`col3-${project.numOfRequest}`}
                project={project}
              />
            ))}
      </div>
    </div>
  );
}
