import "./style/card.css";
import { useTheme } from "../../ui/ThemeContent.jsx";

const Card = ({
  title,
  children,
  className = "",
  variant = "default",
  onClick,
  isClickable = false,
}) => {
  const { theme } = useTheme();
  const handleClick = () => {
    if (isClickable && onClick) {
      onClick();
    }
  };
  return (
    <div
      className={`card card--${variant} ${className} ${theme} ${
        isClickable ? "card--clickable" : ""
      }`}
      onClick={handleClick}
    >
      <div className="card__overlay" />

      {title && (
        <div className="card__header">
          <h3 className="card__title">{title}</h3>
        </div>
      )}

      <div className="card__content">{children}</div>

      <div className="card__glow" />
    </div>
  );
};

export default Card;
