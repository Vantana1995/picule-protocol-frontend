import { useState, useEffect, useMemo } from "react";
import IcoFullData from "./IcoFullData";
import ViewModeSelector from "../../view/ViewModeSelector";
import CompactView from "../../view/CompactView";
import MediumView from "../../view/MediumView";
import LargeView from "../../view/LargeView";
import { useTheme } from "../../ui/ThemeContent";
import "./style/IcoPanel.css";
import { useQueryClient } from "@tanstack/react-query";

export default function IcoPanel() {
  const [selectedProject, setSelectedProject] = useState(null);
  const [viewMode, setViewMode] = useState("medium");
  const [currentIndex, setCurrentIndex] = useState(0);
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [, forceUpdate] = useState({});
  const status = "actual";

  const forceRerender = () => forceUpdate({});

  useEffect(() => {
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        JSON.stringify(event.query.queryKey) === JSON.stringify(["activeICOs"])
      ) {
        console.log("Active ICOs updated, forcing rerender");
        forceRerender();
      }
    });

    return unsubscribe;
  }, [queryClient]);
  const notFinishedICOs = useMemo(() => {
    return queryClient.getQueryData(["activeICOs"]) || [];
  }, [queryClient, forceUpdate]);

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
    setCurrentIndex((prev) =>
      prev >= notFinishedICOs.length - 1 ? 0 : prev + 1
    );
  };

  const prevSlide = () => {
    setCurrentIndex((prev) =>
      prev <= 0 ? notFinishedICOs.length - 1 : prev - 1
    );
  };

  const handleIndicatorClick = (index) => {
    setCurrentIndex(index);
  };

  if (selectedProject) {
    return (
      <IcoFullData
        project={selectedProject}
        onBack={handleBackToList}
        status={status}
      />
    );
  }

  return (
    <div className={`ico-panel ${theme}`}>
      <ViewModeSelector
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
      />

      {viewMode === "compact" && (
        <CompactView
          projects={notFinishedICOs}
          onCardClick={handleCardClick}
          status={status}
        />
      )}

      {viewMode === "medium" && (
        <MediumView
          projects={notFinishedICOs}
          onCardClick={handleCardClick}
          status={status}
        />
      )}

      {viewMode === "large" && (
        <LargeView
          projects={notFinishedICOs}
          onCardClick={handleCardClick}
          currentIndex={currentIndex}
          onNextSlide={nextSlide}
          onPrevSlide={prevSlide}
          onIndicatorClick={handleIndicatorClick}
          status={status}
        />
      )}
    </div>
  );
}
