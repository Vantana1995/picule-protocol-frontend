import { writeContract } from "wagmi/actions";
import { getWeb3Instance } from "../../config/rpc";

export const ROUTER_ADDRESS = "0x188a593833e0fb9948ada6b2bda589a35b3fa0ae";
export const WMON_ADDRESS = "0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9";

// Use unified Web3 instance from config
const web3 = getWeb3Instance();

const createDeadline = () => {
  return Math.floor(Date.now() / 1000) + 1200;
};

export const getTradeDirection = (tokenA, tokenB) => {
  const isTokenAETH = tokenA.toLowerCase() === WMON_ADDRESS.toLowerCase();
  const isTokenBETH = tokenB.toLowerCase() === WMON_ADDRESS.toLowerCase();

  if (isTokenAETH && !isTokenBETH) return "ETH_TO_TOKEN";
  if (!isTokenAETH && isTokenBETH) return "TOKEN_TO_ETH";
  if (!isTokenAETH && !isTokenBETH) return "TOKEN_TO_TOKEN";

  throw new Error("Invalid token pair");
};

export const calculateSlippage = (amount, slippagePercent) => {
  // ✅ FIXED: Use Math.round instead of Math.floor to prevent precision loss
  // Example: slippagePercent = 0.5 → (100 - 0.5) * 100 = 9950
  // Math.floor(9950) = 9950 ✓
  // But for values like 0.3 → 9970, Math.floor could truncate incorrectly
  const slippageMultiplier = BigInt(Math.round((100 - slippagePercent) * 100));
  return (BigInt(amount) * slippageMultiplier) / BigInt(10000);
};

export const getAmountsOut = async (amountIn, path, routerABI) => {
  console.log("=== getAmountsOut Debug Info ===");
  console.log("Input parameters:");
  console.log("- amountIn:", amountIn);
  console.log("- amountIn type:", typeof amountIn);
  console.log("- path:", path);
  console.log("- path length:", path ? path.length : "N/A");
  console.log("- routerABI provided:", !!routerABI);
  console.log("- routerABI length:", routerABI ? routerABI.length : "N/A");
  console.log("- ROUTER_ADDRESS:", ROUTER_ADDRESS);

  try {
    // Проверяем входные параметры
    if (!amountIn || amountIn === "0") {
      console.warn("Warning: amountIn is zero or empty");
    }

    if (!path || path.length < 2) {
      console.error("Invalid path - must contain at least 2 addresses");
      console.error("Current path:", path);
      throw new Error("Path must contain at least 2 token addresses");
    }

    // Проверяем валидность адресов в path
    console.log("Validating path addresses:");
    for (let i = 0; i < path.length; i++) {
      const isValid = web3.utils.isAddress(path[i]);
      console.log(
        `- path[${i}] (${path[i]}): ${isValid ? "valid" : "INVALID"}`
      );
      if (!isValid) {
        throw new Error(`Invalid address at path[${i}]: ${path[i]}`);
      }
    }

    // Проверяем ROUTER_ADDRESS
    if (!ROUTER_ADDRESS) {
      console.error("ROUTER_ADDRESS is not defined");
      throw new Error("ROUTER_ADDRESS is not defined");
    }

    const isValidRouter = web3.utils.isAddress(ROUTER_ADDRESS);
    console.log("Router address validation:", isValidRouter);
    if (!isValidRouter) {
      console.error("Invalid ROUTER_ADDRESS format:", ROUTER_ADDRESS);
      throw new Error("Invalid ROUTER_ADDRESS format");
    }

    // Проверяем ABI
    if (!routerABI) {
      console.error("Router ABI is missing");
      throw new Error("Router ABI is required");
    }

    console.log("Creating router contract instance...");
    const contract = new web3.eth.Contract(routerABI, ROUTER_ADDRESS);
    console.log("Router contract instance created successfully");

    // Проверяем наличие метода getAmountsOut
    if (!contract.methods.getAmountsOut) {
      console.error("getAmountsOut method not found in router ABI");
      console.log("Available methods:", Object.keys(contract.methods));
      throw new Error("getAmountsOut method not found in contract ABI");
    }

    console.log("Calling getAmountsOut method...");
    console.log("Contract call parameters:");
    console.log("- Router address:", ROUTER_ADDRESS);
    console.log("- Amount in:", amountIn);
    console.log("- Path:", path);

    // Проверяем состояние сети перед вызовом
    try {
      const blockNumber = await web3.eth.getBlockNumber();
      console.log("Current block number:", blockNumber);
    } catch (networkError) {
      console.error("Network connectivity issue:", networkError.message);
    }

    const amounts = await contract.methods.getAmountsOut(amountIn, path).call();

    console.log("=== getAmountsOut Success ===");
    console.log("Raw result:", amounts);
    console.log("Result type:", typeof amounts);
    console.log("Result length:", amounts.length);

    // Форматируем результат для лучшего понимания
    if (Array.isArray(amounts)) {
      console.log("Amounts breakdown:");
      amounts.forEach((amount, index) => {
        console.log(`- amounts[${index}]: ${amount} (${typeof amount})`);
        if (index < path.length) {
          console.log(`  Token: ${path[index]}`);
        }
      });
    }

    return amounts;
  } catch (error) {
    console.error("=== getAmountsOut Error ===");
    console.error("Error type:", error.constructor.name);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    // Дополнительная информация об ошибке
    if (error.code) {
      console.error("Error code:", error.code);
    }

    if (error.data) {
      console.error("Error data:", error.data);
    }

    if (error.reason) {
      console.error("Error reason:", error.reason);
    }

    // Проверяем возможные причины ошибки
    console.log("=== Troubleshooting Info ===");

    // Проверяем ликвидность пути
    if (path && path.length >= 2) {
      console.log("Checking if trading pair exists...");
      console.log(`Pair: ${path[0]} -> ${path[path.length - 1]}`);
    }

    // Проверяем размер amountIn
    try {
      const amountBN = web3.utils.toBN(amountIn);
      console.log("Amount in BN:", amountBN.toString());
      if (amountBN.isZero()) {
        console.log("Issue: Amount is zero");
      }
    } catch (bnError) {
      console.error(
        "Could not convert amountIn to BigNumber:",
        bnError.message
      );
    }

    // Проверяем состояние web3
    try {
      const isConnected = await web3.eth.net.isListening();
      console.log("Web3 connection status:", isConnected);

      const networkId = await web3.eth.net.getId();
      console.log("Network ID:", networkId);
    } catch (web3Error) {
      console.error("Web3 connection error:", web3Error.message);
    }

    console.error("=== End Error Debug ===");
    throw error;
  }
};

