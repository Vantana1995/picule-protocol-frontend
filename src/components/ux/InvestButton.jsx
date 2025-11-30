import "./style/InvestButton.css";

export default function InvestButton({
  onClick,
  text = "Buy Tokens",
  disabled = false,
}) {
  return (
    <button
      className={`invest-button ${disabled ? "disabled" : ""}`}
      onClick={onClick}
      disabled={disabled}
    >
      {text}
    </button>
  );
}
