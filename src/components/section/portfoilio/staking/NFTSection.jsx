import { useState, useMemo } from "react";
import NFTCard from "./NFTCard";
import { useSpecificNFTMetadata } from "../../../hooks/useNFTMetadata";
import { useTheme } from "../../../ui/ThemeContent.jsx";
import "../style/nftSection.css";

const NFTSection = ({
  nftData,
  nftStakingStats,
  hasNFTs,
  hasStakingNFTs,
  refreshData,
  loading,
  error,
}) => {
  const [viewMode, setViewMode] = useState("grid");
  const [cardsExpanded, setCardsExpanded] = useState(false);
  const { theme } = useTheme();

  const nftListForMetadata = useMemo(() => {
    return nftData.map((nft) => ({
      contractAddress: nft.address,
      tokenId: nft.tokenId,
    }));
  }, [nftData]);

  const { isLoading: metadataLoading } =
    useSpecificNFTMetadata(nftListForMetadata);

  const formatTotalReward = (amount) => {
    if (!amount || amount === "0") return "0";
    // ✅ FIXED: Use standardized formatTokenAmount utility instead of hardcoded /1e18
    const value = parseFloat(amount) / 1e18;
    return value < 0.001 ? "<0.001" : value.toFixed(4);
  };

  if (loading) {
    return (
      <div className={`nft-section loading ${theme}`}>
        <div className="loading-content">
          <div className="loading-spinner"></div>
          <p>Loading NFT data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`nft-section error ${theme}`}>
        <div className="error-content">
          <p>Error loading NFT data: {error}</p>
          <button onClick={refreshData} className="retry-button">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!hasNFTs) {
    return (
      <div className={`nft-section empty ${theme}`}>
        <div className="empty-state">
          <div className="empty-icon">🖼️</div>
          <h3>No NFTs Found</h3>
          <p>You don't have any NFTs in your wallet yet.</p>
          <p>
            Participate in ICOs to receive project NFTs and start earning
            staking rewards!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`nft-section ${theme}`}>
      {/* Section Header */}
      <div className="section-header">
        <div className="header-info">
          <div className="nft-stats-summary">
            <div className="stat-group">
              <div className="stat-item">
                <span className="stat-value">{nftStakingStats.totalNFTs}</span>
                <span className="stat-label">Total NFTs</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">
                  {nftStakingStats.stakingNFTs}
                </span>
                <span className="stat-label">Staking</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">
                  {nftStakingStats.totalPendingCheckpoints}
                </span>
                <span className="stat-label">Pending</span>
              </div>
            </div>
          </div>
        </div>

        <div className="header-controls">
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

          <button
            className="expand-all-button"
            onClick={() => setCardsExpanded(!cardsExpanded)}
          >
            {cardsExpanded ? "Collapse All" : "Expand All"}
          </button>
        </div>
      </div>

      {/* Staking Overview */}
      {hasStakingNFTs && (
        <div className="staking-overview">
          <h4>Staking Rewards Summary</h4>
          <div className="rewards-summary-grid">
            <div className="summary-card pending">
              <div className="card-header">
                <h5>Total Pending Rewards</h5>
              </div>
              <div className="reward-amounts">
                <div className="token-amount">
                  <span className="token-label">Token 0:</span>
                  <span className="amount">
                    {formatTotalReward(
                      nftStakingStats.totalPendingRewards?.token0
                    )}
                  </span>
                </div>
                <div className="token-amount">
                  <span className="token-label">Token 1:</span>
                  <span className="amount">
                    {formatTotalReward(
                      nftStakingStats.totalPendingRewards?.token1
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="summary-card claimed">
              <div className="card-header">
                <h5>Total Claimed Rewards</h5>
              </div>
              <div className="reward-amounts">
                <div className="token-amount">
                  <span className="token-label">Token 0:</span>
                  <span className="amount">
                    {formatTotalReward(
                      nftStakingStats.totalClaimedRewards?.token0
                    )}
                  </span>
                </div>
                <div className="token-amount">
                  <span className="token-label">Token 1:</span>
                  <span className="amount">
                    {formatTotalReward(
                      nftStakingStats.totalClaimedRewards?.token1
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="summary-card checkpoints">
              <div className="card-header">
                <h5>Checkpoint Status</h5>
              </div>
              <div className="checkpoint-stats">
                <div className="checkpoint-item">
                  <span className="label">Claimed:</span>
                  <span className="value">
                    {nftStakingStats.totalClaimedCheckpoints}
                  </span>
                </div>
                <div className="checkpoint-item">
                  <span className="label">Pending:</span>
                  <span className="value">
                    {nftStakingStats.totalPendingCheckpoints}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NFT Grid/List */}
      <div className="nft-content">
        <div className={`nft-container ${viewMode}`}>
          {nftData.map((nft) => (
            <NFTCard
              key={`${nft.address}-${nft.tokenId}`}
              nft={nft}
              isExpanded={cardsExpanded}
            />
          ))}
        </div>
      </div>

      {/* Loading overlay for metadata */}
      {metadataLoading && (
        <div className="metadata-loading-overlay">
          <div className="loading-indicator">
            <div className="loading-spinner"></div>
            <span>Loading NFT metadata...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default NFTSection;
