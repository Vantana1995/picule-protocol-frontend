import TokenChart from "./tokenChart.jsx";
import {
  getTokenDetails,
  getMiniChartData,
} from "../../../utils/portfolioUtils.js";

const TokenCard = ({ token, currency, onClick }) => {
  const {
    symbol,
    name,
    formattedBalance,
    currentPrice,
    priceChange,
    portfolioValue,
    tokenData,
  } = token;

  const tokenDetails = getTokenDetails(tokenData, currency);
  const chartData = getMiniChartData(tokenData);

  const handleClick = () => {
    if (onClick) {
      onClick(token);
    }
  };

  return (
    <div className="token-card" onClick={handleClick}>
      {/* Card header */}
      <div className="token-card-header">
        <div className="token-main-info">
          <h3 className="token-symbol">{symbol}</h3>
          <span className="token-name">({name})</span>
        </div>

        <div className="token-price-info">
          <div className="current-price">
            {currency === "USD" ? "$" : ""}
            {currentPrice.toFixed(6)}
            {currency === "MON" ? " MON" : ""}
          </div>
          <div
            className={`price-change ${
              priceChange.isPositive ? "positive" : "negative"
            }`}
          >
            <span className="change-icon">
              {priceChange.isPositive ? "↗" : "↘"}
            </span>
            <span className="change-percent">
              {priceChange.isPositive ? "+" : ""}
              {priceChange.percentChange.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      {/* mini graph */}
      <div className="token-chart-container">
        <TokenChart
          data={chartData}
          isPositive={priceChange.isPositive}
          height={60}
        />
      </div>

      {/* Token balance info */}
      <div className="token-balance-info">
        <div className="balance-row">
          <span className="label">Your Balance:</span>
          <span className="value">
            {formattedBalance.toFixed(4)} {symbol}
          </span>
        </div>
        <div className="balance-row">
          <span className="label">Portfolio Value:</span>
          <span className="value portfolio-value">
            {currency === "USD" ? "$" : ""}
            {portfolioValue.toFixed(2)}
            {currency === "MON" ? " MON" : ""}
          </span>
        </div>
      </div>

      {/* Detailed info */}
      <div className="token-details">
        <div className="details-grid">
          <div className="detail-item">
            <span className="detail-label">Total Liquidity</span>
            <span className="detail-value">
              {currency === "USD" ? "$" : ""}
              {tokenDetails.totalLiquidity.toLocaleString()}
              {currency === "MON" ? " MON" : ""}
            </span>
          </div>

          <div className="detail-item">
            <span className="detail-label">24h Volume</span>
            <span className="detail-value">
              {currency === "USD" ? "$" : ""}
              {tokenDetails.dailyVolume.toLocaleString()}
              {currency === "MON" ? " MON" : ""}
            </span>
          </div>

          {currency === "USD" && tokenDetails.totalLiquidityToken && (
            <div className="detail-item">
              <span className="detail-label">Liquidity ({symbol})</span>
              <span className="detail-value">
                {tokenDetails.totalLiquidityToken.toLocaleString()} {symbol}
              </span>
            </div>
          )}

          {currency === "USD" && tokenDetails.dailyVolumeToken && (
            <div className="detail-item">
              <span className="detail-label">Volume ({symbol})</span>
              <span className="detail-value">
                {tokenDetails.dailyVolumeToken.toLocaleString()} {symbol}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Click indicator */}
      <div className="click-indicator">
        <span>Click for detailed chart</span>
        <span className="arrow">→</span>
      </div>
    </div>
  );
};

export default TokenCard;
