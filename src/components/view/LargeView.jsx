import "./style/LargeView.css";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../ui/ThemeContent";

function LargeSlide({ project, onCardClick, status }) {
  const { target, raised, erc721, numOfRequest } = project;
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

  // ✅ FIXED: Read directly from cache instead of broken useQuery
  // No more wasteful refetchInterval polling - data updates via proper hooks
  const nftMetadata = queryClient.getQueryData(getQueryKey()) || [];
  const allContributions = queryClient.getQueryData(["allContributions"]);
  const foundNFT = nftMetadata?.find(
    (nft) => nft.contractAddress?.toLowerCase() === erc721?.toLowerCase()
  );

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
    <div className="large-slide" onClick={() => onCardClick(project)}>
      <div className="large-image-container">
        <div className="image-progress-bg" style={{ width: `${progress}%` }} />
        <img
          src={projectImageUrl}
          alt={contractName || `Project ${numOfRequest}`}
          className="large-image"
        />
      </div>
      <div className="large-info" style={{ "--progress": `${progress}%` }}>
        <h2>{contractName || `Project #${numOfRequest}`}</h2>
        <p className="large-funding">
          {raisedMON.toFixed(5)} / {valueMONNumber} MON ({progress.toFixed(2)}%
          funded)
        </p>
      </div>
    </div>
  );

  const renderFailedICO = () => (
    <div className="large-slide failed" onClick={() => onCardClick(project)}>
      <div className="large-image-container">
        <img
          src={projectImageUrl}
          alt={contractName || `Project ${numOfRequest}`}
          className="large-image"
        />
        <div className="large-failed-overlay">ICO FAILED</div>
      </div>
      <div className="large-info" style={{ "--progress": `${progress}%` }}>
        <h2>{contractName || `Project #${numOfRequest}`}</h2>
        <p className="large-funding">
          {raisedMON.toFixed(5)} / {valueMONNumber} MON
        </p>
        <div className="progress-bar-large failed">
          <div className="progress-failed">FAILED</div>
        </div>
        <p className="progress-text">Project failed</p>
      </div>
    </div>
  );

  const renderFinishedICO = () => (
    <div className="large-slide finished" onClick={() => onCardClick(project)}>
      <div className="large-image-container">
        <img
          src={projectImageUrl}
          alt={contractName || `Project ${numOfRequest}`}
          className="large-image"
        />
        <div className="large-finished-overlay">POOL CREATED</div>
      </div>
      <div className="large-info">
        <h2>{contractName || `Project #${numOfRequest}`}</h2>
        <p className="large-funding">
          {raisedMON.toFixed(5)} / {valueMONNumber} MON
        </p>
        <div className="progress-bar-large finished">
          {/* Место для импорта другого элемента */}
          <div className="progress-finished-placeholder">
            {/* Здесь будет ваш будущий компонент */}
          </div>
        </div>
        <p className="progress-text">Pool successfully created</p>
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
}

export default function LargeView({
  projects,
  onCardClick,
  currentIndex,
  onNextSlide,
  onPrevSlide,
  onIndicatorClick,
  status,
}) {
  const { theme } = useTheme();
  if (!projects || projects.length === 0) {
    return (
      <div className="large-view">
        <div>No projects available</div>
      </div>
    );
  }

  return (
    <div className={`large-view ${theme}`}>
      <button className="carousel-btn prev" onClick={onPrevSlide}></button>
      <button className="carousel-btn next" onClick={onNextSlide}></button>
      <div className="carousel-container">
        <div
          className="carousel-track"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {projects.map((project) => {
            return (
              <LargeSlide
                key={project.numOfRequest}
                project={project}
                onCardClick={onCardClick}
                status={status}
              />
            );
          })}
        </div>
      </div>

      <div className="carousel-indicators">
        {projects.map((_, index) => (
          <button
            key={index}
            className={`indicator ${index === currentIndex ? "active" : ""}`}
            onClick={() => onIndicatorClick(index)}
          />
        ))}
      </div>
    </div>
  );
}
