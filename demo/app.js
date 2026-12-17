const $ = selector => document.querySelector(selector);
const tabs = [...document.querySelectorAll('nav button')];
const input = $('input');
const modal = $('dialog');
const key = 'daily-widget-demo-v1';
let saved = [], interests = [], category = '전체', library = false, current, timer;
try {
    const state = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(state?.saved)) saved = news.filter(a => state.saved.includes(a.id)).map(a=>a.id);
    if (Array.isArray(state?.interests)) interests = state.interests;
} catch { /* 저장소가 차단된 환경에서도 체험할 수 있다. */ }

function persist(message) {
    try { localStorage.setItem(key, JSON.stringify({saved,interests})); }
    catch { message = '저장소가 차단되어 현재 화면에서만 유지돼요.'; }
    (modal.open ? modal : document.body).append($('[role=status]'));
    $('[role=status]').textContent = message;
    clearTimeout(timer);
    timer = setTimeout(()=> $('[role=status]').textContent = '',2300);
}

function bookmark(id) {
    const active = saved.includes(id);
    return `<button class="save" data-save="${id}" aria-label="${active?'보관 취소':'기사 보관'}" aria-pressed="${active}">
        <svg viewBox="0 0 24 24"><path d="M5 4Q5 3 6 3H18Q19 3 19 4V21L12 16L5 21Z"/></svg></button>`;
}
function card(a, lead=false) {
    return `<article>${illustration(a.id)}<div class="copy">
        <small>${lead?'오늘의 추천　·　':''}${a.category}　·　예시 기사</small>
        <h2><button data-read="${a.id}">${a.title}</button></h2>
        ${lead?'<p>'+a.summary+'</p><b>기사 읽기　→</b>':a.tags.map(t=>'#'+t).join('　')}
        </div>${bookmark(a.id)}</article>`;
}

function render() {
    tabs.forEach((t,i)=>t.setAttribute('aria-pressed', Boolean(i)===library));
    $('#count').textContent = saved.length;
    $('#filters').innerHTML = ['전체',...new Set(news.map(a=>a.category))].map(c=>
        `<button aria-pressed="${category===c}">${c}</button>`).join('');
    const q = input.value.trim().toLowerCase();
    const score = a=>a.tags.filter(t=>interests.includes(t)).length;
    const list = news.filter(a=>(!library||saved.includes(a.id)) &&
        (category==='전체'||category===a.category) && [a.title,...a.tags].some(s=>s.toLowerCase().includes(q)));
    if (!library) list.sort((a,b)=>score(b)-score(a));
    const lead = !library && !q && category==='전체';
    $('#hero').innerHTML = lead?card(list.shift(),true):'';
    $('h1').textContent = (q?'검색 결과':library?'보관함':interests.length?'관심 키워드순':'더 읽을 기사')+'  '+list.length;
    $('#prefs').textContent = interests.length?'관심 키워드 · '+interests.length:'관심 키워드 설정';
    $('section').innerHTML = list.map(a=>card(a)).join('') ||
        `<div class="empty">${library&&!saved.length?'북마크 아이콘을 눌러 기사를 보관해 보세요.':'조건에 맞는 기사가 없어요.'}<br><button id="reset">전체 뉴스 보기</button></div>`;
}
modal.onclose = () => {
    if (!$('dialog [role=status]')) return;
    $('[role=status]').textContent = '';
    document.body.append($('[role=status]'));
};
function openArticle(id) {
    current = id;
    const a = news[id];
    $('#detail').innerHTML = `<small>${a.category} · 예시 기사</small><h2 id="title">${a.title}</h2>
        <p>${a.summary}</p><div class="meta">${a.tags.map(t=>'#'+t).join('　')}${bookmark(id)}</div>
        <h3>함께 읽을 기사</h3><small>예시 벡터의 코사인 유사도가 0.7을 넘는 기사예요.</small>
        ${a.related.map(i=>`<button class="related" data-read="${i}">${news[i].title}　↗</button>`).join('')}`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    $('form button').focus();
}
function home(showSaved) {
    library = showSaved;
    input.value = '';
    category = '전체';
    render();
}
input.oninput = render;
tabs.forEach((t,i)=>t.onclick=()=>home(Boolean(i)));
$('#prefs').onclick = ()=>{
    const tags = [...new Set(news.flatMap(a=>a.tags))];
    $('#detail').innerHTML = `<h2 id="title">관심 키워드</h2><p>선택한 키워드가 많이 겹치는 기사를 피드에서 먼저 보여드려요.</p>
        <div class="topics">${tags.map(t=>`<button aria-pressed="${interests.includes(t)}">${t}</button>`).join('')}</div>
        <button id="apply">피드에 적용</button>`;
    modal.showModal();
};
document.addEventListener('click', e=>{
    const b = e.target.closest('button');
    if (!b) return;
    if (b.closest('#filters')) {
        category = b.textContent;
        render();
        $('#filters [aria-pressed=true]').focus();
    } else if (b.closest('.topics')) b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
    else if (b.id==='apply') {
        interests = [...document.querySelectorAll('.topics [aria-pressed=true]')].map(t=>t.textContent);
        modal.close();
        home(false);
        persist('피드에 적용했어요.');
    } else if (b.id==='reset') home(false);
    else if (b.dataset.read) openArticle(Number(b.dataset.read));
    else if (b.dataset.save) {
        const id = Number(b.dataset.save);
        const remove = saved.includes(id);
        saved = remove?saved.filter(i=>i!==id):[...saved,id];
        persist(remove?'보관함에서 뺐어요.':'보관함에 저장했어요.');
        render();
        if (modal.open) $('.meta .save').outerHTML = bookmark(current);
        ($(modal.open?'.meta .save':'[data-save="'+id+'"]')||tabs[1]).focus({preventScroll:true});
    }
});
render();
