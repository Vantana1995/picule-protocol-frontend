import Background from "./components/ui/Background.jsx";
import Header from "./components/ui/Header.jsx";
import IcoPanel from "./components/section/ico/IcoPanel.jsx";
import NFTPanel from "./components/section/marketplace/NFTMarketplace.jsx";
import DexSection from "./components/section/dex/DexSection.jsx";
import Portfolio from "./components/section/portfoilio/Protfolio.jsx";
import ICODataManager from "./components/blockchain/icoDataManager.jsx";
import { AppKitProvider } from "./components/rainbowkit/config.jsx";
import ICOCreation from "./components/section/creation/ICOCreation.jsx";
import { ThemeProvider, useTheme } from "./components/ui/ThemeContent.jsx";
import ThemeToggle from "./components/ui/ThemeTuggle.jsx";
import "./app.css";
import { useState } from "react";

const sections = [
  {
    label: "ICO",
    dropdown: <IcoPanel />,
  },
  {
    label: "ICO request creation",
    dropdown: <ICOCreation />,
  },
  {
    label: "NFT Panel",
    dropdown: <NFTPanel />,
  },
  {
    label: "Dex section",
    dropdown: <DexSection />,
  },
  {
    label: "Portfolio",
    dropdown: <Portfolio />,
  },
];

function AppContent() {
  const [showBackgroundContent, setShowBackgroundContent] = useState(true);
  const [activeSection, setActiveSection] = useState(null);
  const { theme } = useTheme();

  const handleSectionSelect = (sectionIndex) => {
    setActiveSection(sectionIndex);
    setShowBackgroundContent(false);
  };

  const handleBackToHome = () => {
    setActiveSection(null);
    setShowBackgroundContent(true);
  };

  return (
    <>
      <ICODataManager />
      <ThemeToggle />
      {showBackgroundContent && (
        <Background showContent={showBackgroundContent} />
      )}
      {activeSection !== null && (
        <div className={`section-container ${theme}`}>
          <button className="home-button" onClick={handleBackToHome}>
            ← Home
          </button>
          {sections[activeSection].dropdown}
        </div>
      )}
      <Header
        sections={sections}
        onSectionSelect={handleSectionSelect}
        onBackToHome={handleBackToHome}
      />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppKitProvider>
        <AppContent />
      </AppKitProvider>
    </ThemeProvider>
  );
}
