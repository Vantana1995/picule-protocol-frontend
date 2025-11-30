import "./style/Header.css";
import { useState } from "react";
import SideMenu from "./SideMenu.jsx";
import { useTheme } from "./ThemeContent.jsx";

export default function Header({ sections, onSectionSelect, onBackToHome }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { theme } = useTheme();

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <>
      <div className={`header ${theme}`}>
        <div
          className={`burger-menu ${isMenuOpen ? "open" : ""}`}
          onClick={toggleMenu}
        >
          <div className="burger-line"></div>
          <div className="burger-line"></div>
          <div className="burger-line"></div>
        </div>
      </div>

      <SideMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        sections={sections}
        onSectionSelect={onSectionSelect}
        onBackToHome={onBackToHome}
      />
    </>
  );
}
