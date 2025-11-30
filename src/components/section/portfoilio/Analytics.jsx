import { useState } from "react";
import { usePortfolioAnalytics } from "../../hooks/usePortfolioAnalytics.js";
import TokenRow from "./analytics/tokenRow.jsx";
import TokenCard from "./analytics/tokenCard.jsx";
import TokenModal from "./analytics/tokenModal.jsx";
import "./style/protfolioAnalytics.css";
import { useAccount } from "wagmi";
import { useTheme } from "../../ui/ThemeContent.jsx";

const PortfolioAnalytics = ({ isExpanded = false }) => {
  const { address: userAddress } = useAccount();
  const { theme } = useTheme();
  const {
    balances,
    totalPortfolioValue,
    loading,
    error,
    currency,
    setCurrency,
    refreshBalances,
    hasBalances,
  } = usePortfolioAnalytics();

  const [selectedToken, setSelectedToken] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const handleTokenClick = (tokenData) => {
    setSelectedToken(tokenData);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedToken(null);
  };

  const handleCurrencyToggle = () => {
    setCurrency((prev) => (prev === "USD" ? "MON" : "USD"));
  };

  if (!userAddress) {
    return (
      <div className={`portfolio-analytics ${theme}`}>
        <div className="no-wallet">
          <p>Please connect your wallet to view portfolio analytics</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`portfolio-analytics ${theme}`}>
        <div className="loading">
          <p>Loading portfolio data...</p>
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`portfolio-analytics ${theme}`}>
        <div className="error">
          <p>Error loading portfolio: {error}</p>
          <button onClick={refreshBalances} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!hasBalances) {
    return (
      <div className={`portfolio-analytics ${theme}`}>
        <div className="no-balances">
          <p>No token balances found for this wallet</p>
          <button onClick={refreshBalances} className="refresh-button">
            Refresh
          </button>
        </div>
      </div>
    );
  }

  if (!isExpanded) {
    const displayedTokens = balances.slice(0, 8);

    return (
      <div className={`portfolio-analytics compact ${theme}`}>
        <div className="portfolio-header">
          <div className="portfolio-value">
            <span className="total-value">
              {currency === "USD" ? "$" : ""}
              {totalPortfolioValue.toFixed(2)}
              {currency === "MON" ? " MON" : ""}
            </span>
            <button
              className="currency-toggle"
              onClick={handleCurrencyToggle}
              title={`Switch to ${currency === "USD" ? "MON" : "USD"}`}
            >
              {currency}
            </button>
          </div>
        </div>

        <div className="tokens-list compact">
          {displayedTokens.map((token) => (
            <TokenRow
              key={token.tokenAddress}
              token={token}
              currency={currency}
              onClick={() => handleTokenClick(token)}
            />
          ))}
        </div>

        {balances.length > 8 && (
          <div className="more-tokens">
            <span>+{balances.length - 8} more tokens</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`portfolio-analytics expanded ${theme}`}>
      <div className="portfolio-header">
        <div className="header-top">
          <h2>Portfolio Analytics</h2>
          <div className="header-controls">
            <button className="currency-toggle" onClick={handleCurrencyToggle}>
              Show in {currency}
            </button>
            <button
              className="refresh-button"
              onClick={refreshBalances}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        <div className="portfolio-summary">
          <div className="total-value-large">
            <span className="label">Total Portfolio Value</span>
            <span className="value">
              {currency === "USD" ? "$" : ""}
              {totalPortfolioValue.toFixed(2)}
              {currency === "MON" ? " MON" : ""}
            </span>
          </div>
          <div className="portfolio-stats">
            <div className="stat">
              <span className="stat-label">Tokens</span>
              <span className="stat-value">{balances.length}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Wallet</span>
              <span className="stat-value">
                {userAddress.slice(0, 6)}...{userAddress.slice(-4)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="tokens-grid">
        {balances.map((token) => (
          <TokenCard
            key={token.tokenAddress}
            token={token}
            currency={currency}
            onClick={() => handleTokenClick(token)}
          />
        ))}
      </div>

      {/* Modal with graphic */}
      {showModal && selectedToken && (
        <TokenModal
          token={selectedToken}
          currency={currency}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
};

export default PortfolioAnalytics;
