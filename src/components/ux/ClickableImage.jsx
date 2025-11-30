import { useState } from "react";
import { createPortal } from "react-dom";
import "./style/ClickableImage.css";

export default function ClickableImage({ src, alt, className }) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const openFullscreen = () => {
    setIsFullscreen(true);
  };

  const closeFullscreen = (e) => {
    if (e.target === e.currentTarget) {
      setIsFullscreen(false);
    }
  };

  return (
    <>
      <img
        src={src}
        alt={alt}
        className={`clickable-image ${className || ""}`}
        onClick={openFullscreen}
      />

      {isFullscreen &&
        createPortal(
          <div className="fullscreen-overlay" onClick={closeFullscreen}>
            <div className="fullscreen-container">
              <button
                className="close-button"
                onClick={() => setIsFullscreen(false)}
                aria-label="Close"
              >
                ×
              </button>
              <img
                src={src}
                alt={alt}
                className="fullscreen-image"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
