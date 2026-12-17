const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseVector, rankRelated } = require('../utils/relatedNews');

const candidates = values => values.map((embeddingVector, id) => ({id, embeddingVector}));

test('잘못된 JSON, 빈 배열, 숫자가 아닌 원소를 제외한다', () => {
    for (const value of [null, '[', '[]', '{}', '[null]', '["1"]', '[1e999]']) {
        assert.equal(parseVector(value), null);
    }
});

test('0.7은 제외하고 초과한 후보만 반환한다', () => {
    const rows = candidates(['[7,7,1,1]', '[8,6,0,0]']);
    assert.deepEqual(rankRelated([1,0,0,0], rows).map(x => x.id), [1]);
});

test('손상된 후보, 영벡터, 차원이 다른 후보를 건너뛰고 순위를 유지한다', () => {
    const rows = candidates(['[4,3]', '[', '[0,0]', '[1]', '[1,0]', null]);
    const result = rankRelated([1,0], rows);
    assert.deepEqual(result.map(x => x.id), [4,0]);
    assert.ok(result.every(x => !('embeddingVector' in x)));
});

test('점수가 높은 다섯 건만 반환한다', () => {
    const rows = candidates([1,2,3,4,5,6].map(x => JSON.stringify([x,1])));
    assert.deepEqual(rankRelated([1,0], rows).map(x => x.id), [5,4,3,2,1]);
});
