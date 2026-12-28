import test from 'node:test'
import assert from 'node:assert/strict'
import { sample, shiftInvoice } from '../src/model.mjs'
import { replay } from '../src/replay.mjs'

test('Friday rent is the first lost payment when the invoice arrives next Monday', async () => {
  const plan = sample()
  const booked = await replay(plan)
  const later = await replay(shiftInvoice(plan))
  const friday = booked.days[4]
  const rent = friday.receipts.find(r => r.action.id === 'rent')
  assert.equal(rent.status, 'success')
  assert.equal(rent.before.USDC, 2650000000n)
  assert.equal(rent.after.USDC, 1250000000n)
  const missed = later.days[4].receipts.find(r => r.action.id === 'rent')
  assert.equal(missed.status, 'reverted')
  assert.equal(missed.reason, 'InsufficientBalance')
  assert.equal(missed.before.USDC, 850000000n)
  assert.deepEqual(missed.before, missed.after)
  assert.deepEqual(later.days.flatMap(d => d.receipts.filter(r => r.status === 'reverted').map(r => r.action.id)), ['rent'])
  assert.equal(later.days[7].balances.USDC, 2650000000n)
  assert.equal(friday.balances.USDC, 1250000000n)
})
