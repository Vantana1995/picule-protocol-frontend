import { useState, useEffect, useMemo, useCallback } from "react";
import { useAccount } from "wagmi";
import "./style/TradingHistory.css";
import {
  useAccountData,
  formatAccountData,
} from "../../blockchain/ico/fetchGraphICO";
import {
  getProjectName,
  getProjectStatus,
  STATUS_COLORS,
} from "../../utils/projectUtils";
import useICOData from "../../hooks/useICOData.js";
import { useTheme } from "../../ui/ThemeContent.jsx";

const TradingHistory = ({ isExpanded = false }) => {
  const { address } = useAccount();
  const [tradingData, setTradingData] = useState([]);
  const [loading, setLoading] = useState(false);
  const { theme } = useTheme();

  const { data: accountData, isLoading: accountLoading } =
    useAccountData(address);
  const formattedAccount = formatAccountData(accountData);

  const {
    completedICOs,
    activeICOs,
    failedICOs,
    activeMetadata,
    finishedMetadata,
    failedMetadata,
  } = useICOData();

  const metadataCollection = useMemo(
    () => ({
      active: activeMetadata,
      finished: finishedMetadata,
      failed: failedMetadata,
    }),
    [activeMetadata, finishedMetadata, failedMetadata]
  );

  const getStatusColor = useCallback((status) => {
    return STATUS_COLORS[status] || STATUS_COLORS.unknown;
  }, []);

  const processAccountContributions = useCallback(() => {
    if (!accountData?.data) return;

    setLoading(true);

    const account = accountData.data;
    const userContribs = account.contributions || [];

    if (!userContribs.length) {
      setTradingData([]);
      setLoading(false);
      return;
    }

    const groupedContribs = userContribs.reduce((acc, contrib) => {
      const projectId = contrib.icoRequest.numOfRequest;

      if (!acc[projectId]) {
        acc[projectId] = {
          numOfProject: projectId,
          totalAmount: 0,
          contributionCount: 0,
          transactions: [],
          firstContribution: contrib.timestamp || Date.now(),
          lastContribution: contrib.timestamp || Date.now(),
        };
      }

      // ✅ FIXED: Validate contrib.amount exists before conversion to prevent NaN
      const contributionAmount = contrib.amount ? Number(contrib.amount) / 1e18 : 0;

      if (isNaN(contributionAmount)) {
        console.warn("Invalid contribution amount:", contrib);
      } else {
        acc[projectId].totalAmount += contributionAmount;
      }

      acc[projectId].contributionCount += 1;
      acc[projectId].transactions.push(contrib);

      const contribTime = Number(contrib.timestamp);
      if (contribTime < acc[projectId].firstContribution) {
        acc[projectId].firstContribution = contribTime;
      }
      if (contribTime > acc[projectId].lastContribution) {
        acc[projectId].lastContribution = contribTime;
      }

      return acc;
    }, {});

    const enrichedData = Object.values(groupedContribs).map((group) => {
      const projectId = group.numOfProject;

      const { status, icoData } = getProjectStatus(
        projectId,
        activeICOs,
        completedICOs,
        failedICOs
      );

      const projectName = getProjectName(
        projectId,
        status,
        icoData,
        metadataCollection
      );

      return {
        ...group,
        projectName,
        status,
        icoData,
      };
    });

    enrichedData.sort((a, b) => b.lastContribution - a.lastContribution);

    setTradingData(enrichedData);
    setLoading(false);
  }, [accountData, activeICOs, completedICOs, failedICOs, metadataCollection]);

  const tradingSummary = useMemo(() => {
    const totalProjects = tradingData.length;
    const totalInvested = tradingData.reduce(
      (sum, item) => sum + item.totalAmount,
      0
    );
    const totalTransactions = tradingData.reduce(
      (sum, item) => sum + item.contributionCount,
      0
    );

    return { totalProjects, totalInvested, totalTransactions };
  }, [tradingData]);

  useEffect(() => {
    processAccountContributions();
  }, [processAccountContributions]);

  if (!address) {
    return (
      <div className={`trading-history-container ${theme}`}>
        <p>Please connect your wallet to view your trading history</p>
      </div>
    );
  }

  if (accountLoading || loading) {
    return (
      <div className={`trading-history-container ${theme}`}>
        <p>Loading trading history...</p>
      </div>
    );
  }

  if (!isExpanded) {
    return (
      <div className={`trading-summary ${theme}`}>
        {/* DEX Overview Summary */}
        <div className={`summary-section ${theme}`}>
          <h4>DEX Overview</h4>
          <div className="summary-stats">
            <div className="stat-item">
              <span className="stat-value">
                ${formattedAccount?.usdSwappedFormatted || "0.00"}
              </span>
              <span className="stat-label">USD Swapped</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {formattedAccount?.liquidityPositionsCount || 0}
              </span>
              <span className="stat-label">Liquidity Positions</span>
            </div>
          </div>
        </div>

        {/* ICO Contributions Summary */}
        <div className={`trading-section ${theme}`}>
          <h4>ICO Contributions</h4>
          <div className="summary-stats">
            <div className="stat-item">
              <span className="stat-value">{tradingSummary.totalProjects}</span>
              <span className="stat-label">Projects</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {tradingSummary.totalInvested.toFixed(2)}
              </span>
              <span className="stat-label">MON Invested</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {tradingSummary.totalTransactions}
              </span>
              <span className="stat-label">Contributions</span>
            </div>
          </div>
        </div>

        {/* NFT Overview Summary */}
        <div className={`summary-section ${theme}`}>
          <h4>NFT Overview</h4>
          <div className="summary-stats">
            <div className="stat-item">
              <span className="stat-value">
                {formattedAccount?.totalNFTs || 0}
              </span>
              <span className="stat-label">NFTs Owned</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {formattedAccount?.activeListing || 0}
              </span>
              <span className="stat-label">Active Listings</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {formattedAccount?.totalSales || 0}
              </span>
              <span className="stat-label">Total Sales</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`trading-history-container ${theme}`}>
      {/* DEX Overview */}
      <div className="trading-section">
        <div className="section-header">
          <h3>DEX Overview</h3>
        </div>
        <div className="section-content">
          <div className="dex-stats">
            <div className="dex-item">
              <span className="dex-label">Total USD Swapped:</span>
              <span className="dex-value">
                ${formattedAccount?.usdSwappedFormatted || "0.00"}
              </span>
            </div>
            <div className="dex-item">
              <span className="dex-label">Liquidity Positions:</span>
              <span className="dex-value">
                {formattedAccount?.liquidityPositionsCount || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ICO Contributions */}
      <div className="trading-section">
        <div className="section-header">
          <h3>ICO Contributions</h3>
        </div>
        <div className="section-content">
          {tradingData.length === 0 ? (
            <div className="no-data">
              <p>No ICO contributions found</p>
            </div>
          ) : (
            <div className="projects-grid">
              {tradingData.map((item, index) => (
                <div key={index} className="project-card">
                  <div className="project-header">
                    <h4>{item.projectName}</h4>
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(item.status) }}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="project-stats">
                    <div className="stat-row">
                      <span>Total Invested: </span>
                      <span className="stat-value">
                        {item.totalAmount.toFixed(4)} MON
                      </span>
                    </div>
                    <div className="stat-row">
                      <span>Contributions: </span>
                      <span className="stat-value">
                        {item.contributionCount}
                      </span>
                    </div>
                    <div className="stat-row">
                      <span>Average: </span>
                      <span className="stat-value">
                        {(item.totalAmount / item.contributionCount).toFixed(4)}{" "}
                        MON
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {formattedAccount?.totalProjects > 0 && (
                <div className="project-card created-projects">
                  <div className="project-header">
                    <h4>Projects Created</h4>
                    <span className="projects-count">
                      {formattedAccount.totalProjects}
                    </span>
                  </div>
                  <div className="project-stats">
                    <div className="stat-row">
                      <span>Total Projects:</span>
                      <span className="stat-value">
                        {formattedAccount.totalProjects}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* NFT Overview */}
      <div className="trading-section">
        <div className="section-header">
          <h3>NFT Overview</h3>
        </div>
        <div className="section-content">
          <div className="nft-stats">
            <div className="nft-item">
              <span className="nft-label">NFTs Owned:</span>
              <span className="nft-value">
                {formattedAccount?.totalNFTs || 0}
              </span>
            </div>
            <div className="nft-item">
              <span className="nft-label">Total Listings:</span>
              <span className="nft-value">
                {formattedAccount?.totalListings || 0}
              </span>
            </div>
            <div className="nft-item">
              <span className="nft-label">Active Listings:</span>
              <span className="nft-value">
                {formattedAccount?.activeListing || 0}
              </span>
            </div>
            <div className="nft-item">
              <span className="nft-label">Total Sales:</span>
              <span className="nft-value">
                {formattedAccount?.totalSales || 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TradingHistory;
