// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// Synthetic ledger for one pocket. Token 0 has six decimal places, token 1
/// has eighteen. The schedule supplies the modeled clock in UTC seconds.
/// Deliberately permissionless. Only for ephemeral local testing.
contract Pocket {
    uint256[2] private funds;
    error InsufficientBalance(uint256 available, uint256 requested);
    error QuoteExpired(uint256 deadline, uint256 scheduled);
    event Changed(uint256 usdc, uint256 weth);
    function balances() external view returns (uint256, uint256) {
        return (funds[0], funds[1]);
    }
    function seed(uint256 usdc, uint256 weth) external {
        funds = [usdc, weth];
        emit Changed(usdc, weth);
    }
    function receiveFunds(uint8 asset, uint256 amount) external {
        funds[asset] += amount;
        emit Changed(funds[0], funds[1]);
    }
    function pay(uint8 asset, uint256 amount) external {
        debit(asset, amount);
        emit Changed(funds[0], funds[1]);
    }
    function convert(uint8 asset, uint256 amount, uint256 output, uint256 scheduled, uint256 deadline) external {
        if (scheduled > deadline) revert QuoteExpired(deadline, scheduled);
        debit(asset, amount);
        funds[1-asset] += output;
        emit Changed(funds[0], funds[1]);
    }
    function debit(uint8 asset, uint256 amount) private {
        if (funds[asset] < amount) revert InsufficientBalance(funds[asset], amount);
        funds[asset] -= amount;
    }
}
