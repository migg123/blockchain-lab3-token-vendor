pragma solidity 0.8.20; //Do not change the solidity version as it negatively impacts submission grading
// SPDX-License-Identifier: MIT

import "@openzeppelin/contracts/access/Ownable.sol";
import "./YourToken.sol";

contract Vendor is Ownable {
    error InvalidEthAmount();
    error InsufficientVendorTokenBalance(uint256 available, uint256 required);
    error InvalidTokenAmount();
    error InsufficientVendorEthBalance(uint256 available, uint256 required);
    error EthTransferFailed(address to, uint256 amount);

    event BuyTokens(address indexed buyer, uint256 amountOfETH, uint256 amountOfTokens);
    event SellTokens(address indexed seller, uint256 amountOfTokens, uint256 amountOfETH);

    YourToken public immutable yourToken;
    uint256 public constant tokensPerEth = 100;

    constructor(address tokenAddress) Ownable(msg.sender) {
        yourToken = YourToken(tokenAddress);
    }

    function buyTokens() external payable {
        if (msg.value == 0) revert InvalidEthAmount();

        uint256 amount = msg.value * tokensPerEth;
        uint256 available = yourToken.balanceOf(address(this));
        if (available < amount) revert InsufficientVendorTokenBalance(available, amount);

        yourToken.transfer(msg.sender, amount);
        emit BuyTokens(msg.sender, msg.value, amount);
    }

    function withdraw() external onlyOwner {
        _pay(msg.sender, address(this).balance);
    }

    function sellTokens(uint256 amount) external {
        // Only accept amounts that can be exchanged for an exact number of wei.
        if (amount == 0 || amount % tokensPerEth != 0) revert InvalidTokenAmount();

        uint256 payment = amount / tokensPerEth;
        uint256 available = address(this).balance;
        if (available < payment) revert InsufficientVendorEthBalance(available, payment);

        // The fixed OpenZeppelin token spends the caller's allowance before any ETH leaves.
        yourToken.transferFrom(msg.sender, address(this), amount);
        _pay(msg.sender, payment);
        emit SellTokens(msg.sender, amount, payment);
    }

    function _pay(address to, uint256 amount) private {
        (bool sent, ) = payable(to).call{value: amount}("");
        if (!sent) revert EthTransferFailed(to, amount);
    }
}
