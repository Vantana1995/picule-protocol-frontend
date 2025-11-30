import { useState, useEffect, useMemo } from "react";
import { fetchMultipleSpecificNFTMetadata } from "../../blockchain/fetchNFTMetadata.js";
import { useMarketplaceData } from "../../blockchain/ico/fetchGraphICO.js";
import { useTheme } from "../../ui/ThemeContent.jsx";
import "./style/nftMarketplace.css";

const NFTMarketplace = () => {
  const [nftMetadata, setNftMetadata] = useState([]);
  const [metadataLoading, setMetadataLoading] = useState(false);
  const { theme } = useTheme();

  // Filters and sorting
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest"); // newest, oldest, priceHigh, priceLow
  const [viewMode, setViewMode] = useState("grid"); // grid, list

  // Fetch marketplace data using hooks
  const {
    listings,
    sales,
    isLoading: loading,
    error,
    refetch,
  } = useMarketplaceData();

  // Fetch NFT metadata when listings are loaded
  useEffect(() => {
    const fetchNFTMetadata = async () => {
      if (listings.length === 0) return;

      try {
        setMetadataLoading(true);

        const nftList = listings.map((listing) => ({
          contractAddress: listing.nftContract,
          tokenId: listing.tokenId,
        }));

        const metadata = await fetchMultipleSpecificNFTMetadata(nftList);
        setNftMetadata(metadata);
      } catch (err) {
        console.error("Error fetching NFT metadata:", err);
      } finally {
        setMetadataLoading(false);
      }
    };

    fetchNFTMetadata();
  }, [listings]);

  // Combine listings with metadata
  const enrichedListings = useMemo(() => {
    return listings.map((listing) => {
      const metadata = nftMetadata.find(
        (meta) =>
          meta.contractAddress?.toLowerCase() ===
            listing.nftContract?.toLowerCase() &&
          meta.tokenId === listing.tokenId?.toString()
      );

      return {
        ...listing,
        metadata: metadata || {
          name: `NFT #${listing.tokenId}`,
          description: "",
          image: "",
          contractName: "Unknown",
          attributes: [],
        },
      };
    });
  }, [listings, nftMetadata]);

  // Apply filters and sorting
  const filteredAndSortedListings = useMemo(() => {
    let filtered = enrichedListings;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter((listing) => {
        const searchLower = searchTerm.toLowerCase();
        return (
          listing.metadata?.name?.toLowerCase().includes(searchLower) ||
          listing.metadata?.contractName?.toLowerCase().includes(searchLower) ||
          listing.metadata?.description?.toLowerCase().includes(searchLower)
        );
      });
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return parseInt(b.createdAt) - parseInt(a.createdAt);
        case "oldest":
          return parseInt(a.createdAt) - parseInt(b.createdAt);
        case "priceHigh":
          return parseFloat(b.price) - parseFloat(a.price);
        case "priceLow":
          return parseFloat(a.price) - parseFloat(b.price);
        default:
          return 0;
      }
    });

    return filtered;
  }, [enrichedListings, searchTerm, sortBy]);

  const formatPrice = (price) => {
    const value = parseFloat(price);
    return value.toFixed(4);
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

  if (loading) {
    return (
      <div className={`nft-marketplace ${theme}`}>
        <div className="marketplace-loading">
          <div className="loading-spinner"></div>
          <p>Loading marketplace...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`nft-marketplace ${theme}`}>
        <div className="marketplace-error">
          <p>Error loading marketplace: {error.message}</p>
          <button onClick={refetch}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`nft-marketplace ${theme}`}>
      {/* Marketplace Header */}
      <div className="marketplace-header">
        <div className="header-title">
          <h2>NFT Marketplace</h2>
          <div className="marketplace-stats">
            <span className="stat-item">
              <span className="stat-value">{listings.length}</span>
              <span className="stat-label">Active Listings</span>
            </span>
            <span className="stat-item">
              <span className="stat-value">{sales.length}</span>
              <span className="stat-label">Recent Sales</span>
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="marketplace-controls">
          {/* Search */}
          <div className="search-container">
            <input
              type="text"
              placeholder="Search NFTs, projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priceHigh">Price: High to Low</option>
            <option value="priceLow">Price: Low to High</option>
          </select>

          {/* View Mode */}
          <div className="view-controls">
            <button
              className={`view-button ${viewMode === "grid" ? "active" : ""}`}
              onClick={() => setViewMode("grid")}
            >
              ⊞
            </button>
            <button
              className={`view-button ${viewMode === "list" ? "active" : ""}`}
              onClick={() => setViewMode("list")}
            >
              ☰
            </button>
          </div>
        </div>
      </div>

      {/* Recent Sales Banner */}
      {sales.length > 0 && (
        <div className="recent-sales-banner">
          <h4>Recent Sales</h4>
          <div className="sales-scroll">
            {sales.slice(0, 5).map((sale) => (
              <div key={sale.id} className="sale-item">
                <div className="sale-info">
                  <span className="sale-token">NFT #{sale.tokenId}</span>
                  <span className="sale-price">
                    {formatPrice(sale.price)} MON
                  </span>
                  <span className="sale-time">
                    {formatTimeAgo(sale.timestamp)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Listings Grid */}
      <div className="listings-section">
        {metadataLoading && (
          <div className="metadata-loading">
            <div className="loading-spinner"></div>
            <span>Loading NFT details...</span>
          </div>
        )}

        {filteredAndSortedListings.length === 0 ? (
          <div className="no-listings">
            <div className="no-listings-content">
              <div className="no-listings-icon">🖼️</div>
              <h3>No NFTs Found</h3>
              <p>
                {searchTerm
                  ? `No NFTs match your search for "${searchTerm}"`
                  : "No active listings available at the moment"}
              </p>
            </div>
          </div>
        ) : (
          <div className={`listings-grid ${viewMode}`}>
            {filteredAndSortedListings.map((listing) => (
              <div key={listing.id} className="nft-listing-card">
                <div className="nft-image-container">
                  {listing.metadata?.image ? (
                    <img
                      src={listing.metadata.image}
                      alt={listing.metadata.name}
                      className="nft-image"
                      onError={(e) => {
                        e.target.src = "/placeholder-nft.png";
                      }}
                    />
                  ) : (
                    <div className="nft-placeholder">
                      <span>#{listing.tokenId}</span>
                    </div>
                  )}
                </div>

                <div className="nft-info">
                  <div className="nft-title">
                    <h4 className="nft-name">
                      {listing.metadata?.name || `NFT #${listing.tokenId}`}
                    </h4>
                    <p className="nft-collection">
                      {listing.metadata?.contractName || "Unknown Collection"}
                    </p>
                  </div>

                  <div className="nft-price">
                    <span className="price-amount">
                      {formatPrice(listing.price)}
                    </span>
                    <span className="price-currency">MON</span>
                  </div>

                  <div className="nft-meta">
                    <span className="listed-time">
                      Listed {formatTimeAgo(listing.createdAt)}
                    </span>
                    <span className="token-id">#{listing.tokenId}</span>
                  </div>

                  <div className="nft-actions">
                    <button className="view-details-btn">View Details</button>
                    <button className="buy-btn">Buy Now</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NFTMarketplace;
