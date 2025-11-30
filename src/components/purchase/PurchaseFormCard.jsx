import { useState, useEffect } from "react";
import { buyTokens } from "./tokenService";
import { useConfig } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";

export default function PurchaseFormCard({ project, status, onSuccess }) {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [tokensToReceive, setTokensToReceive] = useState(0);
  const wagmiConfig = useConfig();
  const ICO_CONTRACT_ADDRESS = "0x442684ab0402b272916d9600ca3f354f6d58b0e7";

  const minimumMON = Number(project.minimum) / Math.pow(10, 18);
  const tokenPrice = parseFloat(
    Number(project.target) / Number(project.amountERC)
  );
  const erc20Address = project.ercToken;
  const queryClient = useQueryClient();
  let ercMetadata = null;
  let isIcoCompleted = null;
  if (status == "actual") {
    ercMetadata = queryClient.getQueryData(["activeICOsERCMetadata"]);
    isIcoCompleted = false;
  }
  if (status == "finished") {
    ercMetadata = queryClient.getQueryData(["finishedICOsERCMetadata"]);
    isIcoCompleted = true;
  }

  const ercData = ercMetadata?.find(
    (erc) => erc.contractAddress?.toLowerCase() === erc20Address?.toLowerCase()
  );

  useEffect(() => {
    if (amount && !isNaN(amount)) {
      const tokens = parseFloat(amount) / tokenPrice;
      setTokensToReceive(tokens);
    } else {
      setTokensToReceive(0);
    }
  }, [amount, tokenPrice]);

  const handlePurchase = async () => {
    if (!amount || parseFloat(amount) < minimumMON) {
      alert(`Minimum investment is ${minimumMON} MON`);
      return;
    }

    setLoading(true);
    try {
      await buyTokens(
        wagmiConfig,
        ICO_CONTRACT_ADDRESS,
        project.numOfRequest,
        amount,
        ercData.chainId
      );
      alert("Token purchase successful!");

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      alert(
        `${isIcoCompleted ? "Trade" : "Purchase"} failed: ` + error.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="purchase-form-card">
      <h3>{isIcoCompleted ? "Trade Tokens" : "Purchase Tokens"}</h3>
      <div className="form-content">
        <div className="input-group">
          <label>
            {isIcoCompleted ? "Trade Amount (MON)" : "Investment Amount (MON)"}
          </label>
          <input
            type="number"
            step="0.01"
            min={minimumMON}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={`Min: ${minimumMON} MON`}
          />
        </div>

        {tokensToReceive > 0 && (
          <div className="tokens-preview">
            <span>You will receive:</span>
            <span className="token-amount">
              {tokensToReceive.toFixed(2)} tokens
            </span>
          </div>
        )}

        <div className="purchase-actions">
          <button
            className="purchase-btn"
            onClick={handlePurchase}
            disabled={
              loading || !amount || parseFloat(amount) < parseFloat(minimumMON)
            }
          >
            {loading
              ? "Processing..."
              : isIcoCompleted
              ? "Trade Tokens"
              : "Buy Tokens"}
          </button>
        </div>
      </div>
    </div>
  );
}
