const { rankRelated } = require('../utils/relatedNews');

const candidates = [
    ['전기차 충전소 확충', '[4,3]'],
    ['이번 주말 공연 소식', '[0,1]'],
    ['배터리 수명 늘리는 기술', '[1,0]'],
    ['벡터 생성 대기 중인 기사', null],
    ['저장 데이터가 손상된 기사', '[1,']
].map(([title, embeddingVector], id) => ({ id, title, embeddingVector }));

console.log('기준 기사  |  전기차 배터리 연구 동향 (가상 기사 · 예제 벡터)');
console.log('후보 5개에서 코사인 유사도 0.7을 초과한 기사');
for (const article of rankRelated([1, 0], candidates)) {
    console.log(article.similarity.toFixed(2), article.title);
}
