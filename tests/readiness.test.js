import assert from 'node:assert/strict';
import test from 'node:test';
import { assessReadiness } from '../src/engine/readiness.js';

test('reports no criteria as needing human review', () => {
  assert.deepEqual(assessReadiness({ requirements: [], evidence: [] }), {
    status: 'needs-review',
    requirementCount: 0,
    unresolvedCount: 0,
    checks: []
  });
});

test('marks missing evidence as not found rather than failed', () => {
  const result = assessReadiness({
    requirements: [{ text: 'Acceptance condition' }],
    evidence: []
  });

  assert.equal(result.status, 'evidence-incomplete');
  assert.equal(result.checks[0].status, 'not-found');
});

test('labels linked evidence as unverified, not passed', () => {
  const result = assessReadiness({
    requirements: [{ text: 'Acceptance condition' }],
    evidence: [{ requirementIndex: 0, sourceUrl: 'https://example.test/test' }]
  });

  assert.equal(result.status, 'evidence-linked-unverified');
  assert.equal(result.checks[0].status, 'evidence-linked-unverified');
});
