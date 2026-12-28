"use client";

import { useState } from "react";
import Link from "next/link";
import { AddressInput } from "@scaffold-ui/components";
import { useWatchBalance } from "@scaffold-ui/hooks";
import type { NextPage } from "next";
import { formatEther, isAddress, zeroAddress } from "viem";
import { useAccount } from "wagmi";
import {
  useDeployedContractInfo,
  useScaffoldReadContract,
  useScaffoldWriteContract,
  useTargetNetwork,
} from "~~/hooks/scaffold-eth";
import { getTokenPrice, multiplyTo1e18 } from "~~/utils/scaffold-eth/priceInWei";

type Mode = "Buy" | "Transfer" | "Sell";

const TokenVendor: NextPage = () => {
  const [mode, setMode] = useState<Mode>("Buy");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [problem, setProblem] = useState("");
  const [pending, setPending] = useState(false);
  const { address, chainId } = useAccount();
  const { targetNetwork } = useTargetNetwork();
  const { data: yourTokenSymbol } = useScaffoldReadContract({
    contractName: "YourToken",
    functionName: "symbol",
  });

  const { data: yourTokenBalance, refetch: reloadUser } = useScaffoldReadContract({
    contractName: "YourToken",
    functionName: "balanceOf",
    args: [address],
  });

  const { data: vendorContractData } = useDeployedContractInfo({ contractName: "Vendor" });
  const { writeContractAsync: writeVendorAsync, isMining: vendorPending } = useScaffoldWriteContract({
    contractName: "Vendor",
  });
  const { writeContractAsync: writeYourTokenAsync, isMining: tokenPending } = useScaffoldWriteContract({
    contractName: "YourToken",
  });

  const { data: vendorTokenBalance, refetch: reloadStock } = useScaffoldReadContract({
    contractName: "YourToken",
    functionName: "balanceOf",
    args: [vendorContractData?.address],
  });

  const { data: vendorEthBalance } = useWatchBalance({ address: vendorContractData?.address, chain: targetNetwork });

  const { data: tokensPerEth } = useScaffoldReadContract({
    contractName: "Vendor",
    functionName: "tokensPerEth",
  });

  const { data: walletEth } = useWatchBalance({ address, chain: targetNetwork });
  const vendor = vendorContractData?.address;
  const { data: allowance, refetch: reloadAllowance } = useScaffoldReadContract({
    contractName: "YourToken",
    functionName: "allowance",
    args: [address, vendor],
  });
  const { data: owner } = useScaffoldReadContract({ contractName: "Vendor", functionName: "owner" });
  const symbol = yourTokenSymbol ?? "GLD";
  const units = multiplyTo1e18(amount);
  const price = getTokenPrice(amount, tokensPerEth);
  const stockEth = vendorEthBalance?.value;
  const connected = Boolean(address && vendor && tokensPerEth && chainId === targetNetwork.id);
  const isOwner = owner && address && address.toLowerCase() === owner.toLowerCase();
  const canStock = isOwner && vendor && vendorTokenBalance === 0n && yourTokenBalance === multiplyTo1e18("1000");
  const busy = pending || tokenPending || vendorPending;
  const approved = allowance !== undefined && allowance >= units;
  const needsApproval = mode === "Sell" && !approved;
  const invalid = () => {
    if (!address) return "Connect your wallet to trade.";
    if (chainId !== targetNetwork.id) return "Switch your wallet to " + targetNetwork.name + ".";
    if (!connected) return "Reading the vendor price...";
    if (!amount) return "";
    if (!units) return "Enter a positive token amount with up to 18 decimal places.";
    if (mode === "Transfer") {
      if (recipient && (!isAddress(recipient) || recipient === zeroAddress)) return "Enter a valid recipient address.";
    } else if (!price) return "Use up to 16 decimal places for trades so the price is an exact number of wei.";
    if (mode === "Buy") {
      if (vendorTokenBalance !== undefined && units > vendorTokenBalance) return "Not enough tokens in the vendor.";
      if (walletEth && price > walletEth.value) return "Not enough ETH in your wallet.";
    } else {
      if (yourTokenBalance !== undefined && units > yourTokenBalance) return "Not enough tokens in your wallet.";
      if (mode === "Sell" && stockEth !== undefined && price > stockEth)
        return "Vendor has insufficient ETH for this sale.";
    }
    return "";
  };
  const reason = invalid();
  const ready =
    connected &&
    units > 0n &&
    !reason &&
    !busy &&
    (mode !== "Transfer" || isAddress(recipient)) &&
    (mode !== "Sell" || allowance !== undefined);

  async function submit(action: Mode | "Approve" | "Withdraw") {
    if (busy || !connected || !vendor || !address) return;
    setProblem("");
    setPending(true);
    try {
      let hash;
      switch (action) {
        case "Buy":
          hash = await writeVendorAsync({ functionName: "buyTokens", value: price });
          break;
        case "Transfer":
          if (!isAddress(recipient)) return;
          hash = await writeYourTokenAsync({ functionName: "transfer", args: [recipient, units] });
          break;
        case "Approve":
          hash = await writeYourTokenAsync({ functionName: "approve", args: [vendor, units] });
          break;
        case "Sell":
          hash = await writeVendorAsync({ functionName: "sellTokens", args: [units] });
          break;
        case "Withdraw":
          hash = await writeVendorAsync({ functionName: "withdraw" });
      }
      if (hash) {
        if (action !== "Approve" && action !== "Withdraw") setAmount("");
        if (action === "Transfer") setRecipient("");
        await Promise.all([reloadUser(), reloadStock(), reloadAllowance()]);
      }
    } catch {
      setProblem("Transaction not completed. Check the wallet message and balances, then try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-9">
      <h1 className="text-center text-3xl font-bold mb-2">Token Vendor</h1>
      <p className="text-center mt-0">
        1 ETH = {tokensPerEth?.toString() ?? "..."} {symbol}
      </p>
      <div className="bg-base-100 rounded-2xl shadow-md px-5 py-6 flex flex-col gap-5">
        <div className="overflow-x-auto">
          <table className="table w-full text-base">
            <thead>
              <tr>
                <th>Balances</th>
                <th>{symbol}</th>
                <th>ETH</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Your wallet</th>
                <td>{yourTokenBalance === undefined ? "-" : formatEther(yourTokenBalance)}</td>
                <td>{walletEth ? formatEther(walletEth.value) : "-"}</td>
              </tr>
              <tr>
                <th>Vendor</th>
                <td>{vendorTokenBalance === undefined ? "-" : formatEther(vendorTokenBalance)}</td>
                <td>{stockEth === undefined ? "-" : formatEther(stockEth)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {canStock && (
          <button
            className="btn btn-outline"
            disabled={busy || !connected}
            onClick={() => {
              setMode("Transfer");
              setRecipient(vendor);
              setAmount("1000");
              setProblem("");
            }}
          >
            Fill vendor inventory (1,000 {symbol})
          </button>
        )}
        <div className="join w-full">
          {(["Buy", "Transfer", "Sell"] as const).map(item => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              disabled={busy}
              className={`btn join-item flex-1 ${mode === item ? "btn-primary" : "btn-outline"}`}
              onClick={() => {
                setMode(item);
                setProblem("");
              }}
            >
              {item}
            </button>
          ))}
        </div>
        {mode === "Transfer" && (
          <AddressInput value={recipient} onChange={setRecipient} placeholder="Recipient address" disabled={busy} />
        )}
        <div>
          <label htmlFor="tokens" className="font-semibold">
            {mode} amount ({symbol})
          </label>
          <input
            id="tokens"
            className="input input-bordered mt-2 w-full"
            value={amount}
            disabled={busy}
            placeholder="0.00"
            inputMode="decimal"
            maxLength={40}
            onChange={e => {
              setProblem("");
              setAmount(e.target.value.trim());
            }}
          />
        </div>
        {mode !== "Transfer" && (
          <span>
            {mode === "Buy" ? "You pay" : "You receive"}: {formatEther(price)} ETH before gas
          </span>
        )}
        {mode === "Sell" && (
          <span>
            Approved for this vendor: {formatEther(allowance ?? 0n)} {symbol}
          </span>
        )}
        {(reason || problem) && (
          <div role="status" className="text-sm">
            {reason || problem}
          </div>
        )}
        {mode === "Sell" && (
          <button className="btn btn-outline" disabled={!ready || approved} onClick={() => submit("Approve")}>
            Approve tokens
          </button>
        )}
        <button className="btn btn-primary" disabled={!ready || needsApproval} onClick={() => submit(mode)}>
          {busy ? "Waiting for transaction..." : mode + " tokens"}
        </button>
        {isOwner && (
          <button
            className="btn btn-outline"
            disabled={!connected || busy || !stockEth}
            onClick={() => submit("Withdraw")}
          >
            Withdraw vendor ETH
          </button>
        )}
        <Link className="link text-center" href="/events">
          View purchase and sale history
        </Link>
      </div>
    </div>
  );
};
export default TokenVendor;
