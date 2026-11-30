// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * Sandbox scaffold only — NOT production.
 * LICH30: addPoints is owner-gated (was public mint → anyone could inflate points).
 * No deposit / no payable paths.
 */
contract ShareToken {
  address public owner;
  mapping(address => uint256) public points;
  event Shared(address indexed user, uint256 pointsAdded);
  event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

  constructor() {
    owner = msg.sender;
    emit OwnershipTransferred(address(0), msg.sender);
  }

  modifier onlyOwner() {
    require(msg.sender == owner, "ShareToken: not owner");
    _;
  }

  function transferOwnership(address newOwner) external onlyOwner {
    require(newOwner != address(0), "ShareToken: zero owner");
    emit OwnershipTransferred(owner, newOwner);
    owner = newOwner;
  }

  function addPoints(address user, uint256 amount) external onlyOwner {
    require(user != address(0), "ShareToken: zero user");
    require(amount > 0, "ShareToken: zero amount");
    points[user] += amount;
    emit Shared(user, amount);
  }
}
