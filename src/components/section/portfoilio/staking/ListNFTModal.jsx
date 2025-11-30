import { useState, useEffect } from "react";
import { useAccount, useConfig } from "wagmi";
import { createPortal } from "react-dom";
import {
  listNFT,
  updateListingPrice,
  formatListingError,
} from "../../../purchase/nftMarketplace";
import { useTheme } from "../../../ui/ThemeContent.jsx";
import "../style/listNFTModal.css";

const ListNFTModal = ({
  nft,
  isOpen,
  onClose,
  onListingSuccess,
  currentListing = null,
}) => {
  const { address: userAddress } = useAccount();
  const wagmiConfig = useConfig();
  const { theme } = useTheme();

  const [price, setPrice] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const isUpdate = !!currentListing;

  useEffect(() => {
    if (isOpen) {
      if (isUpdate && currentListing) {
        // Pre-fill with current price for updates
        setPrice(currentListing.price || "");
      } else {
        setPrice("");
      }
      setError("");
    }
  }, [isOpen, isUpdate, currentListing]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!userAddress || !nft || !price) return;

    const priceValue = parseFloat(price);
    if (isNaN(priceValue) || priceValue <= 0) {
      setError("Please enter a valid price greater than 0");
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      let result;
      if (isUpdate) {
        result = await updateListingPrice(
          nft.address,
          nft.tokenId,
          price,
          userAddress,
          wagmiConfig
        );
      } else {
        result = await listNFT(
          nft.address,
          nft.tokenId,
          price,
          userAddress,
          wagmiConfig
        );
      }

      if (result.success) {
        onListingSuccess?.(result);
        onClose();
      }
    } catch (err) {
      setError(formatListingError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePriceChange = (e) => {
    const value = e.target.value;
    // Allow only numbers and decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setPrice(value);
    }
  };

  const suggestedPrices = ["0.1", "0.5", "1.0", "2.0", "5.0"];

  if (!isOpen || !nft) return null;

  return createPortal(
    <div className={`list-nft-overlay ${theme}`} onClick={onClose}>
      <div className="list-nft-modal" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close-button"
          onClick={onClose}
          aria-label="Close"
        >
          x
        </button>

        <div className="modal-header">
          <h2>{isUpdate ? "Update Listing Price" : "List NFT for Sale"}</h2>
        </div>

        <div className="nft-preview">
          <div className="nft-image-preview">
            {nft.metadata?.image ? (
              <img
                src={nft.metadata.image}
                alt={nft.metadata?.name || `NFT #${nft.tokenId}`}
                className="preview-image"
              />
            ) : (
              <div className="image-placeholder">
                <span>#{nft.tokenId}</span>
              </div>
            )}
          </div>
          <div className="nft-info-preview">
            <h3 className="nft-name">
              {nft.metadata?.name || `NFT #${nft.tokenId}`}
            </h3>
            <p className="nft-collection">
              {nft.metadata?.contractName || "Unknown Collection"}
            </p>
            <div className="nft-id">Token ID: #{nft.tokenId}</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="listing-form">
          <div className="form-group">
            <label className="form-label">
              {isUpdate ? "New Price" : "Price"} (MON)
            </label>
            <div className="price-input-container">
              <input
                type="text"
                value={price}
                onChange={handlePriceChange}
                placeholder="0.00"
                className="price-input"
                disabled={isLoading}
              />
              <span className="currency-label">MON</span>
            </div>
            {isUpdate && currentListing && (
              <div className="current-price-note">
                Current price: {currentListing.price} MON
              </div>
            )}
          </div>

          <div className="suggested-prices">
            <span className="suggested-label">Suggested prices:</span>
            <div className="price-buttons">
              {suggestedPrices.map((suggestedPrice) => (
                <button
                  key={suggestedPrice}
                  type="button"
                  className={`price-suggestion ${
                    price === suggestedPrice ? "active" : ""
                  }`}
                  onClick={() => setPrice(suggestedPrice)}
                  disabled={isLoading}
                >
                  {suggestedPrice} MON
                </button>
              ))}
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button
              type="button"
              onClick={onClose}
              className="cancel-button"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="submit-button"
              disabled={isLoading || !price}
            >
              {isLoading
                ? "Processing..."
                : isUpdate
                ? "Update Price"
                : "List NFT"}
            </button>
          </div>
        </form>

        <div className="listing-info">
          <h4>Listing Information</h4>
          <div className="info-items">
            <div className="info-item">
              <span className="info-label">Marketplace Fee:</span>
              <span className="info-value">2.5%</span>
            </div>
            <div className="info-item">
              <span className="info-label">You will receive:</span>
              <span className="info-value">
                {price ? (parseFloat(price) * 0.975).toFixed(4) : "0.00"} MON
              </span>
            </div>
          </div>
          {!isUpdate && (
            <div className="listing-note">
              <p>
                By listing this NFT, you agree to allow the marketplace to
                transfer it when sold. Make sure to approve the marketplace
                contract if prompted.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ListNFTModal;
