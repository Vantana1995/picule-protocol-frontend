import { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { getContributorValue } from "../../blockchain/ico/fetchICOdata";
import ViewModeSelector from "../../view/ViewModeSelector";
import MediumView from "../../view/MediumView";
import IcoFullData from "../ico/IcoFullData";
import LargeView from "../../view/LargeView";
import CompactView from "../../view/CompactView";
import { useTheme } from "../../ui/ThemeContent.jsx";

const ICO = ({ isExpanded = false }) => {
  const { address } = useAccount();
  const [userContributions, setUserContributions] = useState([]);
  const [viewMode, setViewMode] = useState("medium");
  const [selectedProject, setSelectedProject] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const queryClient = useQueryClient();
  const [, forceUpdate] = useState({});
  const { theme } = useTheme();

  useEffect(() => {
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated") {
        const key = event.query.queryKey[0];
        if (
          [
            "allContributions",
            "completedICOs",
            "activeICOs",
            "failedICOs",
          ].includes(key)
        ) {
          forceUpdate({});
        }
      }
    });
    return unsubscribe;
  }, [queryClient]);

  const contributions = useMemo(
    () => queryClient.getQueryData(["allContributions"]) || [],
    [queryClient, forceUpdate]
  );
  const completedICOs = useMemo(
    () => queryClient.getQueryData(["completedICOs"]) || [],
    [queryClient, forceUpdate]
  );
  const activeICOs = useMemo(
    () => queryClient.getQueryData(["activeICOs"]) || [],
    [queryClient, forceUpdate]
  );
  const failedICOs = useMemo(
    () => queryClient.getQueryData(["failedICOs"]) || [],
    [queryClient, forceUpdate]
  );

  const getProjectImageUrl = (project, status) => {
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
    const foundNFT = nftMetadata?.find(
      (nft) =>
        nft.contractAddress?.toLowerCase() === project.erc721?.toLowerCase()
    );

    return foundNFT?.image || null;
  };

  const renderMiniAvatar = (project, status) => {
    const imageUrl = getProjectImageUrl(project, status);

    if (imageUrl) {
      return (
        <div
          className="mini-avatar"
          style={{
            backgroundImage: `url(${imageUrl})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            flexShrink: 0,
          }}
        />
      );
    }

    return <div className="placeholder-image">{project.name?.[0] || "?"}</div>;
  };
  const renderSummarySection = (projects, status) => {
    if (projects.length === 0) return null;

    return (
      <div className="summary-section">
        <div className="summary-cards">
          {projects.slice(0, 2).map((project, index) => (
            <div key={index} className="mini-card">
              {renderMiniAvatar(project, status)}
              <span>{project.name}</span>
            </div>
          ))}
          {projects.length > 2 && (
            <span className="more-indicator">+{projects.length - 2} more</span>
          )}
        </div>
      </div>
    );
  };

  const categorizeUserContributions = () => {
    const actual = [];
    const finished = [];
    const failed = [];

    userContributions.forEach((contribution) => {
      const { icoId, value } = contribution;

      const activeICO = activeICOs.find(
        (activeIco) => activeIco.numOfRequest === icoId
      );
      if (activeICO) {
        actual.push({ ...activeICO, userContribution: value });
        return;
      }

      const completedICO = completedICOs.find(
        (completedIco) => completedIco.numOfRequest === icoId
      );
      if (completedICO) {
        finished.push({ ...completedICO, userContribution: value });
        return;
      }

      const failedICO = failedICOs.find(
        (failedIco) => failedIco.numOfRequest === icoId
      );
      if (failedICO) {
        failed.push({ ...failedICO, userContribution: value });
      }
    });

    return { actual, finished, failed };
  };

  const handleCardClick = (project) => {
    setSelectedProject(project);
  };

  const handleBackToList = () => {
    setSelectedProject(null);
  };

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    setCurrentIndex(0);
  };

  const nextSlide = () => {
    const { actual, finished, failed } = categorizeUserContributions();
    const allProjects = [...actual, ...finished, ...failed];
    setCurrentIndex((prev) => (prev >= allProjects.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    const { actual, finished, failed } = categorizeUserContributions();
    const allProjects = [...actual, ...finished, ...failed];
    setCurrentIndex((prev) => (prev <= 0 ? allProjects.length - 1 : prev - 1));
  };

  const handleIndicatorClick = (index) => {
    setCurrentIndex(index);
  };
  const renderCompactSections = () => (
    <>
      {actual.length > 0 &&
        renderSection("Active ICOs", CompactView, actual, "actual")}
      {finished.length > 0 &&
        renderSection("Completed ICOs", CompactView, finished, "finished")}
      {failed.length > 0 &&
        renderSection("Failed ICOs", CompactView, failed, "failed")}
    </>
  );

  const renderMediumSections = () => (
    <>
      {actual.length > 0 &&
        renderSection("Active ICOs", MediumView, actual, "actual")}
      {finished.length > 0 &&
        renderSection("Completed ICOs", MediumView, finished, "finished")}
      {failed.length > 0 &&
        renderSection("Failed ICOs", MediumView, failed, "failed")}
    </>
  );

  const renderLargeSections = () => (
    <>
      {actual.length > 0 && renderLargeSection("Active ICOs", actual, "actual")}
      {finished.length > 0 &&
        renderLargeSection("Completed ICOs", finished, "finished")}
      {failed.length > 0 && renderLargeSection("Failed ICOs", failed, "failed")}
    </>
  );

  const renderSection = (title, ViewComponent, projects, status) => (
    <div>
      <h3>{title}</h3>
      <ViewComponent
        projects={projects}
        onCardClick={handleCardClick}
        status={status}
      />
    </div>
  );

  const renderLargeSection = (title, projects, status) => (
    <div>
      <h3>{title}</h3>
      <LargeView
        projects={projects}
        onCardClick={handleCardClick}
        currentIndex={currentIndex}
        onNextSlide={nextSlide}
        onPrevSlide={prevSlide}
        onIndicatorClick={handleIndicatorClick}
        status={status}
      />
    </div>
  );

  useEffect(() => {
    if (!address || !contributions) return;

    const processUserContributions = async () => {
      const userContribs = contributions.data.filter(
        (contrib) =>
          contrib.contributor?.id?.toLowerCase() === address.toLowerCase()
      );

      if (!userContribs.length) {
        setUserContributions([]);
        return;
      }

      const userIcoIds = [
        ...new Set(
          userContribs.map((contrib) => contrib.icoRequest.numOfRequest)
        ),
      ];

      const allICOs = [...completedICOs, ...activeICOs, ...failedICOs];
      const contributionResults = [];

      for (const icoId of userIcoIds) {
        const ico = allICOs.find(
          (ico) => ico.numOfRequest === icoId || ico.id === icoId
        );

        if (ico) {
          try {
            const value = await getContributorValue(icoId, address);
            contributionResults.push({
              icoId,
              value,
              ico: ico,
              status: ico.status,
            });
          } catch (error) {
            console.error(`Error processing ICO ${icoId}:`, error);
          }
        }
      }

      setUserContributions(contributionResults);
    };

    processUserContributions();
  }, [address, contributions, completedICOs, activeICOs, failedICOs]);

  if (!address) {
    return (
      <div className={`ico-container ${theme}`}>
        <p>Please connect your wallet to view your ICO contributions</p>
      </div>
    );
  }

  if (selectedProject) {
    // Get categorized data first
    const { actual, finished, failed } = categorizeUserContributions();

    // Try to determine the actual status based on which array the project came from
    let actualStatus = selectedProject.status || "actual";

    // Check if project exists in different arrays to determine real status
    const isInActive = actual.some(
      (p) => p.numOfRequest === selectedProject.numOfRequest
    );
    const isInFinished = finished.some(
      (p) => p.numOfRequest === selectedProject.numOfRequest
    );
    const isInFailed = failed.some(
      (p) => p.numOfRequest === selectedProject.numOfRequest
    );

    if (isInActive) actualStatus = "actual";
    else if (isInFinished) actualStatus = "finished";
    else if (isInFailed) actualStatus = "failed";

    return (
      <IcoFullData
        project={selectedProject}
        onBack={handleBackToList}
        status={actualStatus}
      />
    );
  }

  const { actual, finished, failed } = categorizeUserContributions();

  if (!isExpanded) {
    return (
      <div className={`ico-summary ${theme}`}>
        {renderSummarySection(actual, "actual")}
        {renderSummarySection(finished, "finished")}
        {renderSummarySection(failed, "failed")}
      </div>
    );
  }

  return (
    <div className={`ico-container ${theme}`}>
      <ViewModeSelector
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
      />

      {viewMode === "compact" && renderCompactSections()}
      {viewMode === "medium" && renderMediumSections()}
      {viewMode === "large" && renderLargeSections()}
    </div>
  );
};

export default ICO;
