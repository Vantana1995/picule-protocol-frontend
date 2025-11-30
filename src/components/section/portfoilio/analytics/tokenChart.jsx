import { useRef, useEffect } from "react";

const TokenChart = ({ data, isPositive, height = 60, width = 200 }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!data || data.length === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const prices = data.map((d) => d.price).filter((p) => p > 0);
    if (prices.length === 0) return;

    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;

    const padding = priceRange * 0.1 || maxPrice * 0.05;
    const adjustedMin = minPrice - padding;
    const adjustedMax = maxPrice + padding;
    const adjustedRange = adjustedMax - adjustedMin;

    const getY = (price) => {
      if (adjustedRange === 0) return height / 2;
      return height - ((price - adjustedMin) / adjustedRange) * height;
    };

    const getX = (index) => {
      return (index / (data.length - 1)) * width;
    };

    ctx.beginPath();
    ctx.strokeStyle = isPositive ? "#10b981" : "#ef4444"; // Green or Red
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const validData = data.filter((d) => d.price > 0);
    if (validData.length < 2) return;

    ctx.moveTo(getX(0), getY(validData[0].price));

    for (let i = 1; i < validData.length; i++) {
      const x = getX(i);
      const y = getY(validData[i].price);
      ctx.lineTo(x, y);
    }

    ctx.stroke();

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    const fillColor = isPositive
      ? "rgba(16, 185, 129, 0.1)"
      : "rgba(239, 68, 68, 0.1)";
    gradient.addColorStop(0, fillColor);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.beginPath();
    ctx.moveTo(getX(0), getY(validData[0].price));

    for (let i = 1; i < validData.length; i++) {
      ctx.lineTo(getX(i), getY(validData[i].price));
    }

    ctx.lineTo(getX(validData.length - 1), height);
    ctx.lineTo(getX(0), height);
    ctx.closePath();

    ctx.fillStyle = gradient;
    ctx.fill();

    const lastPoint = validData[validData.length - 1];
    if (lastPoint) {
      ctx.beginPath();
      ctx.arc(
        getX(validData.length - 1),
        getY(lastPoint.price),
        3,
        0,
        2 * Math.PI
      );
      ctx.fillStyle = isPositive ? "#10b981" : "#ef4444";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(
        getX(validData.length - 1),
        getY(lastPoint.price),
        3,
        0,
        2 * Math.PI
      );
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }, [data, isPositive, height, width]);

  if (!data || data.length === 0) {
    return (
      <div
        className="token-chart no-data"
        style={{ width: width + "px", height: height + "px" }}
      >
        <span className="no-data-text">No chart data</span>
      </div>
    );
  }

  return (
    <div className="token-chart">
      <canvas
        ref={canvasRef}
        className="chart-canvas"
        style={{
          width: width + "px",
          height: height + "px",
          cursor: "pointer",
        }}
      />
    </div>
  );
};

export default TokenChart;
