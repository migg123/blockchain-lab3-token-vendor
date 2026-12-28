import { artifacts, deployScript } from "../rocketh/deploy.js";
import { parseEther } from "viem";

/**
 * Deploys a contract named "Vendor" using the deployer account.
 */
export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;
    const yourToken = env.get<typeof artifacts.YourToken.abi>("YourToken");

    const vendor = await env.deploy("Vendor", {
      account: deployer,
      artifact: artifacts.Vendor,
      args: [yourToken.address],
    });

    // A repeat deployment must not top up the inventory or change ownership.
    if (vendor.newlyDeployed) {
      await env.execute(yourToken, {
        functionName: "transfer",
        args: [vendor.address, parseEther("1000")],
        account: deployer,
      });
    }
  },
  { tags: ["Vendor"], dependencies: ["YourToken"] },
);
