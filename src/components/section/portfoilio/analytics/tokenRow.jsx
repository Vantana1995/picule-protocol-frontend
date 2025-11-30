const TokenRow = ({ token, currency, onClick }) => {
  const {
    symbol,
    name,
    formattedBalance,
    currentPrice,
    priceChange,
    portfolioValue
  } = token;

  const handleClick = () => {
    if (onClick) {
      onClick(token);
    }
  };

  return (
    <div 
      className="token-row"
      onClick={handleClick}
    >
      <div className="token-info">
        <div className="token-symbol-name">
          <span className="token-symbol">{symbol}</span>
          <span className="token-name">({name})</span>
        </div>
        <div className="token-balance">
          {formattedBalance.toFixed(4)} {symbol}
        </div>
      </div>

      <div className="token-price">
        <div className="current-price">
          {currency === 'USD' ? '$' : ''}{currentPrice.toFixed(6)}
          {currency === 'MON' ? ' MON' : ''}
        </div>
        <div className="portfolio-value">
          {currency === 'USD' ? '$' : ''}{portfolioValue.toFixed(2)}
          {currency === 'MON' ? ' MON' : ''}
        </div>
      </div>

      <div className="price-change">
        <span 
          className={`change-percent ${priceChange.isPositive ? 'positive' : 'negative'}`}
        >
          {priceChange.isPositive ? '+' : ''}{priceChange.percentChange.toFixed(2)}%
        </span>
      </div>
    </div>
  );
};

export default TokenRow;