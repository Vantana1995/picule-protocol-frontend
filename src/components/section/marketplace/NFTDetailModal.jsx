import { useState, useEffect, useMemo } from "react";
import { useAccount } from "wagmi";
import { createPortal } from "react-dom";
import ClickableImage from "../../ux/ClickableImage.jsx";
import { buyNFT } from "../../purchase/nftMarketplace.js";
import { useNFTStaking } from "../../hooks/useNFTStaking.js";
import { useTheme } from "../../ui/ThemeContent.jsx";
import "./style/nftDetailModal.css";

const NFTDetailModal = ({ listing, isOpen, onClose }) => {
  const { address: userAddress } = useAccount();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [stakingExpanded, setStakingExpanded] = useState(false);
  const { theme } = useTheme();

  // Get staking data for this NFT
  const { nftData: allNftData } = useNFTStaking();

  const stakingData = useMemo(() => {
    return allNftData.find(
      (nft) =>
        nft.address?.toLowerCase() === listing?.nftContract?.toLowerCase() &&
        nft.tokenId === listing?.tokenId?.toString()
    );
  }, [allNftData, listing]);

  useEffect(() => {
    if (isOpen) {
      setError("");
    }
  }, [isOpen]);

  const handleBuyNFT = async () => {
    if (!userAddress || !listing) return;

    try {
      setIsLoading(true);
      setError("");

      const result = await buyNFT(
        listing.nftContract,
        listing.tokenId,
        listing.price,
        userAddress
      );

      if (result.success) {
        onClose();
      }
    } catch (err) {
      setError(err.message || "Failed to purchase NFT");
    } finally {
      setIsLoading(false);
    }
  };

  const formatPrice = (price) => {
    const value = parseFloat(price);
    return value.toFixed(4);
  };

  const formatReward = (amount) => {
    if (!amount || amount === "0") return "0";
    const value = parseFloat(amount) / 1e18;
    return value < 0.001 ? "<0.001" : value.toFixed(4);
  };

  const formatTimeAgo = (timestamp) => {
    const now = Date.now();
    const time = parseInt(timestamp) * 1000;
    const diff = now - time;

    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return `${minutes}m ago`;
  };

  if (!isOpen || !listing) return null;

  const isOwnListing =
    userAddress?.toLowerCase() === listing.seller?.toLowerCase();

  return createPortal(
    <div className={`nft-detail-overlay ${theme}`} onClick={onClose}>
      <div className="nft-detail-modal" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close-button"
          onClick={onClose}
          aria-label="Close"
        >
          x
        </button>

        <div className="nft-detail-content">
          {/* Left Side - Image and Basic Info */}
          <div className="nft-detail-left">
            <div className="nft-image-section">
              <ClickableImage
                src={listing.metadata?.image || "/placeholder-nft.png"}
                alt={listing.metadata?.name || `NFT #${listing.tokenId}`}
                className="nft-detail-image"
              />
            </div>

            <div className="nft-basic-details">
              <div className="nft-header">
                <h2 className="nft-title">
                  {listing.metadata?.name || `NFT #${listing.tokenId}`}
                </h2>
                <p className="nft-collection">
                  {listing.metadata?.contractName || "Unknown Collection"}
                </p>
                {listing.metadata?.artist && (
                  <p className="nft-artist">by {listing.metadata.artist}</p>
                )}
              </div>

              <div className="nft-ids">
                <span className="token-id">#{listing.tokenId}</span>
                <span className="contract-address">
                  {listing.nftContract?.slice(0, 6)}...
                  {listing.nftContract?.slice(-4)}
                </span>
              </div>

              {listing.metadata?.description && (
                <div className="nft-description">
                  <h4>Description</h4>
                  <p>{listing.metadata.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Side - Purchase and Details */}
          <div className="nft-detail-right">
            {/* Purchase Section */}
            <div className="purchase-section">
              <div className="price-display">
                <span className="price-label">Current Price</span>
                <div className="price-amount">
                  <span className="price-value">
                    {formatPrice(listing.price)}
                  </span>
                  <span className="price-currency">MON</span>
                </div>
              </div>

              <div className="listing-info">
                <div className="info-row">
                  <span>Listed by</span>
                  <span className="seller-address">
                    {listing.seller?.slice(0, 6)}...{listing.seller?.slice(-4)}
                  </span>
                </div>
                <div className="info-row">
                  <span>Listed</span>
                  <span>{formatTimeAgo(listing.createdAt)}</span>
                </div>
                {listing.updatedAt !== listing.createdAt && (
                  <div className="info-row">
                    <span>Updated</span>
                    <span>{formatTimeAgo(listing.updatedAt)}</span>
                  </div>
                )}
              </div>

              {error && <div className="error-message">{error}</div>}

              {!isOwnListing && (
                <button
                  className="buy-button"
                  onClick={handleBuyNFT}
                  disabled={isLoading || !userAddress}
                >
                  {isLoading
                    ? "Processing..."
                    : !userAddress
                    ? "Connect Wallet"
                    : `Buy for ${formatPrice(listing.price)} MON`}
                </button>
              )}

              {isOwnListing && (
                <div className="own-listing-notice">
                  <p>This is your listing</p>
                </div>
              )}
            </div>

            {/* Attributes Section */}
            {listing.metadata?.attributes &&
              listing.metadata.attributes.length > 0 && (
                <div className="attributes-section">
                  <h4>Attributes</h4>
                  <div className="attributes-grid">
                    {listing.metadata.attributes.map((attr, index) => (
                      <div key={index} className="attribute-item">
                        <span className="trait-type">{attr.trait_type}</span>
                        <span className="trait-value">{attr.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Staking Information */}
            {stakingData && stakingData.hasStaking && (
              <div className="staking-section">
                <div className="staking-header">
                  <h4>Staking Information</h4>
                  <div className="staking-status active">
                    <span className="status-indicator"></span>
                    Active Staking
                  </div>
                </div>

                <div className="staking-overview">
                  <div className="staking-stats">
                    <div className="stat-item">
                      <span className="stat-value">
                        {stakingData.stakingInfo?.pendingCheckpoints || 0}
                      </span>
                      <span className="stat-label">Pending Checkpoints</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-value">
                        {stakingData.stakingInfo?.claimedCheckpoints || 0}
                      </span>
                      <span className="stat-label">Claimed Checkpoints</span>
                    </div>
                  </div>

                  <div className="rewards-summary">
                    <div className="reward-section pending">
                      <h5>Pending Rewards</h5>
                      <div className="reward-amounts">
                        <div className="token-reward">
                          <span className="token-label">Token 0:</span>
                          <span className="amount">
                            {formatReward(
                              stakingData.stakingInfo?.pendingRewards?.token0
                                ?.amount
                            )}
                          </span>
                        </div>
                        <div className="token-reward">
                          <span className="token-label">Token 1:</span>
                          <span className="amount">
                            {formatReward(
                              stakingData.stakingInfo?.pendingRewards?.token1
                                ?.amount
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="reward-section claimed">
                      <h5>Total Claimed</h5>
                      <div className="reward-amounts">
                        <div className="token-reward">
                          <span className="token-label">Token 0:</span>
                          <span className="amount">
                            {formatReward(
                              stakingData.stakingInfo?.claimedRewards?.token0
                                ?.amount
                            )}
                          </span>
                        </div>
                        <div className="token-reward">
                          <span className="token-label">Token 1:</span>
                          <span className="amount">
                            {formatReward(
                              stakingData.stakingInfo?.claimedRewards?.token1
                                ?.amount
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    className="expand-staking-button"
                    onClick={() => setStakingExpanded(!stakingExpanded)}
                  >
                    {stakingExpanded ? "Hide" : "Show"} Detailed History
                    <span
                      className={`expand-icon ${
                        stakingExpanded ? "expanded" : ""
                      }`}
                    >
                      ▼
                    </span>
                  </button>

                  {stakingExpanded && (
                    <div className="staking-history">
                      <h5>Claim History</h5>
                      {stakingData.stakingInfo?.bonusClaims &&
                      stakingData.stakingInfo.bonusClaims.length > 0 ? (
                        <div className="claims-timeline">
                          {stakingData.stakingInfo.bonusClaims.map(
                            (claim, index) => (
                              <div key={index} className="claim-item">
                                <div className="claim-header">
                                  <span className="checkpoint-range">
                                    Checkpoint {claim.checkpointFrom} →{" "}
                                    {claim.checkpointTo}
                                  </span>
                                  <span className="claim-date">
                                    {new Date(
                                      claim.timestamp * 1000
                                    ).toLocaleDateString()}
                                  </span>
                                </div>
                                <div className="claim-amount">
                                  <span className="token-claimed">
                                    {claim.tokenClaimed}
                                  </span>
                                  <span className="amount">
                                    {formatReward(claim.amount)}
                                  </span>
                                </div>
                              </div>
                            )
                          )}
                        </div>
                      ) : (
                        <p className="no-claims">No rewards claimed yet</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Project Information */}
            {stakingData?.project && (
              <div className="project-section">
                <h4>Project Details</h4>
                <div className="project-info">
                  <div className="info-row">
                    <span>Project</span>
                    <span>{stakingData.project.nftName}</span>
                  </div>
                  <div className="info-row">
                    <span>Symbol</span>
                    <span>{stakingData.project.nftSymbol}</span>
                  </div>
                  <div className="info-row">
                    <span>Total Supply</span>
                    <span>
                      {stakingData.project.nftTotalSupply || "Unknown"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default NFTDetailModal;
