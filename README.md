# Blockchain Lab 3 | #2 Token Vendor

[SpeedRun Ethereum](https://speedrunethereum.com/challenge/token-vendor) | [Vendor](https://sepolia.etherscan.io/address/0x242dadf92E508EffCDBa3Ba36F4148e945151d78#code) | [YourToken](https://sepolia.etherscan.io/address/0x376d2A5A2483D66a7bB17BC7477d9d1897C6BA5a#code)

YourToken mints 1,000 GLD once. The Vendor buys and sells at 100 GLD per ETH. The frontend uses Hardhat locally and Sepolia in production.

## Sepolia

| Contract | Address | Deployment |
| --- | --- | --- |
| Vendor | 0x242dadf92E508EffCDBa3Ba36F4148e945151d78 | [Transaction](https://sepolia.etherscan.io/tx/0xb5c0d70181d344c3f8b5f22bf2db53e5512adc13b735ae9fec95759d7d11423f) |
| YourToken | 0x376d2A5A2483D66a7bB17BC7477d9d1897C6BA5a | [Transaction](https://sepolia.etherscan.io/tx/0x6c59ecc36aa0b35cfbf6d368c6504c63d4605493c384e73d2cb5a31ac761f8e8) |

1. Use the deployer wallet on Sepolia. If Vendor holds zero GLD and the deployer holds all 1,000 GLD, choose **Fill vendor inventory**. Check the recipient against the Vendor address above. Confirm **Transfer tokens** once. This is an ERC-20 transfer from YourToken.
2. In Buy enter 0.1 GLD (0.001 Sepolia ETH). Test Transfer with a second wallet. To sell, approve only the desired amount, then click Sell. The Events page shows purchases and sales. Owner withdrawal removes the ETH reserve used for buybacks.
3. For Etherscan use Solidity Standard JSON Input, compiler v0.8.20+commit.a1b79de6, MIT. YourToken takes no arguments. Vendor takes the ABI-encoded YourToken address below. Submit the Vendor link and the live frontend URL to SpeedRun.

Vendor constructor (hex without 0x)

    000000000000000000000000376d2a5a2483d66a7bb17bc7477d9d1897c6ba5a

## Local

Use Node.js 24 and Corepack. From the project root, run corepack yarn install --immutable and corepack yarn test. Use separate terminals for corepack yarn chain, corepack yarn deploy and corepack yarn start. Local deployment transfers the initial supply to Vendor automatically.

For the existing Sepolia deployment use NEXT_PUBLIC_NETWORK=sepolia during development. For a public frontend run corepack yarn vercel --prod at the repository root. To regenerate the compiler input use corepack yarn compile and extract the input object from packages/hardhat/artifacts/build-info/*.json (exclude *.output.json).
