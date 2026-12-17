const { rankRelated } = require('../utils/relatedNews');
const articles = require('../frontend/sample.json').map(([category,title,summary,tags,group],id) => ({
    id, title, category, summary, tags: tags.split(','),
    embeddingVector: JSON.stringify([0,1,2].map(i => Number(i === group)))
}));
const data = articles.map(({embeddingVector,...article}) => ({
    ...article,
    related: rankRelated(JSON.parse(embeddingVector), articles.filter(a => a.id !== article.id)).map(a => a.id)
}));
require('node:fs').writeFileSync(require('node:path').join(__dirname,'../demo/news.js'),
    'const news = ' + JSON.stringify(data,null,2) + ';\n');
