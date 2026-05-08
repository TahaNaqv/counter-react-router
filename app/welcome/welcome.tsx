import { useEffect } from "react";
import { useAppKitAccount } from "@reown/appkit/react";
import ConnectButton from "~/components/ConnectButton";
import { resolveRpcEndpoint, targetNetwork } from "~/lib/appkit";
import { useCounterProgram } from "~/lib/contract";

export function Welcome() {
  const { isConnected } = useAppKitAccount();
  const {
    count,
    initialized,
    loading,
    error,
    txSignature,
    fetchCounter,
    initializeCounter,
    incrementCounter,
    decrementCounter,
    resetCounter,
    closeCounter,
  } = useCounterProgram();

  useEffect(() => {
    if (isConnected) {
      void fetchCounter();
    }
  }, [fetchCounter, isConnected]);

  const rpc = resolveRpcEndpoint();

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-xl rounded-2xl border border-gray-200 p-6 dark:border-gray-700">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Counter DApp</h1>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Reown AppKit + Anchor integration
            </p>
          </div>
          <ConnectButton />
        </div>

        <div className="mb-6 rounded-lg bg-gray-100 p-3 text-sm dark:bg-gray-800">
          <p>
            <strong>Target network:</strong> {targetNetwork}
          </p>
          <p className="truncate">
            <strong>RPC:</strong> {rpc}
          </p>
        </div>

        {!isConnected ? (
          <p className="text-sm text-gray-700 dark:text-gray-200">
            Connect your wallet to start using the counter program.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Account status
              </p>
              <p className="text-xl font-semibold">
                {initialized ? `Count: ${count ?? 0}` : "Counter not initialized"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                className="rounded bg-blue-600 px-3 py-2 text-white disabled:opacity-50"
                disabled={loading || initialized}
                onClick={() => void initializeCounter()}
                type="button"
              >
                Initialize
              </button>
              <button
                className="rounded bg-green-600 px-3 py-2 text-white disabled:opacity-50"
                disabled={loading || !initialized}
                onClick={() => void incrementCounter()}
                type="button"
              >
                Increment
              </button>
              <button
                className="rounded bg-amber-600 px-3 py-2 text-white disabled:opacity-50"
                disabled={loading || !initialized}
                onClick={() => void decrementCounter()}
                type="button"
              >
                Decrement
              </button>
              <button
                className="rounded bg-gray-700 px-3 py-2 text-white disabled:opacity-50"
                disabled={loading || !initialized}
                onClick={() => void resetCounter()}
                type="button"
              >
                Reset
              </button>
              <button
                className="rounded bg-red-700 px-3 py-2 text-white disabled:opacity-50"
                disabled={loading || !initialized}
                onClick={() => void closeCounter()}
                type="button"
              >
                Close
              </button>
              <button
                className="rounded border border-gray-400 px-3 py-2 disabled:opacity-50"
                disabled={loading}
                onClick={() => void fetchCounter()}
                type="button"
              >
                Refresh
              </button>
            </div>

            {loading && (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Submitting transaction...
              </p>
            )}
            {error && <p className="text-sm text-red-600">{error}</p>}
            {txSignature && (
              <p className="text-sm text-green-700 dark:text-green-400 break-all">
                Last tx: {txSignature}
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