export const getAmountsIn = async (amountOut, path, routerABI) => {
  try {
    const contract = new web3.eth.Contract(routerABI, ROUTER_ADDRESS);
    const amounts = await contract.methods.getAmountsIn(amountOut, path).call();
    return amounts;
  } catch (error) {
    console.error("Error getting amounts in:", error);
    throw error;
  }
};

export const calculatePriceImpact = (
  amountIn,
  amountOut,
  pairsData,
  tokenA,
  tokenB
) => {
  try {
    const pair = pairsData?.find((pair) => {
      const token0Lower = pair.token0.id.toLowerCase();
      const token1Lower = pair.token1.id.toLowerCase();
      const tokenALower = tokenA.toLowerCase();
      const tokenBLower = tokenB.toLowerCase();

      return (
        (token0Lower === tokenALower && token1Lower === tokenBLower) ||
        (token0Lower === tokenBLower && token1Lower === tokenALower)
      );
    });

    if (!pair) {
      console.warn("Pair not found in data, using fallback calculation");
      return 0;
    }

    const isToken0A = pair.token0.id.toLowerCase() === tokenA.toLowerCase();
    const reserve0 = parseFloat(pair.reserve0);
    const reserve1 = parseFloat(pair.reserve1);

    const reserveIn = isToken0A ? reserve0 : reserve1;
    const reserveOut = isToken0A ? reserve1 : reserve0;

    // ✅ FIXED: Validate reserves are not zero
    if (reserveIn <= 0 || reserveOut <= 0) {
      console.warn("Invalid reserves - cannot calculate price impact");
      return 0;
    }

    const currentPrice = reserveOut / reserveIn;

    const amountInFloat = parseFloat(amountIn) / Math.pow(10, 18);
    const amountOutFloat = parseFloat(amountOut) / Math.pow(10, 18);

    // ✅ FIXED: Validate amounts are positive
    if (amountInFloat <= 0 || amountOutFloat <= 0) {
      console.warn("Invalid amounts - cannot calculate price impact");
      return 0;
    }

    const newReserveIn = reserveIn + amountInFloat;
    const newReserveOut = reserveOut - amountOutFloat;

    // ✅ FIXED: Validate new reserves are positive
    if (newReserveIn <= 0 || newReserveOut <= 0) {
      console.warn("Trade would drain liquidity - cannot calculate price impact");
      return 100; // Return 100% impact if trade would break the pool
    }

    const newPrice = newReserveOut / newReserveIn;

    // ✅ FIXED: Validate current price is not zero before division
    if (currentPrice === 0) {
      console.warn("Current price is zero - cannot calculate price impact");
      return 0;
    }

    const priceImpact =
      Math.abs((currentPrice - newPrice) / currentPrice) * 100;

    // ✅ FIXED: Cap price impact at 100% maximum (prevent infinity values)
    return Math.min(priceImpact, 100);
  } catch (error) {
    console.error("Error calculating price impact:", error);
    return 0;
  }
};

