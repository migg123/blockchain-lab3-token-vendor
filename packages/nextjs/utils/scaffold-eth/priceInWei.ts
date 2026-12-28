import { parseEther } from "viem";

export function multiplyTo1e18(tokens: string | bigint) {
  const value = tokens.toString().trim();
  if (!/^\d+(\.\d{1,18})?$/.test(value)) return 0n;
  return parseEther(value);
}

export function getTokenPrice(tokens: string | bigint, tokensPerEth?: bigint) {
  const tokensMultiplied = multiplyTo1e18(tokens);

  if (!tokensPerEth || tokensMultiplied % tokensPerEth !== 0n) return 0n;
  return tokensMultiplied / tokensPerEth;
}
