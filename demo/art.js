// 기사 주제별로 하늘, 지형과 관측 장비를 조합한다.
function illustration(id) {
    const repeat = (n, draw) => Array.from({length:n}, (_,i)=>draw(i)).join('');
    const space = [0,4,5,8,11].includes(id);
    const [sky,haze,far,near] = [
        ['#141944','#6263e6','#35379b','#171b55'],
        ['#ffad81','#ffe8bc','#d76847','#72323b'],
        ['#59b8ce','#fff4cb','#319591','#11576a'],
        ['#f99b87','#ffdfb8','#61886c','#20565a'],
        ['#34265f','#cb85bd','#60488a','#241c4e'],
        ['#0f425b','#57b7ad','#206475','#103349']
    ][id%6];
    const windmill = (x,y,size) => `<g transform="translate(${x} ${y}) scale(${size})" fill="white">
        <path d="M-2 0h4l4 148h-12z"/>${repeat(3,i=>`<path transform="rotate(${i*120+x})" d="M0 0Q-12 -30 0 -102L4 -12Z"/>`)}<circle r="6"/></g>`;
    const satellite = `<g transform="translate(267 135) rotate(-26)" stroke="#171c55" stroke-width="3">
        ${repeat(2,i=>`<g transform="scale(${i?-1:1} 1)"><path d="M0 0h55" stroke="#ffbf67" stroke-width="9"/>
        <rect x="46" y="-27" width="91" height="54" rx="4" fill="#444bd1" stroke="#bfeeff"/>
        <path d="M46 0h91m-70 -27v54m24 -54v54m24 -54v54" stroke="#9dcfff" stroke-width="2"/></g>`)}
        <rect x="-30" y="-33" width="60" height="66" rx="7" fill="#ffae4d"/>
        <path d="M-30 -21h60v13h-60M-30 14h60v12h-60" fill="#fff4ce"/>
        <path d="M0 33v17M-30 49a30 22 0 0 0 60 0Z" fill="#eaf3ff"/></g>`;
    const city = repeat(7,i=>`<g transform="translate(${i*89-12} ${135+(i*41+id*21)%82})">
        <path fill="${far}" d="M0 200V0l40 -32 41 32v200Z"/><path fill="${near}" d="M55 200V-20L81 0v200Z"/>
        ${repeat(6,j=>`<rect x="${9+j%2*21}" y="${8+Math.floor(j/2)*33}" width="13" height="23" rx="6" fill="#ffe9b4"/>`)}</g>`);
    return `<svg class="art" viewBox="0 0 600 320" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <defs><linearGradient id="sky${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient></defs>
        <rect width="600" height="320" fill="url(#sky${id})"/>
        ${space?repeat(76,i=>`<circle cx="${i*173%600}" cy="${i*i*47%258}" r="${1+i%4*.36}" fill="white" opacity=".72"/>`):''}
        <circle cx="${space?426:140+id*91%320}" cy="122" r="${space?87:63}" fill="${space?'#f4f1ff':'#fff3d4'}"/>
        ${space?`<path d="M426 35a87 87 0 0 1 0 174Q545 124 426 35" fill="#cecbff"/>
        <ellipse cx="353" cy="142" rx="250" ry="48" transform="rotate(-19 353 142)" stroke="white" opacity=".6" fill="none"/>`:''}
        <path d="M0 210L99 162 218 219 339 186 432 236 554 157 600 181V320H0Z" fill="${far}"/>
        ${space?(id===8?'':satellite):[2,7,9].includes(id)?windmill(134,151,.67)+windmill(330,109,1.18)+windmill(494,178,.56):city}
        <path d="M0 239Q145 185 313 255T600 213V320H0Z" fill="${near}"/>
        <path d="M0 290Q206 350 600 251V320H0Z" fill="${sky}" opacity=".48"/></svg>`;
}
