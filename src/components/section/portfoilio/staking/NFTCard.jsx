import { useState, useEffect } from "react";
import { useAccount, useConfig } from "wagmi";
import { useSingleNFTMetadata } from "../../../hooks/useNFTMetadata.js";
import {
  checkItemListing,
  getListingInfo,
  cancelListing,
  formatListingError,
} from "../../../purchase/nftMarketplace.js";
import ListNFTModal from "./ListNFTModal.jsx";
import { useTheme } from "../../../ui/ThemeContent.jsx";
import "../style/nftCard.css";

const NFTCard = ({ nft, isExpanded = false, onListingUpdate }) => {
  const { address: userAddress } = useAccount();
  const wagmiConfig = useConfig();
  const { theme } = useTheme();

  const [cardExpanded, setCardExpanded] = useState(false);
  const [checkpointsExpanded, setCheckpointsExpanded] = useState(false);
  const [isListed, setIsListed] = useState(false);
  const [currentListing, setCurrentListing] = useState(null);
  const [isListingModalOpen, setIsListingModalOpen] = useState(false);
  const [isLoadingListing, setIsLoadingListing] = useState(false);
  const [error, setError] = useState("");

  const { nftMetadata, isLoading: metadataLoading } = useSingleNFTMetadata(
    nft.address,
    nft.tokenId
  );

  // Check if NFT is listed on marketplace
  useEffect(() => {
    const checkListingStatus = async () => {
      if (!nft.address || !nft.tokenId) return;

      try {
        const listed = await checkItemListing(nft.address, nft.tokenId);
        setIsListed(listed);

        if (listed) {
          const listing = await getListingInfo(nft.address, nft.tokenId);
          setCurrentListing(listing);
        } else {
          setCurrentListing(null);
        }
      } catch (error) {
        console.error("Error checking listing status:", error);
        setIsListed(false);
        setCurrentListing(null);
      }
    };

    checkListingStatus();
  }, [nft.address, nft.tokenId]);

  const handleCancelListing = async () => {
    if (!userAddress || !nft.address || !nft.tokenId) return;

    try {
      setIsLoadingListing(true);
      setError("");

      const result = await cancelListing(
        nft.address,
        nft.tokenId,
        userAddress,
        wagmiConfig
      );

      if (result.success) {
        setIsListed(false);
        setCurrentListing(null);
        onListingUpdate?.();
      }
    } catch (err) {
      setError(formatListingError(err));
    } finally {
      setIsLoadingListing(false);
    }
  };

  const handleListingSuccess = () => {
    setIsListed(true);
    onListingUpdate?.();
    // Refresh listing info
    setTimeout(async () => {
      try {
        const listing = await getListingInfo(nft.address, nft.tokenId);
        setCurrentListing(listing);
      } catch (error) {
        console.error("Error refreshing listing info:", error);
      }
    }, 2000);
  };

  const formatReward = (amount) => {
    if (!amount || amount === "0") return "0";
    // ✅ FIXED: Use standardized decimal conversion (comment for consistency)
    const value = parseFloat(amount) / 1e18;
    return value < 0.001 ? "<0.001" : value.toFixed(4);
  };

  const formatPrice = (price) => {
    if (!price) return "0";
    const value = parseFloat(price);
    return value.toFixed(4);
  };

  const isOwner =
    userAddress &&
    currentListing &&
    currentListing.seller?.toLowerCase() === userAddress.toLowerCase();

  if (!isExpanded) {
    return (
      <>
        <div
          className={`nft-card compact ${nft.hasStaking ? "staking" : ""} ${
            isListed ? "listed" : ""
          } ${theme}`}
        >
          <div className="nft-image-container">
            {metadataLoading ? (
              <div className="nft-image-placeholder loading">
                <div className="loading-spinner"></div>
              </div>
            ) : (
              <img
                src={nftMetadata?.image || "/placeholder-nft.png"}
                alt={nftMetadata?.name || `NFT #${nft.tokenId}`}
                className="nft-image"
                onError={(e) => {
                  e.target.src = "/placeholder-nft.png";
                }}
              />
            )}
            {nft.hasStaking && (
              <div className="staking-badge">
                <span>💰</span>
              </div>
            )}
            {isListed && (
              <div className="listing-badge">
                <span>🏷️</span>
              </div>
            )}
          </div>

          <div className="nft-info-compact">
            <h4 className="nft-name">
              {nftMetadata?.name || `NFT #${nft.tokenId}`}
            </h4>

            {isListed && currentListing && (
              <div className="listing-price">
                <span className="price-label">Listed for:</span>
                <span className="price-amount">
                  {formatPrice(currentListing.price)} MON
                </span>
              </div>
            )}

            {nft.hasStaking && nft.stakingInfo && !isListed && (
              <div className="rewards-summary">
                <div className="pending-rewards">
                  <span className="label">Pending:</span>
                  <div className="reward-amounts">
                    <span className="token0">
                      {formatReward(
                        nft.stakingInfo.pendingRewards?.token0?.amount
                      )}
                    </span>
                    <span className="token1">
                      {formatReward(
                        nft.stakingInfo.pendingRewards?.token1?.amount
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Marketplace Actions */}
            <div className="marketplace-actions">
              {isListed && isOwner ? (
                <button
                  className="cancel-listing-btn"
                  onClick={handleCancelListing}
                  disabled={isLoadingListing}
                >
                  {isLoadingListing ? "Cancelling..." : "Cancel Listing"}
                </button>
              ) : (
                <button
                  className="list-nft-btn"
                  onClick={() => setIsListingModalOpen(true)}
                  disabled={!userAddress}
                >
                  {isListed ? "Update Price" : "List for Sale"}
                </button>
              )}
            </div>

            {error && <div className="card-error">{error}</div>}
          </div>
        </div>

        <ListNFTModal
          nft={{
            address: nft.address,
            tokenId: nft.tokenId,
            metadata: nftMetadata,
          }}
          currentListing={isListed ? currentListing : null}
          isOpen={isListingModalOpen}
          onClose={() => {
            setIsListingModalOpen(false);
            setError("");
          }}
          onListingSuccess={handleListingSuccess}
        />
      </>
    );
  }

  return (
    <>
      <div
        className={`nft-card expanded ${nft.hasStaking ? "staking" : ""} ${
          isListed ? "listed" : ""
        } ${theme}`}
      >
        <div className="nft-header">
          <div className="nft-image-container">
            {metadataLoading ? (
              <div className="nft-image-placeholder loading">
                <div className="loading-spinner"></div>
              </div>
            ) : (
              <img
                src={nftMetadata.image}
                alt={nftMetadata.name}
                className="nft-image"
              />
            )}
            {isListed && (
              <div className="listing-badge expanded">
                <span>Listed</span>
              </div>
            )}
          </div>

          <div className="nft-basic-info">
            <h3 className="nft-name">
              {nftMetadata?.name || `NFT #${nft.tokenId}`}
            </h3>

            {nftMetadata?.artist && (
              <p className="nft-artist">by {nftMetadata.artist}</p>
            )}

            <div className="nft-ids">
              <span className="contract-name">{nftMetadata?.contractName}</span>
              <span className="token-id">#{nft.tokenId}</span>
            </div>

            {isListed && currentListing && (
              <div className="listing-info-expanded">
                <div className="current-listing">
                  <span className="listing-label">Current Price:</span>
                  <span className="listing-price-value">
                    {formatPrice(currentListing.price)} MON
                  </span>
                </div>
              </div>
            )}

            {nft.hasStaking && (
              <div className="staking-status">
                <span className="staking-badge-text">Active Staking</span>
              </div>
            )}
          </div>

          <div className="nft-actions-header">
            {/* Marketplace Actions */}
            <div className="marketplace-actions-expanded">
              {isListed && isOwner ? (
                <div className="listing-controls">
                  <button
                    className="update-price-btn"
                    onClick={() => setIsListingModalOpen(true)}
                    disabled={isLoadingListing}
                  >
                    Update Price
                  </button>
                  <button
                    className="cancel-listing-btn"
                    onClick={handleCancelListing}
                    disabled={isLoadingListing}
                  >
                    {isLoadingListing ? "Cancelling..." : "Cancel"}
                  </button>
                </div>
              ) : (
                <button
                  className="list-nft-btn expanded"
                  onClick={() => setIsListingModalOpen(true)}
                  disabled={!userAddress}
                >
                  List for Sale
                </button>
              )}
            </div>

            <button
              className="expand-toggle"
              onClick={() => setCardExpanded(!cardExpanded)}
            >
              {cardExpanded ? "−" : "+"}
            </button>
          </div>
        </div>

        {error && <div className="card-error expanded">{error}</div>}

        {cardExpanded && (
          <div className="nft-expanded-content">
            {/* Description */}
            {nftMetadata?.description && (
              <div className="nft-description">
                <h4>Description</h4>
                <p>{nftMetadata.description}</p>
              </div>
            )}

            {/* Attributes */}
            {nftMetadata?.attributes && nftMetadata.attributes.length > 0 && (
              <div className="nft-attributes">
                <h4>Attributes</h4>
                <div className="attributes-grid">
                  {nftMetadata.attributes.map((attr, index) => (
                    <div key={index} className="attribute-item">
                      <span className="trait-type">{attr.trait_type}</span>
                      <span className="trait-value">{attr.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Staking Information */}
            {nft.hasStaking && nft.stakingInfo && (
              <div className="staking-section">
                <div className="staking-header">
                  <h4>Staking Rewards</h4>
                  <button
                    className="checkpoints-toggle"
                    onClick={() => setCheckpointsExpanded(!checkpointsExpanded)}
                  >
                    Checkpoints {checkpointsExpanded ? "−" : "+"}
                  </button>
                </div>

                <div className="rewards-overview">
                  <div className="reward-stats">
                    <div className="stat-item">
                      <span className="stat-label">Pending Checkpoints</span>
                      <span className="stat-value">
                        {nft.stakingInfo.pendingCheckpoints}
                      </span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Claimed Checkpoints</span>
                      <span className="stat-value">
                        {nft.stakingInfo.claimedCheckpoints}
                      </span>
                    </div>
                  </div>

                  <div className="rewards-grid">
                    <div className="reward-section pending">
                      <h5>Pending Rewards</h5>
                      <div className="reward-amounts">
                        <div className="token-reward">
                          <span className="token-label">Token 0:</span>
                          <span className="amount">
                            {formatReward(
                              nft.stakingInfo.pendingRewards?.token0?.amount
                            )}
                          </span>
                        </div>
                        <div className="token-reward">
                          <span className="token-label">Token 1:</span>
                          <span className="amount">
                            {formatReward(
                              nft.stakingInfo.pendingRewards?.token1?.amount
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
                              nft.stakingInfo.claimedRewards?.token0?.amount
                            )}
                          </span>
                        </div>
                        <div className="token-reward">
                          <span className="token-label">Token 1:</span>
                          <span className="amount">
                            {formatReward(
                              nft.stakingInfo.claimedRewards?.token1?.amount
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Checkpoints Details */}
                {checkpointsExpanded && (
                  <div className="checkpoints-details">
                    <div className="checkpoints-timeline">
                      <h5>Checkpoint History</h5>

                      {nft.stakingInfo.bonusClaims &&
                      nft.stakingInfo.bonusClaims.length > 0 ? (
                        <div className="claims-history">
                          {nft.stakingInfo.bonusClaims.map((claim, index) => (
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
                          ))}
                        </div>
                      ) : (
                        <p className="no-claims">No rewards claimed yet</p>
                      )}

                      {nft.stakingInfo.pendingCheckpoints > 0 && (
                        <div className="pending-section">
                          <p className="pending-info">
                            {nft.stakingInfo.pendingCheckpoints} checkpoint(s)
                            available for claiming
                          </p>
                          <button className="claim-button" disabled>
                            Claim Rewards (Coming Soon)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Project Information */}
            {nft.project && (
              <div className="project-info">
                <h4>Project Details</h4>
                <div className="project-details">
                  <p>
                    <strong>Project:</strong> {nft.project.nftName}
                  </p>
                  <p>
                    <strong>Symbol:</strong> {nft.project.nftSymbol}
                  </p>
                  <p>
                    <strong>Contract:</strong> {nft.address}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ListNFTModal
        nft={{
          address: nft.address,
          tokenId: nft.tokenId,
          metadata: nftMetadata,
        }}
        currentListing={isListed ? currentListing : null}
        isOpen={isListingModalOpen}
        onClose={() => {
          setIsListingModalOpen(false);
          setError("");
        }}
        onListingSuccess={handleListingSuccess}
      />
    </>
  );
};

export default NFTCard;