export const getPairInfo = (pairsData, tokenA, tokenB) => {
  return pairsData?.find((pair) => {
    const token0Lower = pair.token0.id.toLowerCase();
    const token1Lower = pair.token1.id.toLowerCase();
    const tokenALower = tokenA.toLowerCase();
    const tokenBLower = tokenB.toLowerCase();

    return (
      (token0Lower === tokenALower && token1Lower === tokenBLower) ||
      (token0Lower === tokenBLower && token1Lower === tokenALower)
    );
  });
};

export const executeSwapExactInput = async (
  tokenA,
  tokenB,
  amountIn,
  slippagePercent,
  userAddress,
  routerABI,
  wagmiConfig
) => {
  try {
    const direction = getTradeDirection(tokenA, tokenB);
    const deadline = createDeadline();
    const path = [tokenA, tokenB];

    const amounts = await getAmountsOut(amountIn, path, routerABI);
    const amountOutMin = calculateSlippage(amounts[1], slippagePercent);

    let txConfig = {
      address: ROUTER_ADDRESS,
      abi: routerABI,
      account: userAddress,
    };

    switch (direction) {
      case "ETH_TO_TOKEN":
        txConfig = {
          ...txConfig,
          functionName: "swapExactETHForTokens",
          args: [amountOutMin, path, userAddress, deadline],
          value: BigInt(amountIn),
        };
        break;

      case "TOKEN_TO_ETH":
        txConfig = {
          ...txConfig,
          functionName: "swapExactTokensForETH",
          args: [amountIn, amountOutMin, path, userAddress, deadline],
        };
        break;

      case "TOKEN_TO_TOKEN":
        txConfig = {
          ...txConfig,
          functionName: "swapExactTokensForTokens",
          args: [amountIn, amountOutMin, path, userAddress, deadline],
        };
        break;

      default:
        throw new Error("Invalid trade direction");
    }

    const hash = await writeContract(wagmiConfig, txConfig);
    return {
      success: true,
      hash,
      expectedOutput: amounts[1],
      minimumOutput: amountOutMin,
    };
  } catch (error) {
    console.error("Swap execution error:", error);
    throw error;
  }
};

export const executeSwapExactOutput = async (
  tokenA,
  tokenB,
  amountOut,
  slippagePercent,
  userAddress,
  routerABI,
  wagmiConfig
) => {
  try {
    const direction = getTradeDirection(tokenA, tokenB);
    const deadline = createDeadline();
    const path = [tokenA, tokenB];

    const amounts = await getAmountsIn(amountOut, path, routerABI);
    const amountInMax = calculateSlippage(amounts[0], -slippagePercent);

    let txConfig = {
      address: ROUTER_ADDRESS,
      abi: routerABI,
      account: userAddress,
    };

    switch (direction) {
      case "ETH_TO_TOKEN":
        txConfig = {
          ...txConfig,
          functionName: "swapETHForExactTokens",
          args: [amountOut, path, userAddress, deadline],
          value: amountInMax,
        };
        break;

      case "TOKEN_TO_ETH":
        txConfig = {
          ...txConfig,
          functionName: "swapTokensForExactETH",
          args: [amountOut, amountInMax, path, userAddress, deadline],
        };
        break;

      case "TOKEN_TO_TOKEN":
        txConfig = {
          ...txConfig,
          functionName: "swapTokensForExactTokens",
          args: [amountOut, amountInMax, path, userAddress, deadline],
        };
        break;

      default:
        throw new Error("Invalid trade direction");
    }

    const hash = await writeContract(wagmiConfig, txConfig);
    return {
      success: true,
      hash,
      requiredInput: amounts[0],
      maximumInput: amountInMax,
    };
  } catch (error) {
    console.error("Swap execution error:", error);
    throw error;
  }
};

