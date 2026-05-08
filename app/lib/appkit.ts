import { type AppKitNetwork, solanaDevnet } from "@reown/appkit/networks";

export const SOLANA_LOCALNET_RPC = "http://127.0.0.1:8899";

const projectIdFromEnv = import.meta.env.VITE_REOWN_PROJECT_ID;
const appUrlFromEnv = import.meta.env.VITE_APP_URL;

export const projectId =
  projectIdFromEnv || "b56e18d47c72ab683b10814fe9495694";
export const targetNetwork = import.meta.env.VITE_SOLANA_NETWORK ?? "devnet";
export const appkitNetworks = [solanaDevnet] as [
  AppKitNetwork,
  ...AppKitNetwork[],
];
export const metadata = {
  name: "Counter",
  description: "Counter DApp",
  url: appUrlFromEnv || "http://localhost:5173",
  icons: ["https://avatars.githubusercontent.com/u/179229932"],
};

export function resolveRpcEndpoint() {
  const explicitRpc = import.meta.env.VITE_SOLANA_RPC_URL;
  if (explicitRpc) return explicitRpc;
  return targetNetwork === "localnet"
    ? SOLANA_LOCALNET_RPC
    : solanaDevnet.rpcUrls.default.http[0];
}
