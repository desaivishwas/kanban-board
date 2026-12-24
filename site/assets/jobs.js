(function(){
'use strict';
var KEY='careerJobStatus.v1';
var CATS=[['','All roles'],['ai','AI engineer'],['de','Data engineer'],['fde','Forward deployed']];
var REGIONS=[['india','India'],['ir','India + remote']];
var STATUSES=['','Saved','Applied','Skip','Stale'];
var st={};try{st=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
var DREAM=['Anthropic','GitLab','Google','Sarvam'];
var CITIES=[['','All cities'],['bengaluru','Bengaluru'],['hyderabad','Hyderabad'],['pune','Pune'],['ncr','Delhi NCR'],['mumbai','Mumbai'],['chennai','Chennai']];
function cityOf(l){l=(l||'').toLowerCase();if(/bengaluru|bangalore/.test(l))return 'bengaluru';if(/hyderabad/.test(l))return 'hyderabad';if(/pune/.test(l))return 'pune';if(/gurgaon|gurugram|noida|delhi|ncr/.test(l))return 'ncr';if(/mumbai|navi mumbai/.test(l))return 'mumbai';if(/chennai/.test(l))return 'chennai';return ''}
var f={cat:'',region:'india',city:'',mine:false,holdDream:true,q:'',fresh:false,hideSkip:true,hideStale:true,closed:false,sort:'score',dir:-1};
var MKEY='careerManualJobs.v1',manual=[];try{manual=JSON.parse(localStorage.getItem(MKEY))||[]}catch(e){}
function saveManual(){try{localStorage.setItem(MKEY,JSON.stringify(manual))}catch(e){}}
var AGG=['topgenaijobs.com','wellfound.com','finddatasciencejobs.com','builtin.com','cutshort.io','bebee.com','refril.com','linkedin.com','indeed.com','naukri.com'];
function domOf(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}}
var INDIA_RX=/\bindia\b|bengaluru|bangalore|hyderabad|pune|mumbai|gurgaon|gurugram|noida|delhi|chennai|kolkata|ahmedabad|kochi/i;
function regionOf(l){l=l||'';if(INDIA_RX.test(l))return 'india';if(/remote|anywhere|distributed|global|worldwide/i.test(l)){var rest=l.replace(/remote|anywhere|distributed|global|worldwide|hybrid|[()\-,\/&|]+/gi,' ').trim();return !rest||/^(apac|asia|asia pacific|\s)+$/i.test(rest)?'remote':'abroad'}return l.trim()?'abroad':'unknown'}
function scoreOf(cat,region,title){var s=40+(({ai:20,fde:10,de:10})[cat]||0)+(({india:35,remote:12,abroad:-10,unknown:0})[region]||0);if(/\bsenior\b|\bsr\b|\blead\b|\biii\b|\biv\b/i.test(title))s-=8;if(/\bjunior\b|\bjr\b|\bassociate\b|\bi\b|\bii\b|\bearly career\b/i.test(title))s+=4;return Math.max(0,Math.min(100,s))}
var PAGE=50,page=1;var data={jobs:[],sources:[]};
var $=function(id){return document.getElementById(id)};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function safeUrl(u){return /^https?:\/\//i.test(u||'')?u:null}
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}if(window.Sync)Sync.changed('jobs')}
if(window.Sync)Sync.register('jobs',function(){var by={};data.jobs.forEach(function(j){by[j.id]=j});
  return {jobs:Object.keys(st).map(function(id){var j=by[id]||{};return {id:id,status:st[id],company:j.company||'',title:j.title||'',category:j.category||'',location:j.location||'',url:safeUrl(j.url)||''}})}});
// The tracker covers India, plus remote roles that name no country. Roles abroad stay in jobs.json but are left out here,
// except ones already marked Saved or Applied, so nothing he acted on disappears.
function inScope(j){return !!j.manual||j.region!=='abroad'||st[j.id]==='Saved'||st[j.id]==='Applied'}
// ---- salary lookups: site searches, because pay-page addresses need each site's own company id
var PAY_SITES=[['AmbitionBox','ambitionbox.com/salaries'],['Glassdoor','glassdoor.co.in/Salary'],['Levels.fyi','levels.fyi']];
function payTitle(t){var parts=(t||'').split(/\s[-–—|:]\s|[,(:]/).map(function(x){return x.trim()}).filter(Boolean);
  return parts.filter(function(x){return /engineer|developer|scientist|architect|sde\b/i.test(x)})[0]||parts[0]||''}
function payUrl(site,j){return 'https://www.google.com/search?q='+encodeURIComponent('site:'+site+' "'+j.company+'" '+payTitle(j.title)+' salary India')}
function payCell(j){var td=el('td','pay');td.appendChild(el('div',j.pay?'pay-fig':'mute st',j.pay||'Not posted'));
  var w=el('div','pay-links');PAY_SITES.forEach(function(s){var a=el('a','',s[0]);a.href=payUrl(s[1],j);a.target='_blank';a.rel='noopener noreferrer';
    a.setAttribute('aria-label','Search '+s[0]+' for '+j.company+' salaries (opens in a new tab)');w.appendChild(a)});td.appendChild(w);return td}
function ageOf(j){return daysAgo(j.posted||j.first_seen)}
function daysAgo(s){if(!s)return 9999;var d=new Date(s);return isNaN(d)?9999:(Date.now()-d.getTime())/864e5}
// ---- search links
var SEARCH_TERMS={ai:['AI engineer','LLM engineer','applied AI engineer'],de:['data engineer'],fde:['forward deployed engineer']};
function links(){
  var box=$('links');
  [['ai','AI engineer'],['de','Data engineer'],['fde','Forward deployed engineer']].forEach(function(c){
    var term=SEARCH_TERMS[c[0]][0],q=encodeURIComponent(term),qp=term.replace(/ /g,'+');
    var g=el('div','linkgroup');g.appendChild(el('h4','',c[1]));var w=el('div','links');
    [['LinkedIn, India','https://www.linkedin.com/jobs/search/?keywords='+q+'&location=India&f_TPR=r86400&sortBy=DD'],
     ['LinkedIn, remote in India','https://www.linkedin.com/jobs/search/?keywords='+q+'&location=India&f_WT=2&f_TPR=r86400&sortBy=DD'],
     ['Naukri','https://www.naukri.com/'+term.toLowerCase().replace(/ /g,'-')+'-jobs-in-bengaluru?jobAge=1'],
     ['Indeed India','https://in.indeed.com/jobs?q='+qp+'&l=India&fromage=1&sort=date'],
     ['Google Jobs','https://www.google.com/search?q='+qp+'+jobs+india&ibp=htl;jobs']].forEach(function(l){
      var a=el('a','',l[0]);a.href=l[1];a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',c[1]+' on '+l[0]+' (opens in a new tab)');w.appendChild(a)});
    g.appendChild(w);box.appendChild(g)});
  var g=el('div','linkgroup');g.appendChild(el('h4','','Other'));var w=el('div','links');var a=el('a','','GCC job board (iworkatgcc.com)');a.href='https://iworkatgcc.com';a.target='_blank';a.rel='noopener noreferrer';w.appendChild(a);g.appendChild(w);box.appendChild(g)}
// ---- filters
function chips(host,list,key,label){var w=el('span','seg');w.setAttribute('role','group');w.setAttribute('aria-label',label);
  function paint(){[].forEach.call(w.children,function(b,i){var on=f[key]===list[i][0];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
  list.forEach(function(x){var b=el('button','',x[1]);b.type='button';b.onclick=function(){f[key]=x[0];paint();page=1;rows()};w.appendChild(b)});paint();host.appendChild(w)}
// The less-used switches sit behind one button, which counts the ones changed from how the page opens.
var TOGGLES=[['fresh','New in 7 days'],['mine','Added by me only'],['hideSkip','Hide skipped'],['hideStale','Hide stale'],['holdDream','Hold top-choice companies'],['closed','Show closed']];
var TOGGLE_START={};TOGGLES.forEach(function(t){TOGGLE_START[t[0]]=f[t[0]]});
function moreFilters(host){
  var w=el('div','pop-wrap'),b=el('button','','More filters'),n=el('span','num-badge'),p=el('div','pop');b.type='button';p.id='moreFilters';b.appendChild(n);
  function paint(){var c=TOGGLES.filter(function(t){return f[t[0]]!==TOGGLE_START[t[0]]}).length;n.hidden=!c;n.textContent=c;n.setAttribute('aria-label',c+' changed')}
  TOGGLES.forEach(function(t){var l=el('label','check'),i=el('input');i.type='checkbox';i.checked=f[t[0]];i.onchange=function(){f[t[0]]=i.checked;paint();page=1;rows()};l.appendChild(i);l.appendChild(el('span','',t[1]));p.appendChild(l)});
  paint();w.appendChild(b);w.appendChild(p);host.appendChild(w);Shell.popover(b,p)}
function filters(){var h=$('filters');h.innerHTML='';chips(h,CATS,'cat','Role type');chips(h,REGIONS,'region','Region');
  var cs=el('select');cs.setAttribute('aria-label','City');CITIES.forEach(function(c){var o=el('option','',c[1]);o.value=c[0];cs.appendChild(o)});cs.value=f.city;cs.onchange=function(){f.city=cs.value;page=1;rows()};h.appendChild(cs);
  moreFilters(h);
  var q=el('input');q.type='search';q.placeholder='Search company or role';q.setAttribute('aria-label','Search company or role');q.value=f.q;q.oninput=function(){f.q=q.value;page=1;rows()};h.appendChild(q)}
function pass(j){
  if(!inScope(j))return false;
  if(f.mine&&!j.manual)return false;
  if(!f.closed&&j.closed_on)return false;
  if(!j.manual){
  if(f.cat&&j.category!==f.cat)return false;
  if(f.region==='india'&&j.region!=='india'&&j.region!=='abroad')return false; // 'abroad' here is only a role he saved or applied to
  if(f.city&&cityOf(j.location)!==f.city)return false;
  if(f.holdDream&&DREAM.indexOf(j.company)>-1)return false;
  if(f.fresh&&ageOf(j)>7)return false}
  if(f.hideSkip&&st[j.id]==='Skip')return false;
  if(f.hideStale&&st[j.id]==='Stale')return false;
  if(f.q){var s=(j.company+' '+j.title+' '+j.location).toLowerCase();if(s.indexOf(f.q.toLowerCase())<0)return false}return true}
function rows(){
  var body=$('rows');body.innerHTML='';sortHdr();
  var list=data.jobs.filter(pass).sort(function(a,b){var x=a[f.sort],y=b[f.sort];
    if(f.sort==='score'&&!!a.manual!==!!b.manual)return a.manual?-1:1;
    if(f.sort==='first_seen'){x=ageOf(a);y=ageOf(b);return (x-y)*-f.dir}
    if(typeof x==='string')return x.localeCompare(y)*f.dir;return ((x||0)-(y||0))*f.dir});
  var pages=Math.max(1,Math.ceil(list.length/PAGE));if(page>pages)page=pages;var start=(page-1)*PAGE;
  list.slice(start,start+PAGE).forEach(function(j,ix){
    var tr=el('tr',(st[j.id]==='Skip'||st[j.id]==='Stale'?'skip ':'')+(st[j.id]==='Applied'?'applied':''));
    tr.appendChild(el('td','no',start+ix+1));
    var sc=el('td','score'),pl=el('span','pill'+(j.score>=75?' hi':j.score>=60?' mid':''),j.score!=null?j.score:'–');pl.title='Fit score';sc.appendChild(pl);tr.appendChild(sc);
    var c=el('td','co');c.appendChild(el('div','',j.company));
    if(j.manual){var eb=el('button','link st','Added by me · Edit');eb.type='button';eb.onclick=function(){openDlg(j)};c.appendChild(eb)}
    else if(j.curated){var dm=domOf(j.url),ag=AGG.indexOf(dm)>-1;var sh=el('div','mute st','from shortlist'+(dm?' · via '+dm:''));if(ag)sh.title='Aggregator link: confirm the role on the employer\'s own careers page before applying';c.appendChild(sh)}
    tr.appendChild(c);
    var r=el('td'),u=safeUrl(j.url),t;if(u){t=el('a','',j.title);t.href=u;t.target='_blank';t.rel='noopener noreferrer'}else t=el('span','',j.title);
    r.appendChild(t);var cat={ai:'AI',de:'Data',fde:'FDE'}[j.category]||'';
    if(cat){r.appendChild(document.createTextNode(' '));r.appendChild(el('span','badge b-'+j.category,cat))}
    if(j.exp){r.appendChild(el('div','mute st',j.exp))}if(j.note){r.appendChild(el('div','mute st',j.note))}tr.appendChild(r);
    tr.appendChild(el('td','where',j.location||'–'));
    tr.appendChild(payCell(j));
    var d=ageOf(j),ag=el('td','st mute',(j.closed_on?'closed ':'')+(d>9000?'–':(j.posted?(j.source==='greenhouse'?'updated ':''):'seen ')+(d<1?'today':Math.floor(d)+'d ago')));ag.title=j.posted?(j.source==='greenhouse'?'Last updated on the posting ('+j.posted.slice(0,10)+'); Greenhouse does not give the original posting date':'Date on the posting ('+j.posted.slice(0,10)+')'):'First seen by this tracker; the posting date is unknown';tr.appendChild(ag);
    var m=el('td','status'),s=el('select','stsel');s.setAttribute('aria-label','Status for '+j.company+', '+j.title);STATUSES.forEach(function(x){var o=el('option','',x||'–');o.value=x;s.appendChild(o)});s.value=st[j.id]||'';s.dataset.v=s.value;
    s.onchange=function(){if(s.value)st[j.id]=s.value;else delete st[j.id];save();rows()};m.appendChild(s);tr.appendChild(m);
    body.appendChild(tr)});
  if(!list.length){var tr=el('tr','empty-row'),td=el('td','','No roles match these filters. Try "India + remote", or untick Hide skipped or Hide stale under More filters.');td.colSpan=8;tr.appendChild(td);body.appendChild(tr)}
  $('count').textContent=list.length?('Showing '+(start+1)+'-'+Math.min(start+PAGE,list.length)+' of '+list.length+' matching roles'):'0 roles match';
  pager($('pagerTop'),pages,false);pager($('pagerBot'),pages,true);
  var all=data.jobs.filter(inScope),by=function(x){return all.filter(function(j){return st[j.id]===x}).length},
   india=all.filter(function(j){return !j.closed_on&&j.region==='india'}),fresh=india.filter(function(j){return ageOf(j)<=7}).length,h=$('stats');h.innerHTML='';
  [['Roles in India',india.length,''],['New in 7 days',fresh,''],['Saved',by('Saved'),''],['Applied',by('Applied'),by('Applied')?'ok':'']].forEach(function(x){var d=el('div','stat '+x[2]);d.appendChild(el('b','',x[1]));d.appendChild(el('span','',x[0]));h.appendChild(d)})}
function go(n,scroll){page=n;rows();if(scroll)window.scrollTo({top:0,behavior:'smooth'});else $('tbl').scrollTop=0}
function pager(h,pages,bottom){h.innerHTML='';h.hidden=pages<2;if(pages<2)return;
  function b(label,n,dis,on,aria){var x=el('button',on?'on':'',label);x.type='button';x.disabled=!!dis;if(aria)x.setAttribute('aria-label',aria);if(on)x.setAttribute('aria-current','page');x.onclick=function(){go(n,bottom)};return x}
  h.appendChild(el('span','mute st','Page '+page+' of '+pages));
  var w=el('span','pn');w.appendChild(b('‹ Prev',page-1,page===1,false,'Previous page'));
  var last=0;for(var n=1;n<=pages;n++){if(n===1||n===pages||Math.abs(n-page)<=1){if(last&&n-last>1)w.appendChild(el('span','gap','…'));w.appendChild(b(String(n),n,false,n===page,'Page '+n));last=n}}
  w.appendChild(b('Next ›',page+1,page===pages,false,'Next page'));h.appendChild(w)}
function sortHdr(){document.querySelectorAll('th[data-k]').forEach(function(th){var on=th.dataset.k===f.sort;if(on)th.setAttribute('aria-sort',f.dir>0?'ascending':'descending');else th.removeAttribute('aria-sort');th.querySelector('.arr').textContent=on?(f.dir>0?'▲':'▼'):''})}
function sources(){var h=$('src');h.innerHTML='';
  if(!data.sources.length){h.textContent='No live sources have run yet.';return}
  data.sources.forEach(function(s){var d=el('div',s.status==='ok'?'':(s.status==='error'?'err':'mute'),s.name+' ('+s.ats+'): '+s.status+(s.status==='ok'?', '+s.count+' roles kept':'')+(s.error?' - '+s.error:''));h.appendChild(d)})}
function draw(){page=1;filters();rows()}
document.querySelectorAll('th[data-k]').forEach(function(th){th.querySelector('button').onclick=function(){var k=th.dataset.k;if(f.sort===k)f.dir=-f.dir;else{f.sort=k;f.dir=(k==='company'||k==='title'||k==='location')?1:-1}page=1;rows()}});
Shell.item('backup',{label:'Export statuses',hint:'Download them as a backup',icon:'download',act:function(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(st,null,2)],{type:'application/json'}));a.download='job-statuses.json';a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},500)}});

// ---- add / edit a role you found elsewhere (kept in this browser only)
var dlg=$('mdlg'),mEdit=null;
function openDlg(job){mEdit=job||null;$('mt').textContent=job?'Edit role':'Add a role';
  $('mco').value=job?job.company:'';$('mti').value=job?job.title:'';$('mlo').value=job?job.location:'';$('mur').value=job?job.url:'';
  $('mcat').value=job?job.category:'ai';$('mde').value=job?job.desc||'':'';$('mno').value=job?job.note||'':'';$('mpay').value=job?job.pay||'':'';
  $('mdel').style.display=job?'':'none';$('merr').textContent='';dlg.showModal();$('mco').focus()}
function uid(){return (window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)}
$('addJob').onclick=function(){openDlg(null)};
$('mcancel').onclick=function(){dlg.close()};
$('mdel').onclick=function(){if(mEdit&&confirm('Delete this role you added?')){manual=manual.filter(function(x){return x.id!==mEdit.id});data.jobs=data.jobs.filter(function(x){return x.id!==mEdit.id});delete st[mEdit.id];saveManual();save();dlg.close();draw()}};
$('mform').onsubmit=function(e){e.preventDefault();
  var co=$('mco').value.trim(),ti=$('mti').value.trim(),url=$('mur').value.trim();
  if(!co||!ti){$('merr').textContent='Company and role are required.';return}
  if(url&&!safeUrl(url)){$('merr').textContent='The link must start with http:// or https://';return}
  var lo=$('mlo').value.trim(),cat=$('mcat').value,reg=regionOf(lo);
  var rec={id:mEdit?mEdit.id:'manual:'+uid(),manual:true,company:co,title:ti,location:lo,url:url,category:cat,region:reg,score:scoreOf(cat,reg,ti),
    first_seen:mEdit?mEdit.first_seen:new Date().toISOString(),posted:'',source:'manual',curated:false,desc:$('mde').value.trim().slice(0,12000),note:$('mno').value.trim().slice(0,300),pay:$('mpay').value.trim().slice(0,80)};
  if(mEdit){manual=manual.map(function(x){return x.id===rec.id?rec:x});data.jobs=data.jobs.map(function(x){return x.id===rec.id?rec:x})}
  else{manual.unshift(rec);data.jobs.unshift(rec)}
  saveManual();dlg.close();f.mine=false;if(!st[rec.id]){}draw();if(window.Sync)Sync.changed('jobs')};
links();
if(window.Sync)Sync.mount();if(window.Theme)Theme.mount();
fetch('data/jobs.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){data=j;data.jobs=manual.concat(data.jobs||[]);
  $('gen').textContent=j.generated_at?'Feed updated '+j.generated_at.slice(0,16).replace('T',' ')+' UTC':'';draw();sources()})
 .catch(function(e){$('gen').textContent='Could not load data/jobs.json ('+e.message+'). If you opened the file directly, serve the folder (python3 -m http.server).';draw()});
})();
