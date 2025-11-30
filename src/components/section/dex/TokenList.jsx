import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { useTheme } from "../../ui/ThemeContent.jsx";
import "./style/tokenList.css";

const TokensList = ({
  tokensData,
  expandedTokens,
  toggleTokenExpanded,
  formatPrice,
  formatVolume,
  formatReserve,
  getChartData,
  openTradeModal,
  openLiquidityModal,
}) => {
  const { theme } = useTheme();
  return (
    <div className={`tokens-container ${theme}`}>
      <div className="tokens-header">
        <h2>Available Tokens</h2>
      </div>

      <div className="tokens-list">
        {tokensData.map((token) => {
          const isExpanded = expandedTokens.has(token.id);
          const chartData = getChartData(token.id);

          return (
            <div
              key={token.id}
              className={`token-card ${isExpanded ? "expanded" : ""}`}
            >
              <div
                className="token-header"
                onClick={() => toggleTokenExpanded(token.id)}
              >
                <div className="token-info">
                  <div className="token-name">
                    <h3>{token.symbol}</h3>
                    <span className="token-full-name">{token.name}</span>
                  </div>
                  <div className="token-price">
                    <span className="price">{formatPrice(token.priceUSD)}</span>
                  </div>
                </div>

                <div className="token-metrics">
                  <div className="metric">
                    <span className="metric-label">Volume</span>
                    <span className="metric-value">
                      {formatVolume(token.volume24h)}
                    </span>
                  </div>
                  <div className="metric">
                    <span className="metric-label">Liquidity</span>
                    <span className="metric-value">
                      {formatVolume(token.reserveUSD)}
                    </span>
                  </div>
                </div>

                {/* Mini graph */}
                <div className="mini-chart">
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={40}>
                      <LineChart data={chartData}>
                        <Line
                          type="monotone"
                          dataKey="price"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="no-chart">No data</div>
                  )}
                </div>

                <button className="expand-button">
                  {isExpanded ? "-" : "+"}
                </button>
              </div>

              {isExpanded && (
                <div className="token-expanded">
                  <div className="expanded-chart">
                    <h4>Price Chart (24h)</h4>
                    {chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={200}>
                        <LineChart data={chartData}>
                          <XAxis
                            dataKey="timestamp"
                            tickFormatter={(timestamp) =>
                              new Date(timestamp * 1000).toLocaleTimeString(
                                "en-US",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )
                            }
                          />
                          <YAxis
                            domain={["dataMin * 0.95", "dataMax * 1.05"]}
                            tickFormatter={(value) => formatPrice(value)}
                          />
                          <Line
                            type="monotone"
                            dataKey="price"
                            stroke="#3b82f6"
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="no-chart-data">
                        <p>No historical data available</p>
                      </div>
                    )}
                  </div>

                  <div className="token-actions">
                    <button
                      className="action-button trade-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openTradeModal(token);
                      }}
                    >
                      Trade
                    </button>
                    <button
                      className="action-button liquidity-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openLiquidityModal(token);
                      }}
                    >
                      Provide Liquidity
                    </button>
                  </div>

                  <div className="token-details">
                    <div className="detail-section">
                      <h5>Token Information</h5>
                      <div className="detail-grid">
                        <div className="detail-item">
                          <span className="label">Contract:</span>
                          <span className="value">
                            {token.id.slice(0, 6)}...{token.id.slice(-4)}
                          </span>
                        </div>
                        <div className="detail-item">
                          <span className="label">Pairs:</span>
                          <span className="value">{token.pairs.length}</span>
                        </div>
                        <div className="detail-item">
                          <span className="label">Total Liquidity:</span>
                          <span className="value">
                            {formatVolume(token.reserveUSD)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="detail-section">
                      <h5>Pool Reserves</h5>
                      <div className="detail-grid">
                        {token.pairs.map((pair, index) => (
                          <div key={index} className="pair-reserves">
                            <div className="detail-item">
                              <span className="label">
                                Reserve {pair.token0.symbol}:
                              </span>
                              <span className="value">
                                {formatReserve(parseFloat(pair.reserve0))}
                              </span>
                            </div>
                            <div className="detail-item">
                              <span className="label">
                                Reserve {pair.token1.symbol}:
                              </span>
                              <span className="value">
                                {formatReserve(parseFloat(pair.reserve1))}
                              </span>
                            </div>
                            <div className="detail-item">
                              <span className="label">Pool Value:</span>
                              <span className="value">
                                {formatVolume(parseFloat(pair.reserveUSD))}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TokensList;
