import "./style/WhitepaperButton.css";

export default function WhitepaperButton({
  onClick,
  text = "Download Whitepaper",
  href = null,
  disabled = false,
}) {
  if (href && !disabled) {
    return (
      <a
        href={href}
        className="whitepaper-button"
        download
        target="_blank"
        rel="noopener noreferrer"
      >
        {text}
      </a>
    );
  }

  return (
    <button
      className={`whitepaper-button ${disabled ? "disabled" : ""}`}
      onClick={onClick}
      disabled={disabled}
    >
      {text}
    </button>
  );
}
