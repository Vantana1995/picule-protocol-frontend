import { useState, useEffect, useCallback } from "react";
import { useAccount, useConfig, useSendCalls } from "wagmi";
import { parseEther, formatEther } from "viem";
import { waitForTransactionReceipt } from "wagmi/actions";
import {
  lockLPTokens,
  checkLPTokenAllowance,
  getTokenBalance,
  getPairInfo,
  getFundsManagerAddress,
  calculateLiquidityAmounts,
  calculateTotalValueUSD,
  calculateValueInMON,
  checkMinimumLPRequirement,
  getLPTokenBalance,
  formatLiquidityError,
  WMON_ADDRESS,
  lpBalance,
  prepareLiquidityBatchCalls,
  prepareLPBatchCalls,
} from "../../purchase/dexLPservice.js";
import { ROUTER_ABI } from "../../blockchain/abis/router.js";
import { ERC20_ABI } from "../../blockchain/abis/erc20.js";
import { FUNDS_MANAGER_ABI } from "../../blockchain/abis/fundsManager.js";
import { PAIR_ABI } from "../../blockchain/abis/pair.js";
import { useTheme } from "../../ui/ThemeContent.jsx";
import "./style/liquidityModal.css";

const LiquidityModal = ({
  isOpen,
  onClose,
  selectedToken,
  pairsData,
  projectsData,
  accountData,
}) => {
  const { address: userAddress } = useAccount();
  const wagmiConfig = useConfig();
  const { sendCalls } = useSendCalls();
  const { theme } = useTheme();

  const [activeTab, setActiveTab] = useState("provide");
  const [liquidityMode, setLiquidityMode] = useState("addAndLock");
  const [tokenA, setTokenA] = useState(WMON_ADDRESS);
  const [tokenB, setTokenB] = useState(selectedToken?.id || "");
  const [amountA, setAmountA] = useState("");
  const [amountB, setAmountB] = useState("");
  const [useWMON, setUseWMON] = useState(false);
  const [lpAmount, setLpAmount] = useState("");
  const [slippage, setSlippage] = useState(0.5);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentStep, setCurrentStep] = useState(0);
  const [transactionSteps, setTransactionSteps] = useState([]);
  const [tokenABalance, setTokenABalance] = useState("0");
  const [tokenBBalance, setTokenBBalance] = useState("0");
  const [lpTokenBalance, setLpTokenBalance] = useState("0");
  const [lpTokenAllowance, setLpTokenAllowance] = useState("0");

  useEffect(() => {
    if (selectedToken && isOpen) {
      setTokenB(selectedToken.id);
      setTokenA(WMON_ADDRESS);
      resetForm();
    }
  }, [selectedToken, isOpen]);

  const resetForm = () => {
    setAmountA("");
    setAmountB("");
    setLpAmount("");
    setError("");
    setCurrentStep(0);
    setTransactionSteps([]);
  };

  const pairInfo = getPairInfo(pairsData, tokenA, tokenB);
  const fundsManagerAddress = getFundsManagerAddress(projectsData, tokenB);
  const pairAddress = pairInfo?.id;

  const loadBalances = useCallback(async () => {
    if (!userAddress) return;
    try {
      // Fetch token balances and LP balance in parallel using direct contract calls
      const [balA, balB, lpBal] = await Promise.all([
        getTokenBalance(tokenA, userAddress, ERC20_ABI),
        getTokenBalance(tokenB, userAddress, ERC20_ABI),
        // Always use direct contract call for LP balance (real-time, not GraphQL)
        pairAddress ? lpBalance(pairAddress, userAddress, PAIR_ABI) : Promise.resolve("0"),
      ]);
      setTokenABalance(balA);
      setTokenBBalance(balB);
      setLpTokenBalance(lpBal);
    } catch (error) {
      console.error("Error loading balances:", error);
    }
  }, [userAddress, tokenA, tokenB, pairAddress]);

  const loadAllowances = useCallback(async () => {
    if (!userAddress) return;
    try {
      if (pairAddress && fundsManagerAddress) {
        const lpAllowance = await checkLPTokenAllowance(
          pairAddress,
          userAddress,
          fundsManagerAddress,
          PAIR_ABI
        );
        setLpTokenAllowance(lpAllowance);
      }
    } catch (error) {
      console.error("Error loading allowances:", error);
    }
  }, [userAddress, pairAddress, fundsManagerAddress]);

  useEffect(() => {
    if (isOpen) {
      loadBalances();
      loadAllowances();
    }
  }, [isOpen, loadBalances, loadAllowances]);

  const handleAmountChange = (field, value) => {
    if (!pairInfo) return;
    if (field === "amountA") {
      setAmountA(value);
      if (value && pairInfo.reserve0 && pairInfo.reserve1) {
        const { tokenB: calculatedB } = calculateLiquidityAmounts(
          value,
          "",
          pairInfo.reserve0,
          pairInfo.reserve1,
          pairInfo.token0.id.toLowerCase() === tokenA.toLowerCase()
        );
        setAmountB(calculatedB);
      }
    } else if (field === "amountB") {
      setAmountB(value);
      if (value && pairInfo.reserve0 && pairInfo.reserve1) {
        const { tokenA: calculatedA } = calculateLiquidityAmounts(
          "",
          value,
          pairInfo.reserve0,
          pairInfo.reserve1,
          pairInfo.token0.id.toLowerCase() === tokenA.toLowerCase()
        );
        setAmountA(calculatedA);
      }
    }
  };

  const setMaxBalance = (field) => {
    const balance =
      field === "amountA"
        ? tokenABalance
        : field === "amountB"
        ? tokenBBalance
        : lpTokenBalance;
    const formatted = formatEther(BigInt(balance));
    if (field === "lpAmount") {
      setLpAmount(formatted);
    } else {
      handleAmountChange(field, formatted);
    }
  };

  const totalValueUSD =
    pairInfo && amountA && amountB
      ? calculateTotalValueUSD(
          amountA,
          amountB,
          pairInfo.token0Price,
          pairInfo.token1Price,
          pairInfo.token0.id.toLowerCase() === tokenA.toLowerCase()
        )
      : 0;

  const totalValueMON =
    totalValueUSD && pairInfo?.token0Price
      ? calculateValueInMON(totalValueUSD, pairInfo.token0Price)
      : 0;

  const hasMinimumLP =
    lpTokenBalance && pairInfo?.totalSupply
      ? checkMinimumLPRequirement(lpTokenBalance, pairInfo.totalSupply)
      : false;

  const prepareTransactionSteps = () => {
    const steps = [];
    if (activeTab === "provide") {
      if (liquidityMode === "addOnly") {
        steps.push("Approve & Add Liquidity");
      } else if (liquidityMode === "addAndLock") {
        steps.push("Approve & Add Liquidity");
        steps.push("Approve & Lock LP");
      }
    } else if (activeTab === "lock") {
      if (BigInt(lpTokenAllowance) < parseEther(lpAmount || "0")) {
        steps.push("Approve & Lock LP");
      } else {
        steps.push("Lock LP");
      }
    }
    return steps;
  };

  const getStepDescription = (step) => {
    switch (step) {
      case "Approve & Add Liquidity":
        return "Approve tokens and add liquidity in one transaction";
      case "Approve & Lock LP":
        return "Approve LP tokens and lock them to receive an NFT";
      case "Lock LP":
        return "Lock your LP tokens to receive an NFT";
      default:
        return step;
    }
  };

  const executeTransaction = async () => {
    if (!userAddress) return;
    setIsLoading(true);
    setError("");

    try {
      if (activeTab === "provide") {
        // ✅ FIXED: Validate amounts are positive numbers
        const amountAFloat = parseFloat(amountA);
        const amountBFloat = parseFloat(amountB);

        if (!amountA || isNaN(amountAFloat) || amountAFloat <= 0) {
          setError("Invalid token A amount");
          setIsLoading(false);
          return;
        }

        if (!amountB || isNaN(amountBFloat) || amountBFloat <= 0) {
          setError("Invalid token B amount");
          setIsLoading(false);
          return;
        }
        let stepIndex = 0;
        const steps = prepareTransactionSteps();
        setTransactionSteps(steps);

        if (liquidityMode === "addOnly") {
          // Step 1: Only approve + add liquidity
          setCurrentStep(stepIndex++);
          const liquidityCalls = prepareLiquidityBatchCalls(
            tokenA,
            tokenB,
            parseEther(amountA).toString(),
            parseEther(amountB).toString(),
            slippage,
            userAddress,
            useWMON,
            ERC20_ABI,
            ROUTER_ABI
          );
          const result = await sendCalls({ calls: liquidityCalls });

          // Wait for transaction confirmation before continuing
          if (result) {
            await waitForTransactionReceipt(wagmiConfig, {
              hash: result,
              confirmations: 1,
            });
          }
        } else if (liquidityMode === "addAndLock") {
          // Step 1: Batch approve + add liquidity
          setCurrentStep(stepIndex++);
          const liquidityCalls = prepareLiquidityBatchCalls(
            tokenA,
            tokenB,
            parseEther(amountA).toString(),
            parseEther(amountB).toString(),
            slippage,
            userAddress,
            useWMON,
            ERC20_ABI,
            ROUTER_ABI
          );
          const result1 = await sendCalls({ calls: liquidityCalls });

          // Wait for liquidity addition to confirm before fetching LP balance
          if (result1) {
            await waitForTransactionReceipt(wagmiConfig, {
              hash: result1,
              confirmations: 1,
            });
          }

          // Get LP balance after adding liquidity (now confirmed)
          const balance = await lpBalance(pairAddress, userAddress, PAIR_ABI);

          // Step 2: Batch approve LP + lock LP
          setCurrentStep(stepIndex++);
          const lpCalls = prepareLPBatchCalls(
            pairAddress,
            fundsManagerAddress,
            balance,
            PAIR_ABI,
            FUNDS_MANAGER_ABI
          );
          const result2 = await sendCalls({ calls: lpCalls });

          // Wait for LP lock confirmation
          if (result2) {
            await waitForTransactionReceipt(wagmiConfig, {
              hash: result2,
              confirmations: 1,
            });
          }
        }
      } else if (activeTab === "lock") {
        // ✅ FIXED: Validate LP amount is positive number
        const lpAmountFloat = parseFloat(lpAmount);

        if (!lpAmount || isNaN(lpAmountFloat) || lpAmountFloat <= 0) {
          setError("Invalid LP token amount");
          setIsLoading(false);
          return;
        }

        const steps = prepareTransactionSteps();
        setTransactionSteps(steps);
        setCurrentStep(0);

        if (BigInt(lpTokenAllowance) < parseEther(lpAmount || "0")) {
          // Batch approve + lock
          const lpCalls = prepareLPBatchCalls(
            pairAddress,
            fundsManagerAddress,
            parseEther(lpAmount).toString(),
            PAIR_ABI,
            FUNDS_MANAGER_ABI
          );
          const result = await sendCalls({ calls: lpCalls });

          // Wait for batch transaction confirmation
          if (result) {
            await waitForTransactionReceipt(wagmiConfig, {
              hash: result,
              confirmations: 1,
            });
          }
        } else {
          // Only lock
          const lockHash = await lockLPTokens(
            fundsManagerAddress,
            parseEther(lpAmount).toString(),
            userAddress,
            FUNDS_MANAGER_ABI,
            wagmiConfig
          );
          await waitForTransactionReceipt(wagmiConfig, { hash: lockHash.hash });
        }
      }

      // Refresh balances AFTER all transactions are confirmed
      await loadBalances();
      await loadAllowances();

      resetForm();
      onClose();
    } catch (error) {
      setError(formatLiquidityError(error));
    } finally {
      setIsLoading(false);
      setCurrentStep(0);
      setTransactionSteps([]);
    }
  };

  const getTokenInfo = (tokenAddress) => {
    if (tokenAddress === WMON_ADDRESS) {
      return {
        symbol: useWMON ? "WMON" : "MON",
        name: useWMON ? "Wrapped Monad" : "Monad",
      };
    }
    if (pairsData) {
      for (const pair of pairsData) {
        if (pair.token0.id.toLowerCase() === tokenAddress.toLowerCase()) {
          return { symbol: pair.token0.symbol, name: pair.token0.name };
        }
        if (pair.token1.id.toLowerCase() === tokenAddress.toLowerCase()) {
          return { symbol: pair.token1.symbol, name: pair.token1.name };
        }
      }
    }
    return selectedToken || { symbol: "TOKEN", name: "Token" };
  };

  const tokenAInfo = getTokenInfo(tokenA);
  const tokenBInfo = getTokenInfo(tokenB);

  if (!isOpen) return null;

  return (
    <div className={`liquidity-modal-overlay ${theme}`} onClick={onClose}>
      <div
        className="liquidity-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="liquidity-modal-header">
          <h2>Liquidity Management</h2>
          <button className="close-button" onClick={onClose}>
            x
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="tab-navigation">
          <button
            className={
              activeTab === "provide" ? "tab-button active" : "tab-button"
            }
            onClick={() => setActiveTab("provide")}
          >
            Provide Liquidity
          </button>
          <button
            className={
              activeTab === "lock" ? "tab-button active" : "tab-button"
            }
            onClick={() => setActiveTab("lock")}
          >
            Lock LP Tokens
          </button>
        </div>

        <div className="liquidity-form">
          {activeTab === "provide" && (
            <>
              {/* Mode Selection */}
              <div className="mode-selection">
                <div className="mode-buttons">
                  <button
                    className={
                      liquidityMode === "addOnly"
                        ? "mode-button active"
                        : "mode-button"
                    }
                    onClick={() => setLiquidityMode("addOnly")}
                  >
                    Provide Liquidity Only
                  </button>
                  <button
                    className={
                      liquidityMode === "addAndLock"
                        ? "mode-button active"
                        : "mode-button"
                    }
                    onClick={() => setLiquidityMode("addAndLock")}
                  >
                    Provide & Lock to NFT
                  </button>
                </div>
              </div>

              {/* Token Type Toggle */}
              {tokenA === WMON_ADDRESS && (
                <div className="token-type-toggle">
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={useWMON}
                      onChange={(e) => setUseWMON(e.target.checked)}
                    />
                    Use WMON instead of MON
                  </label>
                </div>
              )}

              {/* Token A Input */}
              <div className="token-input-group">
                <div className="token-input-header">
                  <span className="input-label">Token A</span>
                  <span className="balance-info">
                    Balance:{" "}
                    {formatEther(BigInt(tokenABalance || "0")).slice(0, 8)}
                    <button
                      className="max-button"
                      onClick={() => setMaxBalance("amountA")}
                    >
                      MAX
                    </button>
                  </span>
                </div>
                <div className="token-input-container">
                  <input
                    type="number"
                    placeholder="0.0"
                    value={amountA}
                    onChange={(e) =>
                      handleAmountChange("amountA", e.target.value)
                    }
                    className="amount-input"
                  />
                  <div className="token-selector">
                    <span className="token-symbol">{tokenAInfo.symbol}</span>
                  </div>
                </div>
              </div>

              {/* Token B Input */}
              <div className="token-input-group">
                <div className="token-input-header">
                  <span className="input-label">Token B</span>
                  <span className="balance-info">
                    Balance:{" "}
                    {formatEther(BigInt(tokenBBalance || "0")).slice(0, 8)}
                    <button
                      className="max-button"
                      onClick={() => setMaxBalance("amountB")}
                    >
                      MAX
                    </button>
                  </span>
                </div>
                <div className="token-input-container">
                  <input
                    type="number"
                    placeholder="0.0"
                    value={amountB}
                    onChange={(e) =>
                      handleAmountChange("amountB", e.target.value)
                    }
                    className="amount-input"
                  />
                  <div className="token-selector">
                    <span className="token-symbol">{tokenBInfo.symbol}</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "lock" && (
            <>
              {/* LP Token Input */}
              <div className="token-input-group">
                <div className="token-input-header">
                  <span className="input-label">LP Tokens to Lock</span>
                  <span className="balance-info">
                    Balance:{" "}
                    {formatEther(BigInt(lpTokenBalance || "0")).slice(0, 8)}
                    <button
                      className="max-button"
                      onClick={() => setMaxBalance("lpAmount")}
                    >
                      MAX
                    </button>
                  </span>
                </div>
                <div className="token-input-container">
                  <input
                    type="number"
                    placeholder="0.0"
                    value={lpAmount}
                    onChange={(e) => setLpAmount(e.target.value)}
                    className="amount-input"
                  />
                  <div className="token-selector">
                    <span className="token-symbol">LP</span>
                  </div>
                </div>
              </div>

              {/* Minimum LP Requirement */}
              <div className="requirement-info">
                <div
                  className={
                    hasMinimumLP
                      ? "requirement-item success"
                      : "requirement-item error"
                  }
                >
                  <span>Minimum LP Requirement (1%): </span>
                  <span>{hasMinimumLP ? "✓ Met" : "✗ Not Met"}</span>
                </div>
              </div>
            </>
          )}

          {/* Value Information */}
          {((activeTab === "provide" && amountA && amountB) ||
            (activeTab === "lock" && lpAmount)) && (
            <div className="value-info">
              {activeTab === "provide" && (
                <>
                  <div className="info-row">
                    <span>Total Value (USD)</span>
                    <span>${totalValueUSD.toFixed(2)}</span>
                  </div>
                  <div className="info-row">
                    <span>Total Value (MON)</span>
                    <span>{totalValueMON.toFixed(6)} MON</span>
                  </div>
                </>
              )}
              <div className="info-row">
                <span>Slippage Tolerance</span>
                <div className="slippage-controls">
                  <button
                    className={slippage === 0.1 ? "active" : ""}
                    onClick={() => setSlippage(0.1)}
                  >
                    0.1%
                  </button>
                  <button
                    className={slippage === 0.5 ? "active" : ""}
                    onClick={() => setSlippage(0.5)}
                  >
                    0.5%
                  </button>
                  <button
                    className={slippage === 1 ? "active" : ""}
                    onClick={() => setSlippage(1)}
                  >
                    1%
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Steps Preview */}
          {!isLoading && prepareTransactionSteps().length > 0 && (
            <div className="steps-preview">
              <h4>Transaction Steps ({prepareTransactionSteps().length})</h4>
              {prepareTransactionSteps().map((step, index) => (
                <div key={index} className="step-preview">
                  <span className="step-number">{index + 1}</span>
                  <div className="step-info">
                    <div className="step-title">{step}</div>
                    <div className="step-description">
                      {getStepDescription(step)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Transaction Steps */}
          {isLoading && transactionSteps.length > 0 && (
            <div className="transaction-steps">
              <h4>Transaction Progress</h4>
              {transactionSteps.map((step, index) => (
                <div
                  key={index}
                  className={`step-item ${
                    index < currentStep
                      ? "completed"
                      : index === currentStep
                      ? "active"
                      : "pending"
                  }`}
                >
                  <span className="step-number">{index + 1}</span>
                  <span className="step-text">{step}</span>
                  {index < currentStep && (
                    <span className="step-status">✓</span>
                  )}
                  {index === currentStep && (
                    <span className="step-status">⏳</span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Error Message */}
          {error && <div className="error-message">{error}</div>}

          {/* Action Button */}
          <div className="action-buttons">
            <button
              className="primary-button"
              onClick={executeTransaction}
              disabled={
                isLoading ||
                !userAddress ||
                !fundsManagerAddress ||
                (activeTab === "provide" && (!amountA || !amountB)) ||
                (activeTab === "lock" && (!lpAmount || !hasMinimumLP))
              }
            >
              {isLoading
                ? `Step ${currentStep + 1}/${transactionSteps.length}...`
                : activeTab === "provide"
                ? "Provide Liquidity & Lock to NFT"
                : "Lock LP Tokens to NFT"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiquidityModal;
