import "./style/BackButton.css";

export default function BackButton({
  onClick,
  text = "← Back",
  variant = "outline", // "outline", "filled"
  size = "normal", // "normal", "compact"
}) {
  const className = `back-button ${variant === "filled" ? "filled" : ""} ${
    size === "compact" ? "compact" : ""
  }`.trim();

  return (
    <button className={className} onClick={onClick}>
      {text}
    </button>
  );
}
