(() => {
  'use strict';
  const tabs = {matches:'Matches',standings:'Standings',team:'Team plan',streams:'Stream fields'};
  const fields = ['Main field','Field 3','Field 4'];
  const divisions = ['Elite','Competitive','Women','CoEd','Leisure'];
  const esc = value => String(value).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
  const name = s => s === 'CoEd' ? 'Co-Ed' : s;
  const choices = (values,all) => '<option value="">'+all+'</option>'+values.map(v=>'<option value="'+esc(v)+'">'+esc(name(v))+'</option>').join('');
  const unique = arr => [...new Set(arr)].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  let data, pending, sequence=0;
  window.openArchive = async mode => {
    const root = document.getElementById('archive');
    if (!root) return;
    const generation = ++sequence;
    if (!data) {
      root.innerHTML = '<p role="status">Loading 2026 results…</p>';
      try {
        pending ||= fetch('./archive.json').then(r=>{ if (!r.ok) throw Error(); return r.json(); });
        data = await pending;
      } catch {
        pending = null;
        if (generation !== sequence) return;
        root.innerHTML = '<p role="alert">Results could not be loaded.</p><button class="ar-more" type="button">Try again</button>';
        root.querySelector('button').onclick = () => window.openArchive(mode);
        return;
      }
    }
    if (generation !== sequence) return;
    const {matches,standings} = data;
    const teams = unique(matches.flatMap(m=>[m.h,m.a,...m.r]));
    const streams = matches.filter(m=>fields.includes(m.f));
    let current, source, limit, page;
    const get = selector => root.querySelector(selector);
    root.innerHTML = '<div role="group" aria-label="Archive view" class="ar-nav">'+Object.entries(tabs).map(([m,title])=>'<button type="button" data-mode="'+m+'">'+title+'</button>').join('')+'</div><div class="ar-filters"></div><div class="ar-info" role="status"></div><div class="ar-list"></div><button hidden class="ar-more" type="button">Show more</button>';
    const controls=get('.ar-filters'), list=get('.ar-list'), more=get('.ar-more');
    function change(next) {
      current = next;
      root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===next)));
      page = next==='standings'?3:8;
      source = next==='standings'?standings:next==='streams'?streams:matches;
      const select = (label,id,opts)=>'<label>'+label+'<select id="ar-'+id+'">'+opts+'</select></label>';
      controls.innerHTML = '<label>Search team<input id="ar-search" type="search" autocomplete="off" placeholder="Team name"></label>' +
        (next==='team' ? select('Team','team',choices(teams,'Select a team')) :
        select('Division','div',choices(divisions,'All divisions'))+
        (next==='streams'?select('Stream field','field',choices(fields,'All stream fields')):select('Group','group','')));
      updateGroups();
      render();
    }
    function updateGroups(){
      const group = get('#ar-group');
      if(!group) return;
      const d = get('#ar-div').value;
      group.innerHTML = choices(unique(source.filter(m=>!d||d===m.d).map(m=>m.g)),'All groups');
    }
    const groupName = m=>m.g.toLowerCase().startsWith(m.d.toLowerCase()+' ')?esc(m.g):esc(name(m.d))+' · '+esc(m.g);
    function fixture(m,team) {
      const role = team ? '<strong class="ar-role">'+(m.r.includes(team)?'Officiating':'Playing')+'</strong>':'';
      const when = m.t ? (m.t.startsWith('23')?'Sat 23':'Sun 24')+' May · '+m.t.slice(3)+' · '+esc(m.f) : 'Time and field unavailable';
      return '<div class="ar-game"><div class="ar-meta">'+role+'<span>'+when+'</span><span>'+groupName(m)+'</span></div><div class="ar-score"><span>'+esc(m.h)+'</span><strong>'+m.x+' – '+m.y+'</strong><span>'+esc(m.a)+'</span></div>'+
        (m.r.length?'<div class="ar-duty">Officiating team · '+m.r.map(esc).join(', ')+'</div>':'')+'</div>';
    }
    function table(m,match) {
      return '<table><caption>'+groupName(m)+'</caption><thead><tr>'+
        [['#','Position'],['Team','Team'],['P','Played'],['W','Wins'],['D','Draws'],['L','Losses'],['+/−','Score difference'],['Pts','Points']].map(([short,full])=>'<th scope="col" aria-label="'+full+'" title="'+full+'">'+short+'</th>').join('')+'</tr></thead><tbody>'+
        m.rows.filter(r=>match(r[1])).map(r=>'<tr>'+r.map((v,i)=>i===1?'<th scope="row">'+esc(v)+'</th>':'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    }
    function render(extend=false) {
      if(!extend) limit=page;
      const term=get('#ar-search').value.toLowerCase().trim();
      const match = value=>value.toLowerCase().includes(term);
      const value = id=>get('#ar-'+id)?.value;
      const team = value('team'), d = value('div'), g=value('group'), f=value('field');
      const filtered = source.filter(m=>{
        if(current==='team') return team&&(m.h===team||m.a===team||m.r.includes(team));
        if((d&&m.d!==d)||(g&&m.g!==g)||(f&&m.f!==f)) return false;
        return current==='standings'?m.rows.some(r=>match(r[1])):match(m.h)||match(m.a)||m.r.some(match);
      });
      if(current!=='team'&&current!=='standings') filtered.reverse();
      const noun = current==='standings'?'group':current==='team'?'assignment':'match';
      const count = filtered.length;
      const items=filtered.slice(0,limit);
      get('.ar-info').textContent = current==='team'&&!team ? 'Choose a team to see games and refereeing duties.' :
        items.length+' of '+count+' '+noun+(count===1?'':noun==='match'?'es':'s')+(current==='standings'?'':' · Copenhagen time');
      list.innerHTML = items.map(m=>current==='standings'?table(m,match):fixture(m,team)).join('') || (current==='team'&&!team?'':'<p>No results. Try another team or filter.</p>');
      more.hidden=limit>=count;
      if(extend) {
        const firstNew=list.children[limit-page];
        if(firstNew){firstNew.tabIndex=-1;firstNew.focus({preventScroll:true});firstNew.scrollIntoView({block:'nearest'});}
      }
    }
    root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>change(b.dataset.mode));
    controls.oninput=e=>{
      if(e.target.id!=='ar-search')return;
      if(current==='team'){
        const q=e.target.value.trim().toLowerCase();
        const subset=teams.filter(t=>t.toLowerCase().includes(q));
        const team=get('#ar-team');
        team.innerHTML=choices(subset,subset.length?'Select a team':'No matching teams');
        team.value=subset.find(n=>n.toLowerCase()===q)||(subset.length===1?subset[0]:'');
      }
      render();
    };
    controls.onchange=e=>{if(e.target.id==='ar-div')updateGroups(); if(e.target.tagName==='SELECT')render();};
    more.onclick=()=>{limit+=page;render(true);};
    change(Object.hasOwn(tabs,mode)?mode:'matches');
  };
})();
