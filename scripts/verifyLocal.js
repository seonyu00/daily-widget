const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');

async function call(path, status=200, token, body, method=body ? 'POST' : 'GET') {
    const headers = {'Content-Type':'application/json'};
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch('http://127.0.0.1:5001/api/' + path, {method,headers,body:JSON.stringify(body)});
    console.log(method,path,response.status);
    assert.equal(response.status,status);
    return response.json();
}

async function verify() {
    assert.equal(process.env.DW_LOCAL_DEMO, '1', '격리 데모 서버에서만 DW_LOCAL_DEMO=1로 실행하세요.');
    const data = await call('news?limit=9');
    assert.equal(data.totalNews,12);
    assert.equal(data.news.length,9);
    assert.ok(data.news.every(item => item.originalUrl.startsWith('http://127.0.0.1:8080/sample.html#')));
    assert.equal((await call('news?page=2&limit=9')).news.length,3);
    assert.equal((await call('news?keyword=위성')).totalNews,3);
    assert.equal((await call('news?category=IT%2F과학')).totalNews,3);
    assert.equal((await call('news?keyword=not-found-123')).totalNews,0);
    assert.equal((await call('trends/popular')).topics.length,5);
    const path='news/'+data.news[0].id;
    assert.equal((await call(path+'/related')).relatedNews.length,4);
    await call(path+'/bookmark',401,null,{});
    const accounts=[];
    for (let i=0;i<2;i++) {
        const account={username:'test'+i,email:randomUUID()+'@example.org',password:randomUUID()};
        accounts.push(account);
        await call('users/register',201,null,account);
        account.token=(await call('users/login',200,null,account)).token;
        assert.ok(account.token);
    }
    const [a,b]=accounts;
    await call('users/me',200,a.token);
    await call(path+'/bookmark',201,a.token,{});
    const saved = token=>call('users/me/bookmarks',200,token);
    assert.equal((await saved(a.token)).news.length,1);
    assert.equal((await saved(b.token)).news.length,0);
    assert.equal((await call('news',200,a.token)).news[0].isBookmarked,true);
    await call(path+'/bookmark',200,a.token,{});
    assert.equal((await saved(a.token)).news.length,0);
    await call('users/me/interests',200,a.token,{interests:['위성']},'PUT');
    assert.deepEqual((await call('users/me/interests',200,a.token)).interests,['위성']);
    await call('users/me/recommendations/keywords',200,a.token);
    const sorted = await call('news?user_interests=위성',200,a.token);
    assert.ok(sorted.news.slice(0,3).every(n => n.keywordsForDisplay.includes('위성')));
}
verify().catch(e=>{console.error(e.message);process.exitCode=1});
