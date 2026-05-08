import { useAppKitAccount, useAppKitProvider } from "@reown/appkit/react";
import {
  useAppKitConnection,
  type Provider,
} from "@reown/appkit-adapter-solana/react";
import { AnchorProvider, Program, type Idl } from "@coral-xyz/anchor";
import { Connection, PublicKey } from "@solana/web3.js";
import { useCallback, useMemo, useState } from "react";
import idl from "../../idl/counter_program.json";
import { resolveRpcEndpoint } from "./appkit";

const COUNTER_SEED = "counter";
const DEFAULT_PROGRAM_ID = idl.address;

type CounterState = {
  count: number | null;
  initialized: boolean;
  loading: boolean;
  error: string | null;
  txSignature: string | null;
};

type CounterActions = {
  fetchCounter: () => Promise<void>;
  initializeCounter: () => Promise<void>;
  incrementCounter: () => Promise<void>;
  decrementCounter: () => Promise<void>;
  resetCounter: () => Promise<void>;
  closeCounter: () => Promise<void>;
};

type AnchorWallet = {
  publicKey: PublicKey;
  signTransaction: Provider["signTransaction"];
  signAllTransactions: NonNullable<Provider["signAllTransactions"]>;
};

function buildConnection(appkitConnection: Connection | undefined) {
  const rpcEndpoint = resolveRpcEndpoint();
  if (!appkitConnection) {
    return new Connection(rpcEndpoint, "confirmed");
  }
  if (rpcEndpoint === appkitConnection.rpcEndpoint) {
    return appkitConnection;
  }
  return new Connection(rpcEndpoint, "confirmed");
}

function toAnchorWallet(walletProvider: Provider): AnchorWallet {
  if (!walletProvider.publicKey) {
    throw new Error("Wallet public key unavailable.");
  }
  if (!walletProvider.signAllTransactions) {
    throw new Error("Wallet does not support signAllTransactions.");
  }
  return {
    publicKey: walletProvider.publicKey,
    signTransaction: walletProvider.signTransaction.bind(walletProvider),
    signAllTransactions: walletProvider.signAllTransactions.bind(walletProvider),
  };
}

function getProgramId() {
  const programIdOverride = import.meta.env.VITE_COUNTER_PROGRAM_ID;
  return new PublicKey(programIdOverride || DEFAULT_PROGRAM_ID);
}

function getCounterPda(user: PublicKey, programId: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(COUNTER_SEED), user.toBuffer()],
    programId,
  )[0];
}

function getProgram(provider: AnchorProvider) {
  return new Program(idl as Idl, provider) as Program<Idl>;
}

function parseCount(raw: unknown): number {
  if (!raw || typeof raw !== "object" || !("count" in raw)) return 0;
  const countValue = (raw as { count: { toNumber?: () => number } | number }).count;
  if (typeof countValue === "number") return countValue;
  if (typeof countValue?.toNumber === "function") return countValue.toNumber();
  return Number(countValue);
}

export function useCounterProgram(): CounterState & CounterActions {
  const { address, isConnected } = useAppKitAccount();
  const { connection: appkitConnection } = useAppKitConnection();
  const { walletProvider } = useAppKitProvider<Provider>("solana");
  const [state, setState] = useState<CounterState>({
    count: null,
    initialized: false,
    loading: false,
    error: null,
    txSignature: null,
  });

  const programContext = useMemo(() => {
    if (!isConnected || !address || !walletProvider) return null;
    const connection = buildConnection(appkitConnection);
    const anchorWallet = toAnchorWallet(walletProvider);
    const provider = new AnchorProvider(connection, anchorWallet, {
      commitment: "confirmed",
    });
    const programId = getProgramId();
    const program = getProgram(provider);
    const user = new PublicKey(address);
    const counterPda = getCounterPda(user, programId);
    return { connection, program, user, counterPda };
  }, [address, appkitConnection, isConnected, walletProvider]);

  const run = useCallback(
    async (runner: (ctx: NonNullable<typeof programContext>) => Promise<string | null>) => {
      if (!programContext) {
        setState((prev) => ({
          ...prev,
          error: "Connect your wallet first.",
        }));
        return;
      }

      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const txSignature = await runner(programContext);
        setState((prev) => ({
          ...prev,
          txSignature,
          loading: false,
        }));
        await fetchCounterInternal(programContext);
      } catch (error) {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: error instanceof Error ? error.message : "Transaction failed.",
        }));
      }
    },
    [programContext],
  );

  const fetchCounterInternal = useCallback(
    async (ctx: NonNullable<typeof programContext>) => {
      try {
        const accountData = await (ctx.program.account as any).counter.fetch(
          ctx.counterPda,
        );
        const count = parseCount(accountData);
        setState((prev) => ({
          ...prev,
          count,
          initialized: true,
          error: null,
        }));
      } catch {
        setState((prev) => ({
          ...prev,
          count: null,
          initialized: false,
        }));
      }
    },
    [],
  );

  const fetchCounter = useCallback(async () => {
    if (!programContext) {
      setState((prev) => ({
        ...prev,
        count: null,
        initialized: false,
      }));
      return;
    }
    setState((prev) => ({ ...prev, loading: true, error: null }));
    await fetchCounterInternal(programContext);
    setState((prev) => ({ ...prev, loading: false }));
  }, [fetchCounterInternal, programContext]);

  const initializeCounter = useCallback(async () => {
    await run(async (ctx) => {
      const signature = await ctx.program.methods
        .initialize()
        .accounts({ counter: ctx.counterPda, user: ctx.user })
        .rpc();
      return signature;
    });
  }, [run]);

  const incrementCounter = useCallback(async () => {
    await run(async (ctx) => {
      const signature = await ctx.program.methods
        .increment()
        .accounts({ counter: ctx.counterPda, user: ctx.user })
        .rpc();
      return signature;
    });
  }, [run]);

  const decrementCounter = useCallback(async () => {
    await run(async (ctx) => {
      const signature = await ctx.program.methods
        .decrement()
        .accounts({ counter: ctx.counterPda, user: ctx.user })
        .rpc();
      return signature;
    });
  }, [run]);

  const resetCounter = useCallback(async () => {
    await run(async (ctx) => {
      const signature = await ctx.program.methods
        .reset()
        .accounts({ counter: ctx.counterPda, user: ctx.user })
        .rpc();
      return signature;
    });
  }, [run]);

  const closeCounter = useCallback(async () => {
    await run(async (ctx) => {
      const signature = await ctx.program.methods
        .close()
        .accounts({ counter: ctx.counterPda, user: ctx.user })
        .rpc();
      return signature;
    });
    setState((prev) => ({ ...prev, count: null, initialized: false }));
  }, [run]);

  return {
    ...state,
    fetchCounter,
    initializeCounter,
    incrementCounter,
    decrementCounter,
    resetCounter,
    closeCounter,
  };
}
