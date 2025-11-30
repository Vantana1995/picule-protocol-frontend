import "./style/TokenPurchasePanel.css";
import TokenDetails from "../projectDetail/TokenDetails";
import InvestmentSummary from "../projectDetail/InvestmentSummary";
import BackButton from "./BackButton";
import PurchaseFormCard from "../purchase/PurchaseFormCard";
import ClickableImage from "./ClickableImage";
import ProjectImage from "../projectDetail/ProjectImage";

export default function TokenPurchasePanel({ project, onBack, status }) {
  const imageURL = ProjectImage({ project, status });

  const handlePurchaseSuccess = () => {
    onBack();
  };

  return (
    <div className="token-purchase-view">
      <BackButton
        onClick={onBack}
        text="← Back to project"
        variant="filled"
        size="compact"
      />

      <div className="purchase-content">
        <div className="purchase-grid">
          <div className="purchase-form-section">
            <PurchaseFormCard
              project={project}
              status={status}
              onSuccess={handlePurchaseSuccess}
            />

            <TokenDetails project={project} status={status} />

            <InvestmentSummary
              amount=""
              project={project}
              tokensToReceive={0}
            />
          </div>

          <div className="purchase-info-section">
            {
              <div className="project-image-section">
                <div className="project-image-large">
                  <ClickableImage src={imageURL} alt={project.name} />
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
