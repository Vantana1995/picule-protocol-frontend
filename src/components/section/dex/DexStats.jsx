import "./style/dexStats.css";

const DexStats = ({ tokensData, formatVolume, theme }) => {
  return (
    <div className={`dex-stats ${theme}`}>
      <div className="stat-card">
        <span className="stat-label">Total Pairs</span>
        <span className="stat-value">{tokensData.length}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Total Volume (24h)</span>
        <span className="stat-value">
          {formatVolume(
            tokensData.reduce((sum, token) => sum + token.volume24h, 0)
          )}
        </span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Total Liquidity</span>
        <span className="stat-value">
          {formatVolume(
            tokensData.reduce((sum, token) => sum + token.reserveUSD, 0)
          )}
        </span>
      </div>
    </div>
  );
};

export default DexStats;
