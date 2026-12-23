import test from 'node:test';
import assert from 'node:assert/strict';
import * as easings from '../src/easings.js';

test('every easing starts at exactly 0 and ends at exactly 1', () => {
    for (const [name, easing] of Object.entries(easings)) {
        assert.equal(easing(0) + 0, 0, name);
        assert.equal(easing(1), 1, name);
    }
});
