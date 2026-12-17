// 실제 개발 환경의 DB와 AI 키를 사용하지 않는다.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL_TEST = 'mysql://localhost:1/widget_test';
process.env.GEMINI_API_KEY = '';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const bcrypt = require('bcryptjs');
const { UserBookmark, NewsArticle } = require('../models');
const { updateUserPassword } = require('../controllers/userController');
const { toggleBookmark } = require('../controllers/bookmarkController');

function response() {
    return {
        status(code) { this.code = code; return this; },
        json(data) { this.data = data; }
    };
}

test('비밀번호 저장이 실패하면 성공으로 표시하지 않는다', async t => {
    const res = response();
    const user = {
        password: await bcrypt.hash('current-test', 4),
        async save() { throw new Error('모의 DB 오류'); }
    };
    t.mock.method(console, 'error', () => {});
    await updateUserPassword({ user, body: { currentPassword: 'current-test', newPassword: 'changed-test' } }, res);
    assert.equal(res.code, 500);
    assert.equal(res.data.success, false);
});

test('인증 없는 북마크 요청은 저장 전에 거절한다', async t => {
    const app = express();
    app.use('/api/news', require('../routes/newsRoutes'));
    const server = app.listen(0, '127.0.0.1');
    t.after(() => server.close());
    await require('node:events').once(server, 'listening');
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/news/42/bookmark', { method: 'POST' });
    assert.equal(res.status, 401);
    assert.equal((await res.json()).success, false);
});

test('같은 기사도 사용자별로 독립적으로 저장하고 취소한다', async t => {
    const keys = new Set();
    const key = ({userId, articleId}) => userId + '/' + articleId;
    t.mock.method(UserBookmark, 'findOne', async ({where}) =>
        keys.has(key(where)) ? { destroy: async () => keys.delete(key(where)) } : null);
    t.mock.method(UserBookmark, 'create', async row => keys.add(key(row)));
    for (const [id, status] of [[1,201],[2,201],[1,200]]) {
        const res = response();
        await toggleBookmark({user:{id}, params:{articleId:42}}, res);
        assert.equal(res.code, status);
    }
    assert.deepEqual([...keys], ['2/42']);
});

test('대상 기사에 벡터가 없으면 후보 조회 없이 빈 목록을 반환한다', async t => {
    t.mock.method(NewsArticle, 'findByPk', async () => ({embeddingVector:null}));
    const find = t.mock.method(NewsArticle, 'findAll', async () => []);
    const res = response();
    await require('../controllers/newsController').getRelatedNews({params:{articleId:'1'}},res);
    assert.equal(find.mock.callCount(), 0);
    assert.deepEqual(res.data.relatedNews, []);
});

test('같은 URL의 기사를 다시 받으면 새 기사로 세지 않는다', async t => {
    const urls = new Set();
    t.mock.method(NewsArticle, 'findOrCreate', async ({where, defaults}) => {
        assert.deepEqual(where, {originalUrl: defaults.originalUrl});
        const created = !urls.has(where.originalUrl);
        urls.add(where.originalUrl);
        return [defaults, created];
    });
    const { saveArticlesToDB } = require('../services/newsFetcherService');
    const item = {originalUrl:'https://example.org/news/1', title:'테스트 기사'};
    const counts = await saveArticlesToDB([item, {...item, title:'수정한 제목'}]);
    assert.deepEqual(counts, {savedCount:1, skippedCount:1});
});

test('AI 키가 없으면 외부 호출 및 DB 조회 없이 처리를 보류한다', async t => {
    t.mock.method(console, 'error', () => {});
    const find = t.mock.method(NewsArticle, 'findAll', async () => []);
    const service = require('../services/aiProcessorService');
    assert.deepEqual(await service.processUnprocessedArticles(), {processedCount:0});
    assert.equal(find.mock.callCount(), 0);
});

test('손상된 벡터가 섞여도 API는 정상 추천 결과를 반환한다', async t => {
    t.mock.method(NewsArticle, 'findByPk', async () => ({embeddingVector:'[1,0]'}));
    t.mock.method(NewsArticle, 'findAll', async options => {
        assert.equal(options.limit, 500);
        return [{id:2, embeddingVector:'['}, {id:3, embeddingVector:'[1,0]'}];
    });
    const res = response();
    await require('../controllers/newsController').getRelatedNews({params:{articleId:'1'}}, res);
    assert.equal(res.code, 200);
    assert.deepEqual(res.data.relatedNews.map(n => n.id), [3]);
});
