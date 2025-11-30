import "./style/ViewModeSelector.css";
import { useTheme } from "../ui/ThemeContent.jsx";

export default function ViewModeSelector({ viewMode, onViewModeChange }) {
  const { theme } = useTheme();
  const handleViewModeChange = (mode) => {
    onViewModeChange(mode);
  };

  return (
    <div className={`view-mode-selector ${theme}`}>
      <button
        className={`view-btn ${viewMode === "compact" ? "active" : ""}`}
        onClick={() => handleViewModeChange("compact")}
        title="List View"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <rect x="0" y="2" width="16" height="2" rx="1" />
          <rect x="0" y="7" width="16" height="2" rx="1" />
          <rect x="0" y="12" width="16" height="2" rx="1" />
        </svg>
      </button>
      <button
        className={`view-btn ${viewMode === "medium" ? "active" : ""}`}
        onClick={() => handleViewModeChange("medium")}
        title="Grid View"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <rect x="1" y="1" width="6" height="6" rx="1" />
          <rect x="9" y="1" width="6" height="6" rx="1" />
          <rect x="1" y="9" width="6" height="6" rx="1" />
          <rect x="9" y="9" width="6" height="6" rx="1" />
        </svg>
      </button>
      <button
        className={`view-btn ${viewMode === "large" ? "active" : ""}`}
        onClick={() => handleViewModeChange("large")}
        title="Large View"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <rect
            x="1"
            y="3"
            width="14"
            height="10"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
          />
          <rect x="3" y="5" width="10" height="6" rx="1" />
        </svg>
      </button>
    </div>
  );
}
