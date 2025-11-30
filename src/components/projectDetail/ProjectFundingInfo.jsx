import "./style/ProjectFundingInfo.css";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { apiRequest } from "../blockchain/ico/fetchGraphICO.js";
import { useTheme } from "../ui/ThemeContent";

export default function ProjectFundingInfo({ project }) {
  const { theme } = useTheme();
  let raisedMON = project.raised ? Number(project.raised) / 1e18 : 0;
  const valueMON = project.target ? Number(project.target) / 1e18 : 0;
  let progress = valueMON > 0 ? (raisedMON / valueMON) * 100 : 0;

  const {
    data: investorsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["contributions", project.numOfRequest],
    queryFn: async () => {
      return await apiRequest(`/contributions?icoId=${project.numOfRequest}`);
    },
    staleTime: 1000,
    refetchInterval: 5000,
    enabled: !!project.numOfRequest,
    refetchIntervalInBackground: true,
  });
  if (investorsData?.data && investorsData.data.length > 0) {
    raisedMON = investorsData.data.reduce((sum, contribution) => {
      return sum + Number(contribution.amount) / 1e18;
    }, 0);

    progress = valueMON > 0 ? (raisedMON / valueMON) * 100 : 0;
  }

  const groupedInvestors = useMemo(() => {
    if (!investorsData?.data) return [];

    const grouped = {};

    investorsData.data.forEach((contribution) => {
      const walletAddress = contribution.contributor.id;
      const amount = Number(contribution.amount) / 1e18;

      if (grouped[walletAddress]) {
        grouped[walletAddress].totalAmount += amount;
        grouped[walletAddress].contributionsCount += 1;
      } else {
        grouped[walletAddress] = {
          walletAddress,
          totalAmount: amount,
          contributionsCount: 1,
          firstContribution: contribution,
        };
      }
    });

    return Object.values(grouped).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [investorsData]);

  return (
    <div className={`project-main-info ${theme}`}>
      <div className="funding-info">
        <div className="progress-bar-container">
          <div className="progress-bar-unified">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
            <div className="progress-content">
              <span className="raised-amount">{raisedMON.toFixed(5)} MON</span>
              <span className="progress-percentage">
                {progress.toFixed(2)}%
              </span>
              <span className="target-amount">{valueMON} MON</span>
            </div>
          </div>
        </div>
      </div>
      <div className="investors-section">
        <h3>Investors </h3>
        <div className="investors-list">
          {isLoading ? (
            <div>Loading investors...</div>
          ) : error ? (
            <div>Error loading investors</div>
          ) : groupedInvestors.length > 0 ? (
            groupedInvestors.map((investor) => (
              <div key={investor.walletAddress} className="investor-item">
                <span className="wallet-address">
                  {investor.walletAddress.slice(0, 6)}...
                  {investor.walletAddress.slice(-4)}
                  {investor.contributionsCount > 1 && (
                    <span className="contributions-count">
                      {" "}
                      ({investor.contributionsCount}x)
                    </span>
                  )}
                </span>
                <span className="investment-amount">
                  {investor.totalAmount.toFixed(5)} MON (
                  {((investor.totalAmount / valueMON) * 100).toFixed(2)}%)
                </span>
              </div>
            ))
          ) : (
            <div className="no-investors">No investors yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
