import { useState, useEffect, useRef } from "react";
import { getTokenDetails } from "../../../utils/portfolioUtils.js";

const TokenModal = ({ token, currency, onClose }) => {
  const [timeframe, setTimeframe] = useState("hour"); // minute, hour, day
  const [chartData, setChartData] = useState([]);
  const canvasRef = useRef(null);
  const modalRef = useRef(null);

  const {
    symbol,
    name,
    formattedBalance,
    currentPrice,
    priceChange,
    portfolioValue,
    tokenData,
  } = token;

  const tokenDetails = getTokenDetails(tokenData, currency);

  useEffect(() => {
    let data = [];

    switch (timeframe) {
      case "minute":
        data = tokenData.tokenMinuteData || [];
        break;
      case "hour":
        data = tokenData.tokenHourData || [];
        break;
      case "day":
        data = tokenData.tokenDayData || [];
        break;
      default:
        data = [];
    }

    const formattedData = data
      .map((item) => ({
        timestamp: item.periodStartUnix || item.date,
        price: parseFloat(item.priceUSD || 0),
        volume: parseFloat(item.volumeUSD || item.dailyVolumeUSD || 0),
      }))
      .filter((item) => item.price > 0)
      .sort((a, b) => a.timestamp - b.timestamp);

    setChartData(formattedData);
  }, [tokenData, timeframe]);

  useEffect(() => {
    if (!chartData.length) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const width = 800;
    const height = 400;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const padding = { top: 20, right: 80, bottom: 60, left: 80 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const prices = chartData.map((d) => d.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;
    const pricePadding = priceRange * 0.1;

    const getX = (timestamp, index) => {
      return padding.left + (index / (chartData.length - 1)) * chartWidth;
    };

    const getY = (price) => {
      const adjustedMin = minPrice - pricePadding;
      const adjustedMax = maxPrice + pricePadding;
      const adjustedRange = adjustedMax - adjustedMin;
      return (
        padding.top +
        chartHeight -
        ((price - adjustedMin) / adjustedRange) * chartHeight
      );
    };

    ctx.strokeStyle = "#374151";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);

    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (i * chartHeight) / 5;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
    }

    for (let i = 0; i <= 6; i++) {
      const x = padding.left + (i * chartWidth) / 6;
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, height - padding.bottom);
      ctx.stroke();
    }

    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.strokeStyle = priceChange.isPositive ? "#10b981" : "#ef4444";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    chartData.forEach((point, index) => {
      const x = getX(point.timestamp, index);
      const y = getY(point.price);

      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();
    const gradient = ctx.createLinearGradient(
      0,
      padding.top,
      0,
      height - padding.bottom
    );
    const fillColor = priceChange.isPositive
      ? "rgba(16, 185, 129, 0.1)"
      : "rgba(239, 68, 68, 0.1)";
    gradient.addColorStop(0, fillColor);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.beginPath();
    chartData.forEach((point, index) => {
      const x = getX(point.timestamp, index);
      const y = getY(point.price);

      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.lineTo(
      getX(chartData[chartData.length - 1].timestamp, chartData.length - 1),
      height - padding.bottom
    );
    ctx.lineTo(getX(chartData[0].timestamp, 0), height - padding.bottom);
    ctx.closePath();

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.fillStyle = "#9ca3af";
    ctx.font = "12px Arial";
    ctx.textAlign = "right";

    for (let i = 0; i <= 5; i++) {
      const price = maxPrice - (i * priceRange) / 5;
      const y = padding.top + (i * chartHeight) / 5;
      ctx.fillText(`$${price.toFixed(6)}`, padding.left - 10, y + 4);
    }

    ctx.textAlign = "center";
    for (let i = 0; i <= 6; i++) {
      const dataIndex = Math.floor((i * (chartData.length - 1)) / 6);
      if (chartData[dataIndex]) {
        const timestamp = chartData[dataIndex].timestamp;
        const date = new Date(timestamp * 1000);
        const label =
          timeframe === "day"
            ? date.toLocaleDateString()
            : timeframe === "hour"
            ? date.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : date.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              });

        const x = padding.left + (i * chartWidth) / 6;
        ctx.fillText(label, x, height - padding.bottom + 20);
      }
    }
  }, [chartData, priceChange.isPositive, timeframe]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div className="token-modal-overlay">
      <div className="token-modal" ref={modalRef}>
        {/* Modal window head */}
        <div className="modal-header">
          <div className="token-info">
            <h2>
              {symbol} <span className="token-name">({name})</span>
            </h2>
            <div className="current-price-large">
              {currency === "USD" ? "$" : ""}
              {currentPrice.toFixed(6)}
              {currency === "MON" ? " MON" : ""}
              <span
                className={`price-change-large ${
                  priceChange.isPositive ? "positive" : "negative"
                }`}
              >
                {priceChange.isPositive ? "+" : ""}
                {priceChange.percentChange.toFixed(2)}%
              </span>
            </div>
          </div>

          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Switcher*/}
        <div className="timeframe-selector">
          <button
            className={timeframe === "minute" ? "active" : ""}
            onClick={() => setTimeframe("minute")}
          >
            1H (1m)
          </button>
          <button
            className={timeframe === "hour" ? "active" : ""}
            onClick={() => setTimeframe("hour")}
          >
            24H (1h)
          </button>
          <button
            className={timeframe === "day" ? "active" : ""}
            onClick={() => setTimeframe("day")}
          >
            7D (1d)
          </button>
        </div>

        {/* Graph */}
        <div className="chart-container">
          {chartData.length > 0 ? (
            <canvas ref={canvasRef} className="detailed-chart" />
          ) : (
            <div className="no-chart-data">
              <p>No chart data available for {timeframe} timeframe</p>
            </div>
          )}
        </div>

        {/* Token info */}
        <div className="token-modal-details">
          <div className="details-row">
            <div className="detail-group">
              <h4>Your Holdings</h4>
              <div className="detail-item">
                <span>Balance:</span>
                <span>
                  {formattedBalance.toFixed(4)} {symbol}
                </span>
              </div>
              <div className="detail-item">
                <span>Value:</span>
                <span>
                  {currency === "USD" ? "$" : ""}
                  {portfolioValue.toFixed(2)}
                  {currency === "MON" ? " MON" : ""}
                </span>
              </div>
            </div>

            <div className="detail-group">
              <h4>Market Data</h4>
              <div className="detail-item">
                <span>Total Liquidity:</span>
                <span>
                  {currency === "USD" ? "$" : ""}
                  {tokenDetails.totalLiquidity.toLocaleString()}
                  {currency === "MON" ? " MON" : ""}
                </span>
              </div>
              <div className="detail-item">
                <span>24h Volume:</span>
                <span>
                  {currency === "USD" ? "$" : ""}
                  {tokenDetails.dailyVolume.toLocaleString()}
                  {currency === "MON" ? " MON" : ""}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TokenModal;
