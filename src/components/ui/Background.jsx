import "./style/Background.css";
import { useTheme } from "./ThemeContent";

const Background = ({ showContent = true }) => {
  const { theme } = useTheme();
  return (
    <div className={`background-container ${theme}`}>
      {/* Main Content */}
      {showContent && (
        <div className="content-overlay">
          <div className="hero-section">
            <div className="project-badge">
              <span>Trustless NFT-Token Crowdfunding Revolution</span>
            </div>

            <h1 className="main-title">Picule Protocol</h1>

            <div className="description-content">
              <div className="story-section">
                <p>
                  In 2024, I embarked on my journey into the NFT space as a solo
                  developer, creating my first NFT collection. This was a
                  personal milestone, but it quickly revealed a fundamental
                  challenge: how could I determine if there was genuine interest
                  and investment potential in my work?
                </p>

                <p>
                  During my research, I connected with potential NFT investors
                  and asked for their honest feedback. One investor's advice
                  particularly resonated with me: "Create a token first, build
                  an audience around it, and only then launch your NFT
                  collection when you have established buyers." But then came
                  the harsh reality check.
                </p>

                <p>
                  When I started studying the memecoin market, I discovered it
                  was full of rug pulls and deceived investors. This investor
                  also told me that 90% of his NFTs were worthless and lost
                  their value within days of release - and he had collections on
                  Ethereum, Solana, and even Fractal NFTs on Bitcoin. The
                  problem became clear: as a no-name developer with no money for
                  advertising or building a massive Twitter following, who would
                  trust me with their funds given the current market situation?
                </p>

                <p>
                  I explored different funding opportunities and learned about
                  ICOs, but again - most ICOs are just fundraising with no
                  guarantees that the money will go where the team says it will.
                  If they want to deceive, there's nothing stopping them. That's
                  when I realized I could combine everything into one trustless
                  system where smart contracts handle everything and there's
                  simply no way to cheat.
                </p>

                <p>
                  After understanding that I should create a crowdfunding system
                  that would send 100% of funds exactly where needed, I began
                  studying ERC-20 principles and how token prices are formed.
                  That's when I encountered the concept of AMM (Automated Market
                  Maker) and how it works, its formula, and where memecoin value
                  comes from. Again, for me as a developer with good ideas but
                  not a penny in my pocket, creating the initial pool that could
                  jumpstart the project was a problem. So I combined
                  crowdfunding with liquidity pool creation.
                </p>

                <p>
                  Then another question arose - I learned about projects like
                  .fun (everyone knows what I'm talking about). There was also
                  the question for potential NFT buyers and liquidity providers:
                  most models work on the principle of locking LP tokens and
                  receiving rewards after some time. With my understanding of
                  the AMM model and studying technical documentation from
                  protocols like Uniswap, I realized I needed to create a system
                  that would lock LP tokens in NFTs forever, but where NFT
                  owners wouldn't just own a picture - they would essentially
                  own a part of the pool relative to their contribution to its
                  development.
                </p>

                <p>
                  Then I worked a bit on Uniswap V2 pair contract functions and
                  found such a possibility - to lock funds forever but still
                  receive deserved rewards. That's when I understood this would
                  create real NFT value backed by pool trading activity.
                </p>
              </div>

              <div className="innovation-section">
                <h2>The Innovation</h2>
                <p>
                  My breakthrough came when I realized I could solve these
                  problems by merging <strong>NFTs</strong>,
                  <strong>ERC-20 tokens</strong>, and{" "}
                  <strong>crowdfunding</strong> into a single, trustless
                  ecosystem. Instead of running separate token launches and NFT
                  drops, Picule Protocol creates a unified process that
                  eliminates rug pull risks while providing intrinsic value to
                  NFTs.
                </p>

                <div className="key-features">
                  <div className="feature">
                    <h3> No Rug Pull Risk</h3>
                    <p>
                      LP tokens are permanently locked and cannot be withdrawn
                    </p>
                  </div>

                  <div className="feature">
                    <h3>Intrinsic NFT Value</h3>
                    <p>Each NFT contains provable, locked liquidity value</p>
                  </div>

                  <div className="feature">
                    <h3> Ongoing Revenue</h3>
                    <p>
                      Earn trading commissions indefinitely through NFT
                      ownership
                    </p>
                  </div>

                  <div className="feature">
                    <h3> Full Refund Protection</h3>
                    <p>Get money back if ICO fails to meet its target</p>
                  </div>
                </div>
              </div>

              <div className="technical-section">
                <h2>How It Works</h2>
                <div className="process-steps">
                  <div className="step">
                    <span className="step-number">1</span>
                    <div className="step-content">
                      <h4>ICO Phase</h4>
                      <p>
                        Investors contribute ETH to fund a project's token
                        launch
                      </p>
                    </div>
                  </div>

                  <div className="step">
                    <span className="step-number">2</span>
                    <div className="step-content">
                      <h4>Success Trigger</h4>
                      <p>
                        Liquidity is automatically added to DEX pool, single NFT
                        is minted containing locked LP tokens
                      </p>
                    </div>
                  </div>

                  <div className="step">
                    <span className="step-number">3</span>
                    <div className="step-content">
                      <h4>Commission Distribution</h4>
                      <p>
                        Trading fees are distributed through sophisticated
                        checkpoint mechanism
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="whitepaper-section">
                <button
                  className="whitepaper-btn"
                  onClick={() =>
                    window.open(
                      "https://bafybeigoaumkrji2m6akdpshfgfes2njrwemmphpxhl4w7ecz6mu723ggq.ipfs.w3s.link/whitepaper.pdf",
                      "_blank"
                    )
                  }
                >
                  📄 Whitepaper
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Background;
