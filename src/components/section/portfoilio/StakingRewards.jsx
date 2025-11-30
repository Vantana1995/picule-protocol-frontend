import { useStakingRewards } from "../../hooks/useStakingRewards.js";
import { useNFTStaking } from "../../hooks/useNFTStaking.js";
import NFTSection from "./staking/NFTSection";
import LiquiditySection from "./staking/LiquiditySection";
import { useTheme } from "../../ui/ThemeContent.jsx";
import "./style/stakingRewards.css";

const StakingRewards = ({ isExpanded = false }) => {
  const { theme } = useTheme();
  const {
    userAddress,
    liquidityPositions,
    stakingStats: lpStats,
    loading: lpLoading,
    error: lpError,
    refreshData: refreshLPData,
    hasLPPositions,
  } = useStakingRewards();

  const {
    nftData,
    nftStakingStats,
    loading: nftLoading,
    error: nftError,
    refreshData: refreshNFTData,
    hasStakingNFTs,
    hasNFTs,
  } = useNFTStaking();

  const loading = lpLoading || nftLoading;
  const error = lpError || nftError;

  const refreshData = async () => {
    await Promise.all([refreshLPData(), refreshNFTData()]);
  };

  if (!userAddress) {
    return (
      <div className={`staking-rewards ${theme}`}>
        <div className="no-wallet">
          <p>Please connect your wallet to view staking rewards</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`staking-rewards ${theme}`}>
        <div className="loading">
          <p>Loading staking data...</p>
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`staking-rewards ${theme}`}>
        <div className="error">
          <p>Error loading staking data: {error}</p>
          <button onClick={refreshData} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!isExpanded) {
    return (
      <div className={`staking-rewards compact ${theme}`}>
        <div className="staking-header">
          <div className="staking-summary">
            <div className="summary-stats">
              <div className="stat-item">
                <span className="stat-value">{nftStakingStats.totalNFTs}</span>
                <span className="stat-label">NFTs</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">
                  {nftStakingStats.stakingNFTs}
                </span>
                <span className="stat-label">Staking</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">{lpStats.totalLPPositions}</span>
                <span className="stat-label">LP Positions</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">
                  ${lpStats.totalLPValueUSD.toFixed(2)}
                </span>
                <span className="stat-label">LP Value</span>
              </div>
            </div>
          </div>
        </div>

        <div className="compact-sections">
          {/* NFT Preview */}
          <div className="compact-section nft-preview">
            <h4>NFT Collection</h4>
            {hasNFTs ? (
              <div className="nft-grid-compact">
                {nftData.slice(0, 4).map((nft) => (
                  <div key={nft.id} className="nft-item-compact">
                    <div
                      className={`nft-placeholder ${
                        nft.hasStaking ? "staking" : ""
                      }`}
                    >
                      <span>#{nft.tokenId}</span>
                      {nft.hasStaking && (
                        <div className="staking-indicator">💰</div>
                      )}
                    </div>
                  </div>
                ))}
                {nftData.length > 4 && (
                  <div className="nft-more">+{nftData.length - 4} more</div>
                )}
              </div>
            ) : (
              <div className="no-data-compact">
                <p>No NFTs found</p>
              </div>
            )}
          </div>

          {/* LP Positions Preview */}
          <div className="compact-section lp-preview">
            <h4>Liquidity Positions</h4>
            {hasLPPositions ? (
              <div className="lp-stats-compact">
                <div className="lp-stat">
                  <span className="value">{lpStats.totalLPPositions}</span>
                  <span className="label">Active Positions</span>
                </div>
                <div className="lp-stat">
                  <span
                    className={`value ${
                      lpStats.totalPnLUSD >= 0 ? "positive" : "negative"
                    }`}
                  >
                    {lpStats.totalPnLUSD >= 0 ? "+" : ""}$
                    {lpStats.totalPnLUSD.toFixed(2)}
                  </span>
                  <span className="label">Total P&L</span>
                </div>
              </div>
            ) : (
              <div className="no-data-compact">
                <p>No LP positions found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`staking-rewards expanded ${theme}`}>
      <div className="staking-header">
        <div className="header-top">
          <h2>Staking & NFT Rewards</h2>
          <div className="header-controls">
            <button
              className="refresh-button"
              onClick={refreshData}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
        <div className="staking-summary-expanded">
          <div className="summary-grid">
            {/* NFT Stats */}
            <div className="summary-card nft-stats">
              <span className="summary-label">Total NFTs</span>
              <span className="summary-value">{nftStakingStats.totalNFTs}</span>
            </div>
            <div className="summary-card nft-stats">
              <span className="summary-label">Staking NFTs</span>
              <span className="summary-value">
                {nftStakingStats.stakingNFTs}
              </span>
            </div>
            <div className="summary-card nft-stats">
              <span className="summary-label">Pending Checkpoints</span>
              <span className="summary-value">
                {nftStakingStats.totalPendingCheckpoints}
              </span>
            </div>

            {/* LP Stats */}
            <div className="summary-card lp-stats">
              <span className="summary-label">LP Positions</span>
              <span className="summary-value">{lpStats.totalLPPositions}</span>
            </div>
            <div className="summary-card lp-stats">
              <span className="summary-label">LP Value</span>
              <span className="summary-value">
                ${lpStats.totalLPValueUSD.toFixed(2)}
              </span>
            </div>
            <div className="summary-card lp-stats">
              <span className="summary-label">LP P&L</span>
              <span
                className={`summary-value ${
                  lpStats.totalPnLUSD >= 0 ? "positive" : "negative"
                }`}
              >
                {lpStats.totalPnLUSD >= 0 ? "+" : ""}$
                {lpStats.totalPnLUSD.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="staking-content-simple">
        {/* NFT Section */}
        <div className="section-simple">
          <div className="section-title">
            <h3>NFT Collection & Staking</h3>
          </div>
          <NFTSection
            nftData={nftData}
            nftStakingStats={nftStakingStats}
            hasNFTs={hasNFTs}
            hasStakingNFTs={hasStakingNFTs}
            refreshData={refreshNFTData}
            loading={nftLoading}
            error={nftError}
          />
        </div>

        {/* Liquidity Positions Section */}
        <div className="section-simple">
          <div className="section-title">
            <h3>Liquidity Positions</h3>
          </div>
          <LiquiditySection
            liquidityPositions={liquidityPositions}
            stakingStats={lpStats}
            hasLPPositions={hasLPPositions}
            refreshData={refreshLPData}
            loading={lpLoading}
            error={lpError}
          />
        </div>
      </div>
    </div>
  );
};

export default StakingRewards;
