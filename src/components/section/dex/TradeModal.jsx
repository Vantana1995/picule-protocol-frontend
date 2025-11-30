import { useState, useEffect, useCallback } from "react";
import { useAccount, useSendCalls, useConfig } from "wagmi";
import { parseEther, formatEther, encodeFunctionData } from "viem";
import { waitForTransactionReceipt } from "wagmi/actions";
import {
  getAmountsOut,
  getAmountsIn,
  checkTokenAllowance,
  getTokenBalance,
  formatSwapError,
  calculatePriceImpact,
  getPairInfo,
  ROUTER_ADDRESS,
  WMON_ADDRESS,
  getTradeDirection,
  calculateSlippage,
} from "../../purchase/dexTrading.js";
import { ROUTER_ABI } from "../../blockchain/abis/router.js";
import { ERC20_ABI } from "../../blockchain/abis/erc20.js";
import { useTheme } from "../../ui/ThemeContent.jsx";
import "./style/tradeModal.css";

const TradeModal = ({ isOpen, onClose, selectedToken, pairsData }) => {
  const { address: userAddress } = useAccount();
  const { sendCalls } = useSendCalls();
  const config = useConfig();
  const { theme } = useTheme();

  const [topToken, setTopToken] = useState(WMON_ADDRESS);
  const [bottomToken, setBottomToken] = useState(selectedToken?.id || "");
  const [topAmount, setTopAmount] = useState("");
  const [bottomAmount, setBottomAmount] = useState("");
  const [focusedField, setFocusedField] = useState("top");

  const [slippage, setSlippage] = useState(0.5);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [priceImpact, setPriceImpact] = useState(0);
  const [needsApproval, setNeedsApproval] = useState(false);

  const [topBalance, setTopBalance] = useState("0");
  const [bottomBalance, setBottomBalance] = useState("0");
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState(null);

  const createDeadline = () => {
    return Math.floor(Date.now() / 1000) + 1200;
  };

  useEffect(() => {
    if (selectedToken && isOpen) {
      setBottomToken(selectedToken.id);
      setTopToken(WMON_ADDRESS);
      setTopAmount("");
      setBottomAmount("");
      setError("");
      setPriceImpact(0);
    }
  }, [selectedToken, isOpen]);

  const loadBalances = useCallback(
    async (retryCount = 0) => {
      if (!userAddress) return;

      setBalanceLoading(true);
      setBalanceError(null);

      try {
        const [topBal, bottomBal] = await Promise.all([
          getTokenBalance(topToken, userAddress, ERC20_ABI),
          getTokenBalance(bottomToken, userAddress, ERC20_ABI),
        ]);

        setTopBalance(topBal);
        setBottomBalance(bottomBal);
      } catch (error) {
        console.error("Error loading balances:", error);

        // Retry logic with exponential backoff (max 3 attempts)
        if (retryCount < 2) {
          const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s
          setTimeout(() => {
            loadBalances(retryCount + 1);
          }, delay);
        } else {
          setBalanceError("Failed to load balances. Please refresh.");
        }
      } finally {
        setBalanceLoading(false);
      }
    },
    [userAddress, topToken, bottomToken]
  );

  useEffect(() => {
    if (isOpen) {
      loadBalances();
    }
  }, [isOpen, loadBalances]);

  const calculatePrices = useCallback(async () => {
    if (!topAmount && !bottomAmount) {
      setPriceImpact(0);
      return;
    }
    if (!topToken || !bottomToken) return;

    try {
      const path = [topToken, bottomToken];

      if (focusedField === "top" && topAmount) {
        const amountIn = parseEther(topAmount).toString();
        const amounts = await getAmountsOut(amountIn, path, ROUTER_ABI);
        const expectedOut = formatEther(BigInt(amounts[1]));
        setBottomAmount(expectedOut);

        if (pairsData) {
          const impact = calculatePriceImpact(
            amountIn,
            amounts[1],
            pairsData,
            topToken,
            bottomToken
          );
          setPriceImpact(impact);
        }
      } else if (focusedField === "bottom" && bottomAmount) {
        const amountOut = parseEther(bottomAmount).toString();
        const amounts = await getAmountsIn(amountOut, path, ROUTER_ABI);
        const requiredIn = formatEther(BigInt(amounts[0]));
        setTopAmount(requiredIn);

        if (pairsData) {
          const impact = calculatePriceImpact(
            amounts[0],
            amountOut,
            pairsData,
            topToken,
            bottomToken
          );
          setPriceImpact(impact);
        }
      }
    } catch (error) {
      console.error("Error calculating prices:", error);
      setError("Unable to fetch price data");
    }
  }, [topAmount, bottomAmount, topToken, bottomToken, focusedField, pairsData]);

  useEffect(() => {
    // ✅ OPTIMIZED: Increased debounce from 500ms to 1500ms (1.5s)
    // Reduces RPC calls by 3x while user is typing
    const timer = setTimeout(() => {
      calculatePrices();
    }, 1500);

    return () => clearTimeout(timer);
  }, [calculatePrices]);

  const switchTokens = () => {
    const tempToken = topToken;
    const tempAmount = topAmount;

    setTopToken(bottomToken);
    setBottomToken(tempToken);
    setTopAmount(bottomAmount);
    setBottomAmount(tempAmount);

    // Don't manually swap balances - let useEffect reload them
    // The loadBalances useEffect will automatically trigger when topToken/bottomToken change

    setFocusedField(focusedField === "top" ? "bottom" : "top");
  };

  const handleAmountChange = (field, value) => {
    setFocusedField(field);

    if (field === "top") {
      setTopAmount(value);
      if (!value) setBottomAmount("");
    } else {
      setBottomAmount(value);
      if (!value) setTopAmount("");
    }

    setError("");
  };

  const setMaxBalance = (field) => {
    const balance = field === "top" ? topBalance : bottomBalance;
    const formatted = formatEther(BigInt(balance));
    handleAmountChange(field, formatted);
  };

  const checkApprovalNeeded = useCallback(async () => {
    if (!userAddress || !topAmount || topToken === WMON_ADDRESS) {
      setNeedsApproval(false);
      return;
    }

    try {
      const amountIn = parseEther(topAmount).toString();
      const allowance = await checkTokenAllowance(
        topToken,
        userAddress,
        ROUTER_ADDRESS,
        ERC20_ABI
      );
      setNeedsApproval(BigInt(allowance) < BigInt(amountIn));
    } catch (error) {
      console.error("Error checking approval:", error);
    }
  }, [topAmount, topToken, userAddress]);

  useEffect(() => {
    checkApprovalNeeded();
  }, [checkApprovalNeeded]);

  const handleSwap = async () => {
    if (!userAddress || (!topAmount && !bottomAmount)) return;

    setIsLoading(true);
    setError("");

    try {
      // ✅ FIXED: Prevent swapping token with itself
      if (topToken.toLowerCase() === bottomToken.toLowerCase()) {
        setError("Cannot swap a token with itself");
        setIsLoading(false);
        return;
      }

      // ✅ FIXED: Validate amounts are positive numbers
      const topAmountFloat = parseFloat(topAmount);
      const bottomAmountFloat = parseFloat(bottomAmount);

      if (topAmount && (isNaN(topAmountFloat) || topAmountFloat <= 0)) {
        setError("Invalid input amount");
        setIsLoading(false);
        return;
      }

      if (bottomAmount && (isNaN(bottomAmountFloat) || bottomAmountFloat <= 0)) {
        setError("Invalid output amount");
        setIsLoading(false);
        return;
      }

      // ✅ FIXED: Validate user has sufficient balance before swap
      const requiredAmount = topAmount ? parseEther(topAmount).toString() : "0";
      const userBalance = topToken === WMON_ADDRESS ? topBalance : topBalance;

      if (BigInt(requiredAmount) > BigInt(userBalance || "0")) {
        setError("Insufficient balance for this swap");
        setIsLoading(false);
        return;
      }

      const calls = [];

      if (needsApproval && topToken !== WMON_ADDRESS) {
        calls.push({
          to: topToken,
          data: encodeFunctionData({
            abi: ERC20_ABI,
            functionName: "approve",
            args: [ROUTER_ADDRESS, parseEther(topAmount)],
          }),
        });
      }

      const direction = getTradeDirection(topToken, bottomToken);
      const deadline = createDeadline();
      const path = [topToken, bottomToken];

      if (focusedField === "top" && topAmount) {
        // Exact input swap
        const amountIn = parseEther(topAmount).toString();
        const amounts = await getAmountsOut(amountIn, path, ROUTER_ABI);
        const amountOutMin = calculateSlippage(amounts[1], slippage);

        let swapCall = {
          to: ROUTER_ADDRESS,
        };

        switch (direction) {
          case "ETH_TO_TOKEN":
            swapCall = {
              ...swapCall,
              value: BigInt(amountIn),
              data: encodeFunctionData({
                abi: ROUTER_ABI,
                functionName: "swapExactETHForTokens",
                args: [amountOutMin, path, userAddress, deadline],
              }),
            };
            break;

          case "TOKEN_TO_ETH":
            swapCall = {
              ...swapCall,
              data: encodeFunctionData({
                abi: ROUTER_ABI,
                functionName: "swapExactTokensForETH",
                args: [amountIn, amountOutMin, path, userAddress, deadline],
              }),
            };
            break;

          case "TOKEN_TO_TOKEN":
            swapCall = {
              ...swapCall,
              data: encodeFunctionData({
                abi: ROUTER_ABI,
                functionName: "swapExactTokensForTokens",
                args: [amountIn, amountOutMin, path, userAddress, deadline],
              }),
            };
            break;
        }

        calls.push(swapCall);
      } else if (focusedField === "bottom" && bottomAmount) {
        // Exact output swap
        const amountOut = parseEther(bottomAmount).toString();
        const amounts = await getAmountsIn(amountOut, path, ROUTER_ABI);
        const amountInMax = calculateSlippage(amounts[0], -slippage);

        let swapCall = {
          to: ROUTER_ADDRESS,
        };

        switch (direction) {
          case "ETH_TO_TOKEN":
            swapCall = {
              ...swapCall,
              value: amountInMax,
              data: encodeFunctionData({
                abi: ROUTER_ABI,
                functionName: "swapETHForExactTokens",
                args: [amountOut, path, userAddress, deadline],
              }),
            };
            break;

          case "TOKEN_TO_ETH":
            swapCall = {
              ...swapCall,
              data: encodeFunctionData({
                abi: ROUTER_ABI,
                functionName: "swapTokensForExactETH",
                args: [amountOut, amountInMax, path, userAddress, deadline],
              }),
            };
            break;

          case "TOKEN_TO_TOKEN":
            swapCall = {
              ...swapCall,
              data: encodeFunctionData({
                abi: ROUTER_ABI,
                functionName: "swapTokensForExactTokens",
                args: [amountOut, amountInMax, path, userAddress, deadline],
              }),
            };
            break;
        }

        calls.push(swapCall);
      }

      const result = await sendCalls({ calls });

      // Wait for transaction to be mined before refreshing balances
      if (result) {
        try {
          await waitForTransactionReceipt(config, {
            hash: result,
            confirmations: 1,
          });

          // Only refresh balances after transaction is confirmed
          await loadBalances();
        } catch (txError) {
          console.error("Transaction confirmation error:", txError);
          // Still refresh balances even if confirmation tracking fails
          await loadBalances();
        }
      }

      setTopAmount("");
      setBottomAmount("");
      setPriceImpact(0);
      onClose();
    } catch (error) {
      setError(formatSwapError(error));
    } finally {
      setIsLoading(false);
    }
  };

  const getTokenInfo = (tokenAddress) => {
    if (tokenAddress === WMON_ADDRESS) {
      return { symbol: "MON", name: "Monad" };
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

  const topTokenInfo = getTokenInfo(topToken);
  const bottomTokenInfo = getTokenInfo(bottomToken);

  const getCurrentPrice = () => {
    if (!pairsData) return null;

    const pair = getPairInfo(pairsData, topToken, bottomToken);
    if (!pair) return null;

    const isToken0Top = pair.token0.id.toLowerCase() === topToken.toLowerCase();
    return isToken0Top
      ? parseFloat(pair.token1Price)
      : parseFloat(pair.token0Price);
  };

  if (!isOpen) return null;

  return (
    <div className="trade-modal-overlay" onClick={onClose}>
      <div
        className={`trade-modal-content ${theme}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="trade-modal-header">
          <h2>Swap Tokens</h2>
          <button className="close-button" onClick={onClose}>
            x
          </button>
        </div>

        <div className="trade-form">
          {/* Top Token Field */}
          <div className="token-input-group">
            <div className="token-input-header">
              <span className="input-label">From</span>
              <span className="balance-info">
                {balanceLoading ? (
                  "Loading..."
                ) : balanceError ? (
                  <span className="balance-error" title={balanceError}>
                    Error
                  </span>
                ) : (
                  <>
                    Balance: {formatEther(BigInt(topBalance || "0")).slice(0, 8)}
                    <button
                      className="max-button"
                      onClick={() => setMaxBalance("top")}
                    >
                      MAX
                    </button>
                  </>
                )}
              </span>
            </div>
            <div className="token-input-container">
              <input
                type="number"
                placeholder="0.0"
                value={topAmount}
                onChange={(e) => handleAmountChange("top", e.target.value)}
                className="amount-input"
              />
              <div className="token-selector">
                <span className="token-symbol">{topTokenInfo.symbol}</span>
              </div>
            </div>
          </div>

          {/* Switch Button */}
          <div className="switch-container">
            <button className="switch-button" onClick={switchTokens}>
              ⇅
            </button>
          </div>

          {/* Bottom Token Field */}
          <div className="token-input-group">
            <div className="token-input-header">
              <span className="input-label">To</span>
              <span className="balance-info">
                {balanceLoading ? (
                  "Loading..."
                ) : balanceError ? (
                  <span className="balance-error" title={balanceError}>
                    Error
                  </span>
                ) : (
                  <>
                    Balance: {formatEther(BigInt(bottomBalance || "0")).slice(0, 8)}
                    <button
                      className="max-button"
                      onClick={() => setMaxBalance("bottom")}
                    >
                      MAX
                    </button>
                  </>
                )}
              </span>
            </div>
            <div className="token-input-container">
              <input
                type="number"
                placeholder="0.0"
                value={bottomAmount}
                onChange={(e) => handleAmountChange("bottom", e.target.value)}
                className="amount-input"
              />
              <div className="token-selector">
                <span className="token-symbol">{bottomTokenInfo.symbol}</span>
              </div>
            </div>
          </div>

          {/* Trade Info */}
          {(topAmount || bottomAmount) && (
            <div className="trade-info">
              <div className="info-row">
                <span>Current Price</span>
                <span>
                  1 {topTokenInfo.symbol} = {getCurrentPrice()?.toFixed(6)}{" "}
                  {bottomTokenInfo.symbol}
                </span>
              </div>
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
                  <input
                    type="number"
                    step="0.1"
                    value={slippage}
                    onChange={(e) => {
                      // ✅ FIXED: Validate slippage bounds (0-50%)
                      const value = parseFloat(e.target.value) || 0;
                      if (value < 0) {
                        setSlippage(0);
                      } else if (value > 50) {
                        setSlippage(50);
                      } else {
                        setSlippage(value);
                      }
                    }}
                    className="custom-slippage"
                    placeholder="Custom"
                    min="0"
                    max="50"
                  />
                </div>
              </div>
              {priceImpact > 0 && (
                <div className="info-row">
                  <span>Price Impact</span>
                  <span className={priceImpact > 5 ? "high-impact" : ""}>
                    {priceImpact.toFixed(2)}%
                  </span>
                </div>
              )}
              {(() => {
                const pair = getPairInfo(pairsData, topToken, bottomToken);
                return pair ? (
                  <div className="info-row">
                    <span>Pool TVL</span>
                    <span>${parseFloat(pair.reserveUSD).toLocaleString()}</span>
                  </div>
                ) : null;
              })()}
            </div>
          )}

          {/* Error Message */}
          {error && <div className="error-message">{error}</div>}

          {/* Action Button */}
          <div className="action-buttons">
            <button
              className="swap-button"
              onClick={handleSwap}
              disabled={
                isLoading ||
                (!topAmount && !bottomAmount) ||
                !userAddress ||
                priceImpact > 15
              }
            >
              {isLoading
                ? "Processing..."
                : priceImpact > 15
                ? "Price Impact Too High"
                : needsApproval
                ? "Approve & Swap"
                : "Swap"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TradeModal;
