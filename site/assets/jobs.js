(function(){
'use strict';
var KEY='careerJobStatus.v1';
var CATS=[['','All roles'],['ai','AI engineer'],['de','Data engineer'],['fde','Forward deployed']];
var REGIONS=[['','Anywhere'],['india','India'],['remote','Remote'],['abroad','Abroad']];
var STATUSES=['','Saved','Applied','Skip','Stale'];
var st={};try{st=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
var f={cat:'',region:'',q:'',fresh:false,hideSkip:true,hideStale:true,closed:false,sort:'score',dir:-1};
var data={jobs:[],sources:[]};
var $=function(id){return document.getElementById(id)};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function safeUrl(u){return /^https?:\/\//i.test(u||'')?u:null}
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}if(window.Sync)Sync.changed('jobs')}
if(window.Sync)Sync.register('jobs',function(){var by={};data.jobs.forEach(function(j){by[j.id]=j});
  return {jobs:Object.keys(st).map(function(id){var j=by[id]||{};return {id:id,status:st[id],company:j.company||'',title:j.title||'',category:j.category||'',location:j.location||'',url:safeUrl(j.url)||''}})}});
function daysAgo(s){if(!s)return 9999;var d=new Date(s);return isNaN(d)?9999:(Date.now()-d.getTime())/864e5}
// ---- search links
var SEARCH_TERMS={ai:['AI engineer','LLM engineer','applied AI engineer'],de:['data engineer'],fde:['forward deployed engineer']};
function links(){
  var box=$('links');
  [['ai','AI engineer'],['de','Data engineer'],['fde','Forward deployed engineer']].forEach(function(c){
    var term=SEARCH_TERMS[c[0]][0],q=encodeURIComponent(term),qp=term.replace(/ /g,'+');
    [['LinkedIn, India','https://www.linkedin.com/jobs/search/?keywords='+q+'&location=India&f_TPR=r86400&sortBy=DD'],
     ['LinkedIn, remote','https://www.linkedin.com/jobs/search/?keywords='+q+'&f_WT=2&f_TPR=r86400&sortBy=DD'],
     ['Naukri','https://www.naukri.com/'+term.toLowerCase().replace(/ /g,'-')+'-jobs-in-bengaluru?jobAge=1'],
     ['Indeed India','https://in.indeed.com/jobs?q='+qp+'&l=India&fromage=1&sort=date'],
     ['Google Jobs','https://www.google.com/search?q='+qp+'+jobs+india&ibp=htl;jobs']].forEach(function(l){
      var a=el('a','',c[1]+' · '+l[0]);a.href=l[1];a.target='_blank';a.rel='noopener noreferrer';box.appendChild(a)})});
  var g=el('a','','GCC job board (iworkatgcc.com)');g.href='https://iworkatgcc.com';g.target='_blank';g.rel='noopener noreferrer';box.appendChild(g)}
// ---- filters
function chips(host,list,key){var w=el('span');list.forEach(function(x){var b=el('button','chip'+(f[key]===x[0]?' on':''),x[1]);b.onclick=function(){f[key]=x[0];draw()};w.appendChild(b)});host.appendChild(w)}
function toggle(host,key,label){var b=el('button','chip'+(f[key]?' on':''),label);b.onclick=function(){f[key]=!f[key];draw()};host.appendChild(b)}
function filters(){var h=$('filters');h.innerHTML='';chips(h,CATS,'cat');chips(h,REGIONS,'region');
  toggle(h,'fresh','New in 7 days');toggle(h,'hideSkip','Hide skipped');toggle(h,'hideStale','Hide stale (posting gone)');toggle(h,'closed','Show closed');
  var q=el('input');q.type='search';q.placeholder='Search company or role';q.value=f.q;q.oninput=function(){f.q=q.value;rows()};h.appendChild(q)}
function pass(j){
  if(!f.closed&&j.closed_on)return false;
  if(f.cat&&j.category!==f.cat)return false;if(f.region&&j.region!==f.region)return false;
  if(f.hideSkip&&st[j.id]==='Skip')return false;
  if(f.hideStale&&st[j.id]==='Stale')return false;
  if(f.fresh&&daysAgo(j.first_seen)>7)return false;
  if(f.q){var s=(j.company+' '+j.title+' '+j.location).toLowerCase();if(s.indexOf(f.q.toLowerCase())<0)return false}return true}
function rows(){
  var body=$('rows');body.innerHTML='';
  var list=data.jobs.filter(pass).sort(function(a,b){var x=a[f.sort],y=b[f.sort];
    if(f.sort==='first_seen'){x=daysAgo(a.first_seen);y=daysAgo(b.first_seen);return (x-y)*-f.dir}
    if(typeof x==='string')return x.localeCompare(y)*f.dir;return ((x||0)-(y||0))*f.dir});
  list.forEach(function(j){
    var tr=el('tr',(st[j.id]==='Skip'||st[j.id]==='Stale'?'skip ':'')+(st[j.id]==='Applied'?'applied':''));
    tr.appendChild(el('td','score',j.score!=null?j.score:'–'));
    var c=el('td');c.appendChild(el('div','',j.company));if(j.curated)c.appendChild(el('div','mute st','from shortlist'));tr.appendChild(c);
    var r=el('td'),u=safeUrl(j.url),t;if(u){t=el('a','',j.title);t.href=u;t.target='_blank';t.rel='noopener noreferrer'}else t=el('span','',j.title);
    r.appendChild(t);var cat={ai:'AI',de:'Data',fde:'FDE'}[j.category]||'';
    if(cat){r.appendChild(document.createTextNode(' '));r.appendChild(el('span','badge b-'+j.category,cat))}
    if(j.exp){r.appendChild(el('div','mute st',j.exp))}if(j.note){r.appendChild(el('div','mute st',j.note))}tr.appendChild(r);
    tr.appendChild(el('td','',j.location||'–'));
    var d=daysAgo(j.first_seen);tr.appendChild(el('td','st',(j.closed_on?'closed ':'')+(d>9000?'–':d<1?'today':Math.floor(d)+'d ago')));
    var m=el('td'),s=el('select','st');STATUSES.forEach(function(x){var o=el('option','',x||'–');o.value=x;s.appendChild(o)});s.value=st[j.id]||'';
    s.onchange=function(){if(s.value)st[j.id]=s.value;else delete st[j.id];save();rows()};m.appendChild(s);tr.appendChild(m);
    body.appendChild(tr)});
  if(!list.length){var tr=el('tr'),td=el('td','mute','No roles match. The live feed fills in after the first scheduled refresh.');td.colSpan=6;tr.appendChild(td);body.appendChild(tr)}}
function sources(){var h=$('src');h.innerHTML='';
  if(!data.sources.length){h.textContent='No live sources have run yet.';return}
  data.sources.forEach(function(s){var d=el('div',s.status==='ok'?'':(s.status==='error'?'err':'mute'),s.name+' ('+s.ats+'): '+s.status+(s.status==='ok'?', '+s.count+' roles kept':'')+(s.error?' - '+s.error:''));h.appendChild(d)})}
function draw(){filters();rows()}
document.querySelectorAll('th[data-k]').forEach(function(th){th.onclick=function(){var k=th.dataset.k;if(f.sort===k)f.dir=-f.dir;else{f.sort=k;f.dir=(k==='company'||k==='title'||k==='location')?1:-1}rows()}});
$('exp').onclick=function(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(st,null,2)],{type:'application/json'}));a.download='job-statuses.json';a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},500)};
links();
if(window.Sync)Sync.mount(document.querySelector('.bar'));
fetch('data/jobs.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){data=j;
  $('gen').textContent=j.generated_at?'Feed updated '+j.generated_at.slice(0,16).replace('T',' ')+' UTC':'';draw();sources()})
 .catch(function(e){$('gen').textContent='Could not load data/jobs.json ('+e.message+'). If you opened the file directly, serve the folder (python3 -m http.server).';draw()});
})();
