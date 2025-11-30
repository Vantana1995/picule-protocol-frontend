import { useState, useMemo } from "react";
import { useTheme } from "../../../ui/ThemeContent.jsx";
import "../style/liquiditySection.css";

const LiquiditySection = ({
  liquidityPositions,
  stakingStats,
  hasLPPositions,
  refreshData,
  loading,
  error,
}) => {
  const [viewMode, setViewMode] = useState("grid");
  const [sortBy, setSortBy] = useState("value");
  const [sortOrder, setSortOrder] = useState("desc");
  const [expandedPositions, setExpandedPositions] = useState(new Set());
  const { theme } = useTheme();

  const sortedPositions = useMemo(() => {
    if (!liquidityPositions || liquidityPositions.length === 0) return [];
    const sorted = [...liquidityPositions].sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case "value":
          comparison = a.currentValueUSD - b.currentValueUSD;
          break;
        case "pnl":
          comparison = a.pnlUSD - b.pnlUSD;
          break;
        case "date":
          comparison = a.createdAt - b.createdAt;
          break;
        default:
          comparison = 0;
      }

      return sortOrder === "desc" ? -comparison : comparison;
    });

    return sorted;
  }, [liquidityPositions, sortBy, sortOrder]);

  const formatCurrency = (amount) => {
    if (amount === 0) return "$0.00";
    if (Math.abs(amount) < 0.01) return amount >= 0 ? "<$0.01" : "-<$0.01";
    return `$${Math.abs(amount).toFixed(2)}`;
  };

  const formatPercentage = (percentage) => {
    if (percentage === 0) return "0.00%";
    if (Math.abs(percentage) < 0.01)
      return percentage >= 0 ? "<0.01%" : "-<0.01%";
    return `${percentage >= 0 ? "+" : ""}${percentage.toFixed(2)}%`;
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  const togglePositionExpanded = (positionId) => {
    const newExpanded = new Set(expandedPositions);
    if (newExpanded.has(positionId)) {
      newExpanded.delete(positionId);
    } else {
      newExpanded.add(positionId);
    }
    setExpandedPositions(newExpanded);
  };

  if (loading) {
    return (
      <div className={`liquidity-section loading ${theme}`}>
        <div className="loading-content">
          <div className="loading-spinner"></div>
          <p>Loading liquidity data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`liquidity-section error ${theme}`}>
        <div className="error-content">
          <p>Error loading liquidity data: {error}</p>
          <button onClick={refreshData} className="retry-button">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!hasLPPositions) {
    return (
      <div className={`liquidity-section empty ${theme}`}>
        <div className="empty-state">
          <div className="empty-icon">💧</div>
          <h3>No Liquidity Positions</h3>
          <p>You don't have any active liquidity positions.</p>
          <p>
            Add liquidity to trading pairs to start earning fees and rewards!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`liquidity-section ${theme}`}>
      {/* Section Header */}
      <div className="section-header">
        <div className="header-info">
          <div className="lp-stats-summary">
            <div className="stat-group">
              <div className="stat-item">
                <span className="stat-value">
                  {stakingStats.totalLPPositions}
                </span>
                <span className="stat-label">Positions</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">
                  {formatCurrency(stakingStats.totalLPValueUSD)}
                </span>
                <span className="stat-label">Total Value</span>
              </div>
              <div className="stat-item">
                <span
                  className={`stat-value ${
                    stakingStats.totalPnLUSD >= 0 ? "positive" : "negative"
                  }`}
                >
                  {stakingStats.totalPnLUSD >= 0 ? "+" : ""}
                  {formatCurrency(stakingStats.totalPnLUSD)}
                </span>
                <span className="stat-label">Total P&L</span>
              </div>
            </div>
          </div>
        </div>

        <div className="header-controls">
          <div className="sort-controls">
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [newSortBy, newSortOrder] = e.target.value.split("-");
                setSortBy(newSortBy);
                setSortOrder(newSortOrder);
              }}
              className="sort-select"
            >
              <option value="value-desc">Value (High to Low)</option>
              <option value="value-asc">Value (Low to High)</option>
              <option value="pnl-desc">P&L (High to Low)</option>
              <option value="pnl-asc">P&L (Low to High)</option>
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
            </select>
          </div>

          <div className="view-controls">
            <button
              className={`view-button ${viewMode === "grid" ? "active" : ""}`}
              onClick={() => setViewMode("grid")}
              title="Grid View"
            >
              ⊞
            </button>
            <button
              className={`view-button ${viewMode === "list" ? "active" : ""}`}
              onClick={() => setViewMode("list")}
              title="List View"
            >
              ☰
            </button>
          </div>
        </div>
      </div>

      {/* LP Overview */}
      <div className="lp-overview">
        <h4>Portfolio Summary</h4>
        <div className="overview-grid">
          <div className="overview-card total-value">
            <div className="card-header">
              <h5>Total Value</h5>
            </div>
            <div className="card-content">
              <span className="amount">
                {formatCurrency(stakingStats.totalLPValueUSD)}
              </span>
            </div>
          </div>

          <div className="overview-card pnl">
            <div className="card-header">
              <h5>Unrealized P&L</h5>
            </div>
            <div className="card-content">
              <span
                className={`amount ${
                  stakingStats.totalPnLUSD >= 0 ? "positive" : "negative"
                }`}
              >
                {stakingStats.totalPnLUSD >= 0 ? "+" : ""}
                {formatCurrency(stakingStats.totalPnLUSD)}
              </span>
              <span
                className={`percentage ${
                  stakingStats.averagePnLPercentage >= 0
                    ? "positive"
                    : "negative"
                }`}
              >
                {formatPercentage(stakingStats.averagePnLPercentage)}
              </span>
            </div>
          </div>

          <div className="overview-card performance">
            <div className="card-header">
              <h5>Performance</h5>
            </div>
            <div className="card-content">
              <div className="performance-stats">
                <div className="performance-item">
                  <span className="label">Profitable:</span>
                  <span className="value">
                    {sortedPositions.filter((pos) => pos.pnlUSD >= 0).length}/
                    {sortedPositions.length}
                  </span>
                </div>
                <div className="performance-item">
                  <span className="label">Best Position:</span>
                  <span className="value positive">
                    {sortedPositions.length > 0
                      ? formatPercentage(
                          Math.max(
                            ...sortedPositions.map((pos) => pos.pnlPercentage)
                          )
                        )
                      : "0%"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LP Positions */}
      <div className="lp-content">
        <div className={`lp-container ${viewMode}`}>
          {sortedPositions.map((position) => {
            const isExpanded = expandedPositions.has(position.id);

            return (
              <div
                key={position.id}
                className={`lp-position-card ${isExpanded ? "expanded" : ""}`}
              >
                <div
                  className="position-header"
                  onClick={() => togglePositionExpanded(position.id)}
                >
                  <div className="token-pair">
                    <div className="token-info">
                      <span className="token-symbols">
                        {position.token0.symbol}/{position.token1.symbol}
                      </span>
                      <span className="pair-address">
                        {position.pairAddress.slice(0, 6)}...
                        {position.pairAddress.slice(-4)}
                      </span>
                    </div>
                  </div>

                  <div className="position-metrics">
                    <div className="metric">
                      <span className="metric-label">Value</span>
                      <span className="metric-value">
                        {formatCurrency(position.currentValueUSD)}
                      </span>
                    </div>
                    <div className="metric">
                      <span className="metric-label">P&L</span>
                      <span
                        className={`metric-value ${
                          position.pnlUSD >= 0 ? "positive" : "negative"
                        }`}
                      >
                        {position.pnlUSD >= 0 ? "+" : ""}
                        {formatCurrency(position.pnlUSD)}
                      </span>
                    </div>
                    <div className="metric">
                      <span className="metric-label">%</span>
                      <span
                        className={`metric-value ${
                          position.pnlPercentage >= 0 ? "positive" : "negative"
                        }`}
                      >
                        {formatPercentage(position.pnlPercentage)}
                      </span>
                    </div>
                  </div>

                  <button className="expand-toggle">
                    {isExpanded ? "−" : "+"}
                  </button>
                </div>

                {isExpanded && (
                  <div className="position-details">
                    <div className="details-grid">
                      <div className="detail-section">
                        <h6>Position Info</h6>
                        <div className="detail-items">
                          <div className="detail-item">
                            <span className="label">Pool Share:</span>
                            <span className="value">
                              {position.poolShare.toFixed(4)}%
                            </span>
                          </div>
                          <div className="detail-item">
                            <span className="label">LP Tokens:</span>
                            <span className="value">
                              {position.liquidityTokenBalance.toFixed(6)}
                            </span>
                          </div>
                          <div className="detail-item">
                            <span className="label">Created:</span>
                            <span className="value">
                              {formatDate(position.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="detail-section">
                        <h6>Performance</h6>
                        <div className="detail-items">
                          <div className="detail-item">
                            <span className="label">Initial Value:</span>
                            <span className="value">
                              {formatCurrency(position.initialValueUSD)}
                            </span>
                          </div>
                          <div className="detail-item">
                            <span className="label">Current Value:</span>
                            <span className="value">
                              {formatCurrency(position.currentValueUSD)}
                            </span>
                          </div>
                          <div className="detail-item">
                            <span className="label">Impermanent Loss:</span>
                            <span
                              className={`value ${
                                position.impermanentLoss >= 0
                                  ? "positive"
                                  : "negative"
                              }`}
                            >
                              {formatPercentage(position.impermanentLoss)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="detail-section">
                        <h6>Token Details</h6>
                        <div className="detail-items">
                          <div className="detail-item">
                            <span className="label">
                              {position.token0.symbol}:
                            </span>
                            <span className="value">
                              {position.token0.address.slice(0, 6)}...
                              {position.token0.address.slice(-4)}
                            </span>
                          </div>
                          <div className="detail-item">
                            <span className="label">
                              {position.token1.symbol}:
                            </span>
                            <span className="value">
                              {position.token1.address.slice(0, 6)}...
                              {position.token1.address.slice(-4)}
                            </span>
                          </div>
                          <div className="detail-item">
                            <span className="label">Last Updated:</span>
                            <span className="value">
                              {formatDate(position.lastUpdated)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LiquiditySection;
