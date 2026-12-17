const { cosineSimilarity } = require('./vectorUtils');

// 손상된 한 행 때문에 나머지 추천까지 사라지지 않도록 읽는 시점에 검사한다.
function parseVector(value) {
    if (!value) return null;
    try {
        const vector = JSON.parse(value);
        return Array.isArray(vector) && vector.length && vector.every(Number.isFinite)
            ? vector : null;
    } catch {
        return null;
    }
}

function rankRelated(target, articles) {
    const matches = [];
    for (const article of articles) {
        const vector = parseVector(article.embeddingVector);
        if (!vector || vector.length !== target.length) continue;
        const similarity = cosineSimilarity(target, vector);
        if (!Number.isFinite(similarity) || similarity <= 0.7) continue;
        const { id, title, imageUrl, sourceName, originalUrl } = article;
        matches.push({ id, title, imageUrl, sourceName, originalUrl, similarity });
    }
    return matches.sort((a, b) => b.similarity - a.similarity).slice(0, 5);
}

module.exports = { parseVector, rankRelated };
