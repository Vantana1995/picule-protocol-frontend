import "./style/IcoTimeline.css";
import { useTheme } from "../ui/ThemeContent";

export default function IcoTimeline({ project }) {
  const { theme } = useTheme();
  const formatDate = (timestamp) => {
    // Check for uint256.max (no deadline)
    if (timestamp > 1e75) return "No limit";

    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const getStartDate = (deadline) => {
    // Check for uint256.max (no deadline)
    if (deadline > 1e75) return "No limit";

    const endDate = new Date(deadline * 1000);
    const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    return startDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  return (
    <div className={`ico-timeline-section ${theme}`}>
      <h3>ICO Details</h3>
      <div className="ico-timeline-grid">
        <div className="timeline-item">
          <span className="timeline-label">ICO start:</span>
          <span className="timeline-value">
            {getStartDate(project.deadline)}
          </span>
        </div>
        <div className="timeline-item">
          <span className="timeline-label">ICO end:</span>
          <span className="timeline-value">{formatDate(project.deadline)}</span>
        </div>
      </div>
    </div>
  );
}
