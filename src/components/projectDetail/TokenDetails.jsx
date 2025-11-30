import "./style/TokenDetails.css";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../ui/ThemeContent";

export default function TokenDetails({ project, status }) {
  const tokenPrice = parseFloat(Number(project.target) / Number(project.value));
  const minimumMON = Number(project.minimum) / Math.pow(10, 18);
  const erc20Address = project.ercToken;
  const queryClient = useQueryClient();
  const { theme } = useTheme();
  let ercMetadata = null;
  if (status == "actual") {
    ercMetadata = queryClient.getQueryData(["activeICOsERCMetadata"]);
  }
  if (status == "finished") {
    ercMetadata = queryClient.getQueryData(["finishedICOsERCMetadata"]);
  }
  if (status == "failed") {
    ercMetadata = queryClient.getQueryData(["failedICOsERCMetadata"]);
  }

  const ercData = ercMetadata?.find(
    (erc) => erc.contractAddress?.toLowerCase() === erc20Address?.toLowerCase()
  );

  const formatTokenPrice = (price) => {
    if (price === 0 || !price) return "0";
    if (price < 0.000001) {
      return price.toFixed(10).replace(/\.?0+$/, "");
    } else if (price < 0.01) {
      return price.toFixed(8).replace(/\.?0+$/, "");
    } else {
      return price.toFixed(6).replace(/\.?0+$/, "");
    }
  };

  const formatMinimumMON = (minimum) => {
    if (minimum === 0 || !minimum) return "0";
    return minimum.toFixed(8).replace(/\.?0+$/, "");
  };

  return (
    <div className={`token-details-card ${theme}`}>
      <h4>Token Information</h4>
      <div className="token-details-grid">
        <div className="token-detail-item">
          <span className="token-detail-label">Token Price</span>
          <span className="token-detail-value">
            {formatTokenPrice(tokenPrice)} MON
          </span>
        </div>
        <div className="token-detail-item">
          <span className="token-detail-label">Min. Investment</span>
          <span className="token-detail-value">
            {formatMinimumMON(minimumMON)} MON
          </span>
        </div>
        <div className="token-detail-item">
          <span className="token-detail-label">Token Symbol</span>
          <span className="token-detail-value">
            <a
              href={`https://testnet.monadexplorer.com/address/${ercData.contractAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="token-symbol-link"
            >
              {ercData.symbol}
            </a>
          </span>
        </div>
        <div className="token-detail-item">
          <span className="token-detail-label">Network</span>
          <span className="token-detail-value">{ercData.chainId}</span>
        </div>
      </div>
    </div>
  );
}
