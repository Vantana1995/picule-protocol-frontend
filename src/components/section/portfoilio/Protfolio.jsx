import Card from "./Card";
import ICO from "./ICO";
import { useState } from "react";
import "./style/portfolio.css";
import TradingHistory from "./TradingHistory";
import PortfolioAnalytics from "./Analytics";
import StakingRewards from "./StakingRewards";
import { useTheme } from "../../ui/ThemeContent";

export default function Portfolio() {
  const [fullscreenCard, setFullscreenCard] = useState(null);
  const { theme } = useTheme();

  const handleCardClick = (cardId) => {
    if (fullscreenCard === cardId) {
      setFullscreenCard(null);
    } else {
      setFullscreenCard(cardId);
    }
  };

  if (fullscreenCard) {
    return (
      <div className={`portfolio-fullscreen ${theme}`}>
        <button className="back-button" onClick={() => setFullscreenCard(null)}>
          ← Back to Portfolio
        </button>

        {fullscreenCard === "ico" && (
          <div className="fullscreen-content">
            <h1>Your ICO Contributions</h1>
            <ICO isExpanded={true} />
          </div>
        )}
        {fullscreenCard === "trading" && (
          <div className="fullscreen-content">
            <h1>Your Trading History</h1>
            <TradingHistory isExpanded={true} />
          </div>
        )}
        {fullscreenCard === "analytics" && (
          <div className="fullscreen-content">
            <h1>Portfolio Analytics</h1>
            <PortfolioAnalytics isExpanded={true} />
          </div>
        )}
        {fullscreenCard === "staking" && (
          <div className="fullscreen-content">
            <h1>Staking Rewards</h1>
            <StakingRewards isExpanded={true} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`portfolio-container ${theme}`}>
      <Card
        title="Your ICO Contributions"
        onClick={() => handleCardClick("ico")}
        isClickable={true}
      >
        <ICO isExpanded={false} />
      </Card>

      <Card
        title="Your Trading History"
        onClick={() => handleCardClick("trading")}
        isClickable={true}
        variant="highlight"
      >
        <TradingHistory isExpanded={false} />
      </Card>

      <Card
        title="Portfolio Analytics"
        onClick={() => handleCardClick("analytics")}
        isClickable={true}
      >
        <PortfolioAnalytics isExpanded={false} />
      </Card>

      <Card
        title="Staking Rewards"
        onClick={() => handleCardClick("staking")}
        isClickable={true}
        variant="compact"
      >
        <StakingRewards isExpanded={false} />
      </Card>
    </div>
  );
}
