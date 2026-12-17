// 명시적으로 지정한 로컬 데모 DB에만 예제 기사를 추가한다.
const url = new URL(process.env.DATABASE_URL_DEV);
if (process.env.NODE_ENV !== 'development' || url.hostname !== '127.0.0.1' ||
    url.pathname !== '/widget' || url.port !== '33519') {
    throw new Error('데모 전용 DB 주소를 확인하세요.');
}
const db = require('../models');
const samples = require('../frontend/sample.json');

async function seed() {
    await db.sequelize.transaction(async transaction => {
        if (await db.NewsArticle.count({transaction}) || await db.TrendingTopic.count({transaction})) {
            throw new Error('기사와 인기 토픽이 없는 데모 DB에서만 실행할 수 있습니다.');
        }
        const topics = new Map();
        for (const [i,[category,title,content,tags,group]] of samples.entries()) {
            const vector = [0,0,0];
            vector[group] = 1;
            const article = await db.NewsArticle.create({
                category, title, content, sourceName: '데모 뉴스', isSummarized: true,
                publishedDate: new Date(Date.now() - i * 3600000),
                originalUrl: 'http://127.0.0.1:8080/sample.html#' + i,
                embeddingVector: JSON.stringify(vector)
            }, {transaction});
            await db.Summary.create({articleId:article.id, summaryText:content}, {transaction});
            for (const keywordText of tags.split(',')) {
                topics.set(keywordText, (topics.get(keywordText) || 0) + 1);
                await db.Keyword.create({articleId:article.id, keywordText}, {transaction});
            }
        }
        const ranked = [...topics].sort((a,b) => b[1]-a[1]).slice(0,5);
        await db.TrendingTopic.bulkCreate(ranked.map(([topic,score],i)=>({topic,score,rank:i+1})), {transaction});
    });
}
seed().then(()=>console.log('가상 기사', samples.length, '건 저장')).catch(e=>{
    console.error(e.message);
    process.exitCode = 1;
}).finally(()=>db.sequelize.close());
