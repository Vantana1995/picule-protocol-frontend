import { writeContract } from "wagmi/actions";
import { encodeFunctionData } from "viem";
import { getWeb3Instance } from "../../config/rpc";

export const ROUTER_ADDRESS = "0x188a593833e0fb9948ada6b2bda589a35b3fa0ae";
export const WMON_ADDRESS = "0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9";

// Use unified Web3 instance from config
const web3 = getWeb3Instance();

const createDeadline = () => {
  return Math.floor(Date.now() / 1000) + 1200;
};

export const calculateSlippage = (amount, slippagePercent) => {
  // ✅ FIXED: Use Math.round instead of Math.floor to prevent precision loss
  const slippageMultiplier = BigInt(Math.round((100 - slippagePercent) * 100));
  return (BigInt(amount) * slippageMultiplier) / BigInt(10000);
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

export const getFundsManagerAddress = (projectsData, tokenAddress) => {
  const project = projectsData?.find(
    (project) => project.token.id.toLowerCase() === tokenAddress.toLowerCase()
  );
  return project?.fundsManager?.id;
};

export const calculateLiquidityAmounts = (
  tokenAAmount,
  tokenBAmount,
  reserve0,
  reserve1,
  isTokenAFirst
) => {
  // ✅ FIXED: Validate reserves are not zero or negative
  const reserveAFloat = parseFloat(isTokenAFirst ? reserve0 : reserve1);
  const reserveBFloat = parseFloat(isTokenAFirst ? reserve1 : reserve0);

  if (reserveAFloat <= 0 || reserveBFloat <= 0 || isNaN(reserveAFloat) || isNaN(reserveBFloat)) {
    console.warn("Invalid reserves - cannot calculate liquidity amounts");
    return { tokenA: tokenAAmount || "0", tokenB: tokenBAmount || "0" };
  }

  if (tokenAAmount && !tokenBAmount) {
    const tokenAFloat = parseFloat(tokenAAmount);

    // ✅ FIXED: Validate input amount
    if (tokenAFloat <= 0 || isNaN(tokenAFloat)) {
      console.warn("Invalid token A amount");
      return { tokenA: "0", tokenB: "0" };
    }

    const calculatedB = (tokenAFloat * reserveBFloat) / reserveAFloat;

    // ✅ FIXED: Validate calculated result
    if (!isFinite(calculatedB) || calculatedB < 0) {
      console.warn("Invalid calculated token B amount");
      return { tokenA: tokenAAmount, tokenB: "0" };
    }

    return { tokenA: tokenAAmount, tokenB: calculatedB.toString() };
  } else if (tokenBAmount && !tokenAAmount) {
    const tokenBFloat = parseFloat(tokenBAmount);

    // ✅ FIXED: Validate input amount
    if (tokenBFloat <= 0 || isNaN(tokenBFloat)) {
      console.warn("Invalid token B amount");
      return { tokenA: "0", tokenB: "0" };
    }

    const calculatedA = (tokenBFloat * reserveAFloat) / reserveBFloat;

    // ✅ FIXED: Validate calculated result
    if (!isFinite(calculatedA) || calculatedA < 0) {
      console.warn("Invalid calculated token A amount");
      return { tokenA: "0", tokenB: tokenBAmount };
    }

    return { tokenA: calculatedA.toString(), tokenB: tokenBAmount };
  }

  return { tokenA: tokenAAmount || "0", tokenB: tokenBAmount || "0" };
};

export const calculateTotalValueUSD = (
  tokenAAmount,
  tokenBAmount,
  token0Price,
  token1Price,
  isTokenAFirst
) => {
  const priceA = isTokenAFirst
    ? parseFloat(token0Price)
    : parseFloat(token1Price);
  const priceB = isTokenAFirst
    ? parseFloat(token1Price)
    : parseFloat(token0Price);

  const valueA = parseFloat(tokenAAmount || 0) * priceA;
  const valueB = parseFloat(tokenBAmount || 0) * priceB;

  return valueA + valueB;
};

export const calculateValueInMON = (totalUSD, monPrice) => {
  return totalUSD / parseFloat(monPrice || 1);
};

export const checkMinimumLPRequirement = (userLPBalance, totalSupply) => {
  const userBalance = BigInt(userLPBalance);
  const supply = BigInt(totalSupply);

  // Validate total supply
  if (supply === 0n) {
    console.warn("Total supply is zero - cannot check minimum requirement");
    return false;
  }

  // ✅ FIXED: Use multiplication to avoid BigInt division truncation
  // Original bug: BigInt(99) / BigInt(100) = 0n (truncated!)
  // Fixed: userBalance * 100n >= supply
  // Equivalent to: userBalance >= supply / 100 (1% requirement)
  return (userBalance * 100n) >= supply;
};

export const getLPTokenBalance = (liquidityPositions, pairAddress) => {
  const position = liquidityPositions?.find((pos) =>
    pos.id.toLowerCase().includes(pairAddress.toLowerCase())
  );
  return position?.liquidityTokenBalance || "0";
};

export const addLiquidity = async (
  tokenA,
  tokenB,
  amountADesired,
  amountBDesired,
  slippagePercent,
  userAddress,
  routerABI,
  wagmiConfig
) => {
  try {
    const deadline = createDeadline();
    const amountAMin = calculateSlippage(amountADesired, slippagePercent);
    const amountBMin = calculateSlippage(amountBDesired, slippagePercent);

    const txConfig = {
      address: ROUTER_ADDRESS,
      abi: routerABI,
      functionName: "addLiquidity",
      args: [
        tokenA,
        tokenB,
        amountADesired,
        amountBDesired,
        amountAMin,
        amountBMin,
        userAddress,
        deadline,
      ],
      account: userAddress,
    };

    const hash = await writeContract(wagmiConfig, txConfig);
    return { success: true, hash };
  } catch (error) {
    console.error("Add liquidity error:", error);
    throw error;
  }
};

export const addLiquidityETH = async (
  token,
  amountTokenDesired,
  amountETH,
  slippagePercent,
  userAddress,
  routerABI,
  wagmiConfig
) => {
  try {
    const deadline = createDeadline();
    const amountTokenMin = calculateSlippage(
      amountTokenDesired,
      slippagePercent
    );
    const amountETHMin = calculateSlippage(amountETH, slippagePercent);

    const txConfig = {
      address: ROUTER_ADDRESS,
      abi: routerABI,
      functionName: "addLiquidityETH",
      args: [
        token,
        amountTokenDesired,
        amountTokenMin,
        amountETHMin,
        userAddress,
        deadline,
      ],
      value: BigInt(amountETH),
      account: userAddress,
    };

    const hash = await writeContract(wagmiConfig, txConfig);
    return { success: true, hash };
  } catch (error) {
    console.error("Add liquidity ETH error:", error);
    throw error;
  }
};

export const removeLiquidity = async (
  tokenA,
  tokenB,
  liquidity,
  slippagePercent,
  userAddress,
  routerABI,
  wagmiConfig
) => {
  try {
    const deadline = createDeadline();
    const amountAMin = calculateSlippage(liquidity, slippagePercent);
    const amountBMin = calculateSlippage(liquidity, slippagePercent);

    const txConfig = {
      address: ROUTER_ADDRESS,
      abi: routerABI,
      functionName: "removeLiquidity",
      args: [
        tokenA,
        tokenB,
        liquidity,
        amountAMin,
        amountBMin,
        userAddress,
        deadline,
      ],
      account: userAddress,
    };

    const hash = await writeContract(wagmiConfig, txConfig);
    return { success: true, hash };
  } catch (error) {
    console.error("Remove liquidity error:", error);
    throw error;
  }
};

export const removeLiquidityETH = async (
  token,
  liquidity,
  slippagePercent,
  userAddress,
  routerABI,
  wagmiConfig
) => {
  try {
    const deadline = createDeadline();
    const amountTokenMin = calculateSlippage(liquidity, slippagePercent);
    const amountETHMin = calculateSlippage(liquidity, slippagePercent);

    const txConfig = {
      address: ROUTER_ADDRESS,
      abi: routerABI,
      functionName: "removeLiquidityETH",
      args: [
        token,
        liquidity,
        amountTokenMin,
        amountETHMin,
        userAddress,
        deadline,
      ],
      account: userAddress,
    };

    const hash = await writeContract(wagmiConfig, txConfig);
    return { success: true, hash };
  } catch (error) {
    console.error("Remove liquidity ETH error:", error);
    throw error;
  }
};

export const lockLPTokens = async (
  fundsManagerAddress,
  amount,
  userAddress,
  fundsManagerABI,
  wagmiConfig
) => {
  try {
    const txConfig = {
      address: fundsManagerAddress,
      abi: fundsManagerABI,
      functionName: "lockLp",
      args: [amount],
      account: userAddress,
    };

    const hash = await writeContract(wagmiConfig, txConfig);
    return { success: true, hash };
  } catch (error) {
    console.error("Lock LP tokens error:", error);
    throw error;
  }
};

export const approveTokenForRouter = async (
  tokenAddress,
  amount,
  userAddress,
  erc20ABI,
  wagmiConfig
) => {
  try {
    const txConfig = {
      address: tokenAddress,
      abi: erc20ABI,
      functionName: "approve",
      args: [ROUTER_ADDRESS, amount],
      account: userAddress,
    };

    const hash = await writeContract(wagmiConfig, txConfig);
    return { success: true, hash };
  } catch (error) {
    console.error("Approve token error:", error);
    throw error;
  }
};

export const approveLPTokensForFundsManager = async (
  pairAddress,
  fundsManagerAddress,
  amount,
  userAddress,
  pairABI,
  wagmiConfig
) => {
  try {
    const txConfig = {
      address: pairAddress,
      abi: pairABI,
      functionName: "approve",
      args: [fundsManagerAddress, amount],
      account: userAddress,
    };

    const hash = await writeContract(wagmiConfig, txConfig);
    return { success: true, hash };
  } catch (error) {
    console.error("Approve LP tokens error:", error);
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

export const checkLPTokenAllowance = async (
  pairAddress,
  ownerAddress,
  spenderAddress,
  pairABI
) => {
  try {
    const contract = new web3.eth.Contract(pairABI, pairAddress);
    const allowance = await contract.methods
      .allowance(ownerAddress, spenderAddress)
      .call();
    return allowance;
  } catch (error) {
    console.error("Error checking LP allowance:", error);
    return "0";
  }
};

export const getTokenBalance = async (tokenAddress, userAddress, erc20ABI) => {
  try {
    if (tokenAddress.toLowerCase() === WMON_ADDRESS.toLowerCase()) {
      const balance = await web3.eth.getBalance(userAddress);
      return balance;
    }

    const contract = new web3.eth.Contract(erc20ABI, tokenAddress);
    const balance = await contract.methods.balanceOf(userAddress).call();
    return balance;
  } catch (error) {
    console.error("Error getting token balance:", error);
    return "0";
  }
};
export const lpBalance = async (pairAddress, userAddress, pairABI) => {
  const contract = new web3.eth.Contract(pairABI, pairAddress);
  const balance = await contract.methods.balanceOf(userAddress).call();
  return balance;
};

export const formatLiquidityError = (error) => {
  if (error.message.includes("User denied")) {
    return "Transaction was rejected by user";
  } else if (error.message.includes("insufficient funds")) {
    return "Insufficient funds for transaction";
  } else if (error.message.includes("INSUFFICIENT_A_AMOUNT")) {
    return "Insufficient amount A - try adjusting slippage";
  } else if (error.message.includes("INSUFFICIENT_B_AMOUNT")) {
    return "Insufficient amount B - try adjusting slippage";
  } else if (error.message.includes("EXPIRED")) {
    return "Transaction deadline exceeded";
  } else if (error.message.includes("INSUFFICIENT_LP_BALANCE")) {
    return "Insufficient LP token balance - need at least 1% of total supply";
  } else {
    return `Transaction failed: ${error.message}`;
  }
};
export const createTokenApprovalCall = (
  tokenAddress,
  spenderAddress,
  amount,
  erc20ABI
) => {
  return {
    to: tokenAddress,
    data: encodeFunctionData({
      abi: erc20ABI,
      functionName: "approve",
      args: [spenderAddress, amount],
    }),
  };
};

export const createLPApprovalCall = (
  pairAddress,
  spenderAddress,
  amount,
  pairABI
) => {
  return {
    to: pairAddress,
    data: encodeFunctionData({
      abi: pairABI,
      functionName: "approve",
      args: [spenderAddress, amount],
    }),
  };
};

export const createLockLPCall = (
  fundsManagerAddress,
  amount,
  fundsManagerABI
) => {
  return {
    to: fundsManagerAddress,
    data: encodeFunctionData({
      abi: fundsManagerABI,
      functionName: "lockLp",
      args: [amount],
    }),
  };
};

export const prepareTokenApprovalCalls = (
  tokenA,
  tokenB,
  amountA,
  amountB,
  useWMON,
  erc20ABI
) => {
  const calls = [];

  if (tokenA !== WMON_ADDRESS || useWMON) {
    calls.push(
      createTokenApprovalCall(tokenA, ROUTER_ADDRESS, amountA, erc20ABI)
    );
  }

  calls.push(
    createTokenApprovalCall(tokenB, ROUTER_ADDRESS, amountB, erc20ABI)
  );

  return calls;
};

export const prepareLPBatchCalls = (
  pairAddress,
  fundsManagerAddress,
  lpAmount,
  pairABI,
  fundsManagerABI
) => {
  return [
    createLPApprovalCall(pairAddress, fundsManagerAddress, lpAmount, pairABI),
    createLockLPCall(fundsManagerAddress, lpAmount, fundsManagerABI),
  ];
};
export const createAddLiquidityCall = (
  tokenA,
  tokenB,
  amountA,
  amountB,
  slippage,
  userAddress,
  useWMON,
  routerABI
) => {
  const deadline = Math.floor(Date.now() / 1000) + 1200;
  const amountAMin = calculateSlippage(amountA, slippage);
  const amountBMin = calculateSlippage(amountB, slippage);

  if (tokenA === WMON_ADDRESS && !useWMON) {
    return {
      to: ROUTER_ADDRESS,
      value: BigInt(amountA),
      data: encodeFunctionData({
        abi: routerABI,
        functionName: "addLiquidityETH",
        args: [tokenB, amountB, amountBMin, amountAMin, userAddress, deadline],
      }),
    };
  } else {
    return {
      to: ROUTER_ADDRESS,
      data: encodeFunctionData({
        abi: routerABI,
        functionName: "addLiquidity",
        args: [
          tokenA,
          tokenB,
          amountA,
          amountB,
          amountAMin,
          amountBMin,
          userAddress,
          deadline,
        ],
      }),
    };
  }
};
export const prepareLiquidityBatchCalls = (
  tokenA,
  tokenB,
  amountA,
  amountB,
  slippage,
  userAddress,
  useWMON,
  erc20ABI,
  routerABI
) => {
  const calls = [];

  const approveCalls = prepareTokenApprovalCalls(
    tokenA,
    tokenB,
    amountA,
    amountB,
    useWMON,
    erc20ABI
  );
  calls.push(...approveCalls);

  const liquidityCall = createAddLiquidityCall(
    tokenA,
    tokenB,
    amountA,
    amountB,
    slippage,
    userAddress,
    useWMON,
    routerABI
  );
  calls.push(liquidityCall);

  return calls;
};
