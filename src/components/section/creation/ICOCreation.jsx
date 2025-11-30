import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import {
  useAccountData,
  formatAccountData,
  apiRequest,
} from "../../blockchain/ico/fetchGraphICO.js";
import { createProject } from "../../blockchain/icoCreation.js";
import "./icoCreation.css";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "../../ui/ThemeContent.jsx";

const ICOCreation = () => {
  const { address: userAddress } = useAccount();
  const { data: accountData, isLoading: accountLoading } =
    useAccountData(userAddress);

  const [showInstructions, setShowInstructions] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [creationResult, setCreationResult] = useState(null);
  const [error, setError] = useState(null);
  const { theme } = useTheme();

  const [formData, setFormData] = useState({
    tokenName: "",
    tokenSymbol: "",
    erc721Name: "",
    erc721Symbol: "",
    baseURI: "",
  });

  const { data: icoData, isLoading: icoLoading } = useQuery({
    queryKey: ["icoRequests"],
    queryFn: () => apiRequest("/ico-requests"),
    staleTime: 60000,
    refetchInterval: 60000,
  });

  const firstICO = icoData?.data?.find((ico) => ico.numOfRequest === 0);
  const canCreateProject = firstICO?.completed === true;

  const formattedAccount = formatAccountData(accountData);
  const hasCreatedProjects = formattedAccount?.totalProjects > 0;

  // Check if user should see instructions
  useEffect(() => {
    if (formattedAccount && !hasCreatedProjects) {
      setShowInstructions(true);
    }
  }, [formattedAccount, hasCreatedProjects]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Validate form data
  const validateForm = () => {
    const { tokenName, tokenSymbol, erc721Name, erc721Symbol, baseURI } =
      formData;

    if (
      !tokenName.trim() ||
      !tokenSymbol.trim() ||
      !erc721Name.trim() ||
      !erc721Symbol.trim() ||
      !baseURI.trim()
    ) {
      return "All fields are required";
    }

    // Check string lengths (32 bytes max)
    const encoder = new TextEncoder();
    const fields = [
      { name: "Token Name", value: tokenName },
      { name: "Token Symbol", value: tokenSymbol },
      { name: "NFT Collection Name", value: erc721Name },
      { name: "NFT Collection Symbol", value: erc721Symbol },
    ];

    for (const field of fields) {
      if (encoder.encode(field.value).length > 32) {
        return `${field.name} exceeds 32 bytes limit`;
      }
    }

    try {
      new URL(baseURI);
    } catch {
      return "Base URI must be a valid URL";
    }

    return null;
  };

  // Handle create project button click
  const handleCreateProjectClick = () => {
    if (icoLoading) return;

    if (!canCreateProject) {
      setError("First ICO must be finished before you can create request");
      return;
    }

    setError(null);
    setShowModal(true);
  };

  // Handle project creation
  const handleCreateProject = async () => {
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      const result = await createProject(formData);
      setCreationResult(result);
      setFormData({
        tokenName: "",
        tokenSymbol: "",
        erc721Name: "",
        erc721Symbol: "",
        baseURI: "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setIsCreating(false);
    }
  };

  // Close modal and reset states
  const closeModal = () => {
    setShowModal(false);
    setCreationResult(null);
    setError(null);
  };

  if (!userAddress) {
    return (
      <div className={`ico-creation ${theme}`}>
        <div className="no-wallet">
          <h2>Connect Your Wallet</h2>
          <p>Please connect your wallet to create ICO projects</p>
        </div>
      </div>
    );
  }

  if (accountLoading || icoLoading) {
    return (
      <div className={`ico-creation ${theme}`}>
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Loading account data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`ico-creation ${theme}`}>
      <div className="ico-header">
        <h1>ICO Project Creation</h1>
        <p>
          Create your own ICO project with custom tokens and NFT collections
        </p>

        {hasCreatedProjects && (
          <button
            className="instructions-button"
            onClick={() => setShowInstructions(true)}
          >
            View Instructions
          </button>
        )}
      </div>

      {/* Instructions Section */}
      {showInstructions && (
        <div className="instructions-section">
          <div className="instructions-content">
            <h2>How to Create an ICO Project</h2>

            <div className="instruction-step">
              <h3>1. Prepare Your NFT Metadata</h3>
              <p>
                Upload your NFT metadata files to IPFS and get a base URI
                pointing to the folder containing your JSON files:
              </p>
              <div className="uri-example">
                <h4>Example Base URI:</h4>
                <code>
                  https://bafybeieegdjylzbfebjlmfbszmbwbpx6pbm3zj62fgfd3gbgojgbrkhyea.ipfs.w3s.link/
                </code>
                <p>
                  <strong>Important:</strong> Always end the URI with "/" for
                  proper token metadata linking
                </p>
              </div>

              <div className="metadata-example">
                <h4>NFT Metadata Structure (JSON files):</h4>
                <p>
                  <strong>File naming:</strong> Your JSON files must be numbered
                  starting from 1 (1.json, 2.json, 3.json, etc.)
                </p>
                <pre>{`{
  "name": "Your NFT Name",
  "description": "Description of your NFT",
  "image": "https://example.com/image.png",
  "edition": 1,
  "external_url": "https://yourproject.com",
  "artist": "Artist Name",
  "attributes": [
    {
      "trait_type": "Background",
      "value": "Blue"
    },
    {
      "trait_type": "Rarity",
      "value": "Common"
    }
  ]
}`}</pre>
              </div>
            </div>

            <div className="instruction-step">
              <h3>2. Token URI Function</h3>
              <p>
                <strong>Critical:</strong> Token IDs start from 1, not 0!
              </p>
              <p>
                Your metadata files should be named as:{" "}
                <code>1.json, 2.json, 3.json</code>, etc.
              </p>
              <p>
                The smart contract will automatically construct the full URI:
              </p>
              <code>baseURI + tokenId + ".json"</code>
              <div className="uri-construction-example">
                <p>
                  Example: <code>https://your-ipfs-hash.ipfs.w3s.link/</code> +{" "}
                  <code>1</code> + <code>.json</code>
                </p>
                <p>
                  Result:{" "}
                  <code>https://your-ipfs-hash.ipfs.w3s.link/1.json</code>
                </p>
              </div>
            </div>

            <div className="instruction-step">
              <h3>3. Input Requirements</h3>
              <ul>
                <li>
                  <strong>Token Name & Symbol:</strong> Maximum 32 bytes each
                </li>
                <li>
                  <strong>NFT Collection Name & Symbol:</strong> Maximum 32
                  bytes each
                </li>
                <li>
                  <strong>Base URI:</strong> URL link to folder containing JSON
                  files (should end with '/')
                </li>
                <li>
                  <strong>URI Format:</strong> Any IPFS provider is acceptable,
                  must end with "/"
                </li>
                <li>All fields are required</li>
              </ul>
            </div>

            <div className="instruction-step">
              <h3>4. After Creation</h3>
              <p>Once your project is created, you'll receive:</p>
              <ul>
                <li>Token contract address</li>
                <li>NFT contract address</li>
                <li>Funds Manager contract address</li>
                <li>Unique ICO ID</li>
              </ul>
            </div>

            <div className="instructions-actions">
              <button
                className="primary-button"
                onClick={() => {
                  if (!canCreateProject) {
                    setError(
                      "First ICO must be finished before you can create request"
                    );
                    return;
                  }
                  setShowInstructions(false);
                  setShowModal(true);
                }}
                disabled={!canCreateProject}
              >
                I Understand, Create Project
              </button>

              {hasCreatedProjects && (
                <button
                  className="secondary-button"
                  onClick={() => setShowInstructions(false)}
                >
                  Close Instructions
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Error message for ICO requirement */}
      {!canCreateProject && !showInstructions && (
        <div className="ico-requirement-warning">
          <h3>Project Creation Currently Unavailable</h3>
          <p>First ICO must be finished before you can create request</p>
        </div>
      )}

      {/* Existing Projects Section (placeholder) */}
      {hasCreatedProjects && !showInstructions && (
        <div className="existing-projects">
          <h2>Your Projects</h2>
          <p>You have created {formattedAccount.totalProjects} project(s)</p>
          <div className="projects-placeholder">
            <p>Project details will be displayed here in future updates</p>
          </div>
        </div>
      )}

      {/* Create New Project Button */}
      {!showInstructions && (
        <div className="create-section">
          <button
            className="create-project-button"
            onClick={handleCreateProjectClick}
            disabled={!canCreateProject}
          >
            {!canCreateProject ? "Cannot Create Project" : "Create New Project"}
          </button>
        </div>
      )}

      {/* Error display */}
      {error && !showModal && (
        <div className="error-message-standalone">{error}</div>
      )}

      {/* Creation Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            {creationResult ? (
              <div className="success-content">
                <h2>Project Created Successfully!</h2>
                <div className="creation-results">
                  <div className="result-item">
                    <label>Transaction Hash:</label>
                    <span className="hash">
                      {creationResult.transactionHash}
                    </span>
                  </div>

                  {creationResult.results && (
                    <>
                      <div className="result-item">
                        <label>Token Contract:</label>
                        <span className="address">
                          {creationResult.results.token}
                        </span>
                      </div>
                      <div className="result-item">
                        <label>NFT Contract:</label>
                        <span className="address">
                          {creationResult.results.erc721}
                        </span>
                      </div>
                      <div className="result-item">
                        <label>Funds Manager:</label>
                        <span className="address">
                          {creationResult.results.fundsManager}
                        </span>
                      </div>
                      <div className="result-item">
                        <label>ICO ID:</label>
                        <span className="ico-id">
                          {creationResult.results.icoID}
                        </span>
                      </div>
                    </>
                  )}
                </div>
                <button className="primary-button" onClick={closeModal}>
                  Close
                </button>
              </div>
            ) : (
              <div className="form-content">
                <h2>Create ICO Project</h2>

                <div className="form-group">
                  <label htmlFor="tokenName">Token Name *</label>
                  <input
                    type="text"
                    id="tokenName"
                    name="tokenName"
                    value={formData.tokenName}
                    onChange={handleInputChange}
                    placeholder="e.g., MyToken"
                    maxLength="32"
                  />
                  <small>Maximum 32 bytes</small>
                </div>

                <div className="form-group">
                  <label htmlFor="tokenSymbol">Token Symbol *</label>
                  <input
                    type="text"
                    id="tokenSymbol"
                    name="tokenSymbol"
                    value={formData.tokenSymbol}
                    onChange={handleInputChange}
                    placeholder="e.g., MTK"
                    maxLength="10"
                  />
                  <small>Maximum 32 bytes</small>
                </div>

                <div className="form-group">
                  <label htmlFor="erc721Name">NFT Collection Name *</label>
                  <input
                    type="text"
                    id="erc721Name"
                    name="erc721Name"
                    value={formData.erc721Name}
                    onChange={handleInputChange}
                    placeholder="e.g., My NFT Collection"
                    maxLength="32"
                  />
                  <small>Maximum 32 bytes</small>
                </div>

                <div className="form-group">
                  <label htmlFor="erc721Symbol">NFT Collection Symbol *</label>
                  <input
                    type="text"
                    id="erc721Symbol"
                    name="erc721Symbol"
                    value={formData.erc721Symbol}
                    onChange={handleInputChange}
                    placeholder="e.g., MNC"
                    maxLength="10"
                  />
                  <small>Maximum 32 bytes</small>
                </div>

                <div className="form-group">
                  <label htmlFor="baseURI">Base URI *</label>
                  <input
                    type="url"
                    id="baseURI"
                    name="baseURI"
                    value={formData.baseURI}
                    onChange={handleInputChange}
                    placeholder="https://your-hash.ipfs.provider.com/"
                  />
                  <small>
                    IPFS link to folder containing JSON files (must end with
                    "/")
                  </small>
                </div>

                {error && <div className="error-message">{error}</div>}

                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={closeModal}
                    disabled={isCreating}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={handleCreateProject}
                    disabled={isCreating}
                  >
                    {isCreating ? "Creating..." : "Create Project"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ICOCreation;