export const checkAndApproveToken = async (
  tokenAddress,
  spenderAddress,
  amount,
  userAddress,
  erc20ABI,
  wagmiConfig
) => {
  try {
    const contract = new web3.eth.Contract(erc20ABI, tokenAddress);
    const currentAllowance = await contract.methods
      .allowance(userAddress, spenderAddress)
      .call();

    if (BigInt(currentAllowance) >= BigInt(amount)) {
      return { approved: true, hash: null };
    }

    const hash = await writeContract(wagmiConfig, {
      address: tokenAddress,
      abi: erc20ABI,
      functionName: "approve",
      args: [spenderAddress, amount],
      account: userAddress,
    });

    return { approved: false, hash };
  } catch (error) {
    console.error("Approve error:", error);
    throw error;
  }
};

export const checkTokenAllowance = async (
  tokenAddress,
  ownerAddress,
  spenderAddress,
  erc20ABI
) => {
  try {
    const contract = new web3.eth.Contract(erc20ABI, tokenAddress);
    const allowance = await contract.methods
      .allowance(ownerAddress, spenderAddress)
      .call();
    return allowance;
  } catch (error) {
    console.error("Error checking allowance:", error);
    return "0";
  }
};

export const getTokenBalance = async (tokenAddress, userAddress, erc20ABI) => {
  try {
    if (!tokenAddress || !userAddress) {
      return "0";
    }

    if (tokenAddress.toLowerCase() === WMON_ADDRESS.toLowerCase()) {
      const balance = await web3.eth.getBalance(userAddress);
      return balance;
    }

    if (!erc20ABI) {
      return "0";
    }

    const contract = new web3.eth.Contract(erc20ABI, tokenAddress);

    if (!contract.methods.balanceOf) {
      console.error("balanceOf method not found in contract ABI");
      return "0";
    }

    const balance = await contract.methods.balanceOf(userAddress).call();

    try {
      if (contract.methods.decimals) {
        const decimals = await contract.methods.decimals().call();
        const formattedBalance = balance / Math.pow(10, decimals);
        console.log("Formatted balance:", formattedBalance);
      }
    } catch (decimalsError) {
      console.log("Could not get decimals:", decimalsError.message);
    }

    console.log("=== getTokenBalance Success ===");
    return balance;
  } catch (error) {
    console.error("=== getTokenBalance Error ===");
    console.error("Error type:", error.constructor.name);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    if (error.code) {
      console.error("Error code:", error.code);
    }

    if (error.data) {
      console.error("Error data:", error.data);
    }

    try {
      const isConnected = await web3.eth.net.isListening();
      console.log("Web3 connection status:", isConnected);

      const networkId = await web3.eth.net.getId();
      console.log("Network ID:", networkId);

      const blockNumber = await web3.eth.getBlockNumber();
      console.log("Current block number:", blockNumber);
    } catch (web3Error) {
      console.error("Web3 connection error:", web3Error.message);
    }

    console.error("=== End Error Debug ===");
    return "0";
  }
};

export const formatSwapError = (error) => {
  if (error.message.includes("User denied")) {
    return "Transaction was rejected by user";
  } else if (error.message.includes("insufficient funds")) {
    return "Insufficient funds for transaction";
  } else if (error.message.includes("INSUFFICIENT_OUTPUT_AMOUNT")) {
    return "Insufficient output amount - try increasing slippage tolerance";
  } else if (error.message.includes("EXCESSIVE_INPUT_AMOUNT")) {
    return "Required input amount too high - try increasing slippage tolerance";
  } else if (error.message.includes("EXPIRED")) {
    return "Transaction deadline exceeded";
  } else {
    return `Swap failed: ${error.message}`;
  }
};
