import "./style/InvestmentSummary.css";
import { useTheme } from "../ui/ThemeContent";

export default function InvestmentSummary({
  amount,
  project,
  tokensToReceive,
}) {
  const { theme } = useTheme();
  if (!amount || tokensToReceive <= 0) {
    return null;
  }

  const tokenPrice = parseFloat(
    Number(project.valueWETH) / Number(project.amountERC)
  );
  return (
    <div className={`investment-summary-card ${theme}`}>
      <h4>Investment Summary</h4>
      <div className="summary-items">
        <div className="summary-item">
          <span className="summary-label">Investment Amount:</span>
          <span className="summary-value">{amount} MON</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Token Price:</span>
          <span className="summary-value">{tokenPrice} MON</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Tokens to Receive:</span>
          <span className="summary-value">{tokensToReceive.toFixed(2)}</span>
        </div>
        <div className="summary-item total">
          <span className="summary-label">Total Cost:</span>
          <span className="summary-value">{amount} MON</span>
        </div>
      </div>
    </div>
  );
}
