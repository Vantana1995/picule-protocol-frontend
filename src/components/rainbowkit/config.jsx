import { createAppKit } from "@reown/appkit/react";
import { WagmiProvider } from "wagmi";
import { sepolia } from "@reown/appkit/networks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";

// 0. Setup queryClient
const queryClient = new QueryClient();

const projectId = "75f62cdf025c421166d4500bdba37451";

const metadata = {
  name: "Picule Protocol",
  description: "ERC20xERC721 Protocol",
  url: "http://localhost:5173/", // origin must match your domain & subdomain
  icons: [
    "https://cyan-traditional-stork-864.mypinata.cloud/ipfs/bafkreibzxp4eomf2tmwx542yghf2ohmuhmxzdpenm2yvm7umywxnsgordq",
  ],
};

// 3. Set the networks
const networks = [sepolia];

// 4. Create Wagmi Adapter
const wagmiAdapter = new WagmiAdapter({
  networks,
  projectId,
  ssr: true,
});

// 5. Create modal
createAppKit({
  adapters: [wagmiAdapter],
  networks,
  projectId,
  metadata,
  features: {
    analytics: false,
    email: false,
    socials: [],
    emailShowWallets: false,
  },
  enableCoinbase: false,
});

export function AppKitProvider({ children }) {
  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
