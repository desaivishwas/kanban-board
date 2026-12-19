(function(){
'use strict';
// LeetCode practice log. Saved in this browser only (and copied to your own Google Sheet if Sheet sync is on).
var KEY='careerLeetcode.v1';
var PLAN_START='2026-12-14'; // Monday of plan week 1
// Plan weeks: coding topics and weekly targets (timed problems). After week 12 the target stays at 4.
var WEEKS=[
 {t:['Arrays & Hashing','Two Pointers'],n:7},
 {t:['Sliding Window','Stack','Binary Search'],n:7,re:5},
 {t:['Linked List','Trees'],n:7,re:1},
 {t:['Trees','Tries','Heap / Priority Queue'],n:5},
 {t:['Graphs'],n:5},
 {t:['Advanced Graphs','Intervals'],n:5},
 {t:['Backtracking'],n:5},
 {t:['1-D Dynamic Programming'],n:5},
 {t:['2-D Dynamic Programming','Greedy'],n:5},
 {t:[],n:5,mix:'Mixed timed sets: 2 mediums in 45 minutes'},
 {t:[],n:5,mix:'Mixed timed sets, then the readiness mock: 2 mediums in 45 minutes'},
 {t:[],n:4,mix:'Company-tagged sets for the companies you are interviewing with'}];
var GATES=[{d:'2027-01-03',n:20,label:'20+ timed by 3 Jan'},{d:'2027-01-17',n:0,label:'Medium in ~30 min by 17 Jan'},{d:'2027-02-28',n:0,label:'2 mediums in 45 min by 28 Feb'}];
var RES={clean:'Solved alone',hint:'With a hint',sol:'Read the solution',no:'Not solved'};
var KIND={timed:'Timed',resolve:'Re-solve',mock:'Mock'};
var DIF={E:'Easy',M:'Medium',H:'Hard'};
var PATTERNS=[],P=[],bySlug={},byTitle={};
var $=function(id){return document.getElementById(id)};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function uid(){return (window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)}
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function parse(s){var a=s.split('-');return new Date(+a[0],+a[1]-1,+a[2])}
function addDays(s,n){var d=parse(s);d.setDate(d.getDate()+n);return ymd(d)}
function today(){return ymd(new Date())}
function weekNo(s){return Math.floor((parse(s)-parse(PLAN_START))/864e5/7)+1}
function weekStart(n){return addDays(PLAN_START,(n-1)*7)}
function fmtDay(s){return parse(s).toLocaleDateString(undefined,{day:'numeric',month:'short'})}
function lcUrl(s){return 'https://leetcode.com/problems/'+s+'/'}
function safeUrl(u){return /^https:\/\//i.test(u||'')?u:''}

var st;try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!st||!Array.isArray(st.log))st={v:1,log:[]};
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}if(window.Sync)Sync.changed('leetcode')}
function entryInfo(e){var p=e.slug&&bySlug[e.slug];return p?{title:p.t,pattern:p.p,diff:p.d,url:lcUrl(p.s)}:{title:e.title,pattern:e.pattern||'',diff:e.diff||'',url:safeUrl(e.url)}}
if(window.Sync)Sync.register('leetcode',function(){return {log:st.log.map(function(e){var i=entryInfo(e);
  return {id:e.id,date:e.date,week:weekNo(e.date),title:i.title,pattern:i.pattern,difficulty:DIF[i.diff]||'',kind:KIND[e.kind]||'',minutes:e.min,result:RES[e.res]||'',note:e.note||'',url:i.url,core:!!(e.slug&&bySlug[e.slug]&&bySlug[e.slug].core)}})}});

// ---------- derived ----------
function key(e){return e.slug||('x:'+(e.title||'').toLowerCase())}
function attemptsBy(){var m={};st.log.slice().sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0}).forEach(function(e){(m[key(e)]=m[key(e)]||[]).push(e)});return m}
// Due date for a re-solve: 3 days after a miss; 14 days after a clean solve; none after two clean solves in a row.
function dueOf(list){var last=list[list.length-1];if(last.res!=='clean')return addDays(last.date,3);
  var prev=list[list.length-2];return prev&&prev.res==='clean'?null:addDays(last.date,14)}
function status(list){if(!list)return 'todo';var last=list[list.length-1];return last.res==='clean'?'done':'redo'}
function median(a){if(!a.length)return null;a=a.slice().sort(function(x,y){return x-y});var m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2}

// ---------- header and cards ----------
function stats(A){var t=today(),wn=weekNo(t),ws=weekStart(Math.max(wn,1)),we=addDays(ws,6),w=WEEKS[Math.min(Math.max(wn,1),WEEKS.length)-1];
  var thisWk=st.log.filter(function(e){return e.date>=ws&&e.date<=we}).length;
  var core=P.filter(function(p){return p.core}),coreDone=core.filter(function(p){return status(A[p.s])==='done'}).length;
  var due=Object.keys(A).filter(function(k){var d=dueOf(A[k]);return d&&d<=t}).length;
  var meds=st.log.filter(function(e){return entryInfo(e).diff==='M'&&e.res==='clean'}).slice(-10).map(function(e){return e.min});
  var md=median(meds);
  var h=$('stats');h.innerHTML='';
  [['This week',thisWk+' / '+w.n,thisWk>=w.n?'ok':''],['Logged',st.log.length,''],['Core solved alone',coreDone+' / '+core.length,''],
   ['Re-solves due',due,due?'bad':''],['Median medium (alone)',md==null?'–':Math.round(md)+' min',md!=null&&md<=22?'ok':'']].forEach(function(x){
    var d=el('div','stat '+x[2]);d.appendChild(el('b','',x[1]));d.appendChild(el('span','',x[0]));h.appendChild(d)});
  return {wn:wn,w:w,ws:ws,we:we,thisWk:thisWk}}
function bar(n,of,cls){var b=el('div','lc-meter'+(cls?' '+cls:''));b.setAttribute('role','progressbar');b.setAttribute('aria-valuemin',0);b.setAttribute('aria-valuemax',of);b.setAttribute('aria-valuenow',Math.min(n,of));
  var f=el('span');f.style.width=(of?Math.min(100,n/of*100):0)+'%';b.appendChild(f);return b}
// Premium LeetCode problems link to the free NeetCode page for the same problem so nothing sits behind a paywall.
function ncUrl(p){return 'https://neetcode.io/problems/'+p.nc+'/question'}
function probUrl(p){return p.pr?ncUrl(p):lcUrl(p.s)}
function probLink(p){var a=el('a','',p.t);a.href=probUrl(p);a.target='_blank';a.rel='noopener';return a}
function ext(href,text,label){var a=el('a','',text);a.href=href;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',label);return a}
function vidCell(p){var td=el('td','vid');if(p.v)td.appendChild(ext('https://www.youtube.com/watch?v='+encodeURIComponent(p.v),'\u25B6 Video','NeetCode video for '+p.t));
  td.appendChild(ext(ncUrl(p),'NeetCode','Open '+p.t+' on NeetCode'));return td}
function logBtn(p,kind){var b=el('button','ghost lc-log','Log');b.type='button';b.setAttribute('aria-label','Log '+p.t);b.onclick=function(){openDlg(null,p,kind)};return b}
function week(A,S){var box=$('wk');box.innerHTML='';
  if(S.wn<1){box.appendChild(el('p','st','The plan starts on '+fmtDay(PLAN_START)+'.'));return}
  var head=el('p','lc-wkh');head.appendChild(el('b','','Week '+S.wn+(S.wn>WEEKS.length?' (after the plan)':'')));head.appendChild(document.createTextNode(' · '+fmtDay(S.ws)+' – '+fmtDay(S.we)));box.appendChild(head);
  box.appendChild(el('p','st',S.w.t.length?'Topic: '+S.w.t.join(', ')+(S.w.re?' · plus '+S.w.re+(S.w.re>1?' re-solves':' re-solve set')+' from earlier weeks':''):S.w.mix));
  box.appendChild(bar(S.thisWk,S.w.n,S.thisWk>=S.w.n?'ok':''));
  box.appendChild(el('p','st mute',S.thisWk+' of '+S.w.n+' problems logged this week (Mon–Sun).'));
  var g=GATES.filter(function(g){return g.d>=today()})[0];
  if(g&&g.n){var n=st.log.filter(function(e){return e.date<=g.d}).length;box.appendChild(el('p','st','Next gate: '+g.label+'. '+n+' logged so far.'))}
  else if(g)box.appendChild(el('p','st','Next gate: '+g.label+'.'));
  var next=P.filter(function(p){return p.core&&S.w.t.indexOf(p.p)>-1&&!A[p.s]}).slice(0,4);
  if(!S.w.t.length)next=P.filter(function(p){return p.core&&p.d==='M'&&!A[p.s]}).slice(0,4);
  if(next.length){box.appendChild(el('h4','lc-sub','Next up'));var ul=el('ul','lc-mini');next.forEach(function(p){var li=el('li');li.appendChild(probLink(p));li.appendChild(el('span','badge',DIF[p.d]));li.appendChild(logBtn(p));ul.appendChild(li)});box.appendChild(ul)}}
function ready(){var box=$('rd');box.innerHTML='';
  var meds=st.log.filter(function(e){return entryInfo(e).diff==='M'}).slice(-10);
  if(!meds.length){box.appendChild(el('p','st mute','Log some medium problems to see this. The goal is 2 mediums in 45 minutes, so about 22 minutes each, solved alone.'));return}
  var hit=meds.filter(function(e){return e.res==='clean'&&e.min<=22}).length,clean=meds.filter(function(e){return e.res==='clean'}).length;
  var p=el('p','lc-big');p.appendChild(el('b','',hit+' / '+meds.length));p.appendChild(el('span','st mute',' of your last mediums solved alone in 22 min or less'));box.appendChild(p);
  box.appendChild(bar(hit,meds.length,hit/meds.length>=.7?'ok':''));
  box.appendChild(el('p','st',clean+' of '+meds.length+' solved alone at any speed. Aim for 7 of 10 under 22 minutes before the dream-company wave.'))}
function queue(A){var box=$('rs');box.innerHTML='';var t=today();
  var due=Object.keys(A).map(function(k){return {k:k,list:A[k],d:dueOf(A[k])}}).filter(function(x){return x.d}).sort(function(a,b){return a.d<b.d?-1:1});
  if(!due.length){box.appendChild(el('p','st mute','Nothing to re-solve yet. Misses come back after 3 days; first clean solves after 2 weeks.'));return}
  var ul=el('ul','lc-mini');due.slice(0,6).forEach(function(x){var e=x.list[x.list.length-1],i=entryInfo(e),li=el('li');
    var p=e.slug&&bySlug[e.slug];if(p)li.appendChild(probLink(p));else li.appendChild(el('span','',i.title));
    li.appendChild(el('span','due'+(x.d<=t?' late':''),x.d<=t?'due':fmtDay(x.d)));
    li.appendChild(logBtn(p||{t:i.title,custom:e},'resolve'));ul.appendChild(li)});box.appendChild(ul);
  if(due.length>6)box.appendChild(el('p','st mute','+'+(due.length-6)+' more: filter the list by "Needs a re-solve".'))}
function bars(A){var box=$('bars');box.innerHTML='';
  PATTERNS.forEach(function(pt){var ps=P.filter(function(p){return p.p===pt}),done=ps.filter(function(p){return status(A[p.s])==='done'}).length,
    cs=ps.filter(function(p){return p.core}),cd=cs.filter(function(p){return status(A[p.s])==='done'}).length;
    var wk=WEEKS.map(function(w,i){return w.t.indexOf(pt)>-1?i+1:0}).filter(Boolean);
    var r=el('div','lc-bar');var l=el('div','lc-bl');l.appendChild(el('span','',pt));l.appendChild(el('span','badge',wk.length?'Wk '+wk.join('–'):'extra'));r.appendChild(l);
    r.appendChild(bar(done,ps.length,done&&done===ps.length?'ok':''));r.appendChild(el('span','st mute lc-bn',done+'/'+ps.length+(cs.length?' · core '+cd+'/'+cs.length:'')));box.appendChild(r)})}

// ---------- table ----------
var view='core';
function head(cols){var tr=el('tr');cols.forEach(function(c){var th=el('th','plain'+(c==='#'?' no':''),c);th.scope='col';tr.appendChild(th)});var h=$('thead');h.innerHTML='';h.appendChild(tr)}
function table(A){var rows=$('rows');rows.innerHTML='';var q=$('q').value.trim().toLowerCase(),fp=$('fpat').value,fs=$('fst').value;
  if(view==='log'){head(['Date','Problem','Pattern','Kind','Min','Result','The trick','']);
    var L=st.log.slice().sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:0}).filter(function(e){var i=entryInfo(e);
      return (!fp||i.pattern===fp)&&(!q||(i.title+' '+(e.note||'')).toLowerCase().indexOf(q)>-1)});
    L.forEach(function(e){var i=entryInfo(e),tr=el('tr');tr.appendChild(el('td','st',fmtDay(e.date)));
      var td=el('td');if(i.url){var a=el('a','',i.title);a.href=i.url;a.target='_blank';a.rel='noopener';td.appendChild(a)}else td.appendChild(el('span','',i.title));
      if(i.diff)td.appendChild(el('span','badge d-'+i.diff,DIF[i.diff]));tr.appendChild(td);
      tr.appendChild(el('td','st',i.pattern));tr.appendChild(el('td','st',KIND[e.kind]||''));tr.appendChild(el('td','num',String(e.min)));
      tr.appendChild(el('td','st',null)).appendChild(el('span','res r-'+e.res,RES[e.res]||''));
      tr.appendChild(el('td','st mute',e.note||''));
      var b=el('button','ghost lc-log','Edit');b.type='button';b.onclick=function(){openDlg(e)};tr.appendChild(el('td')).appendChild(b);rows.appendChild(tr)});
    $('count').textContent=L.length+' of '+st.log.length+' log entries';
    if(!L.length){var tr=el('tr','empty-row'),td=el('td',null,'No log entries yet. Use “+ Log a problem” after each attempt.');td.colSpan=8;tr.appendChild(td);rows.appendChild(tr)}
    return}
  head(['#','Problem','Pattern','Difficulty','Solution','Last attempt','Best clean','Tries','']);
  var list=P.filter(function(p){return (view==='all'||p.core)&&(!fp||p.p===fp)&&(!fs||status(A[p.s])===fs)&&(!q||p.t.toLowerCase().indexOf(q)>-1)});
  list.forEach(function(p){var a=A[p.s],tr=el('tr'+'');if(a)tr.className=status(a)==='done'?'applied':'';
    tr.appendChild(el('td','no',String(p.n)));var td=el('td');td.appendChild(probLink(p));if(p.core&&view==='all')td.appendChild(el('span','badge','core'));if(p.pr){var fb=el('span','badge','on NeetCode');fb.title='LeetCode Premium problem: this link opens the free NeetCode page';td.appendChild(fb)}tr.appendChild(td);
    tr.appendChild(el('td','st',p.p));tr.appendChild(el('td')).appendChild(el('span','badge d-'+p.d,DIF[p.d]));tr.appendChild(vidCell(p));
    var last=a&&a[a.length-1];var lt=el('td','st');if(last){lt.appendChild(el('span','res r-'+last.res,RES[last.res]));lt.appendChild(el('span','mute',' '+fmtDay(last.date)))}else lt.appendChild(el('span','mute','–'));tr.appendChild(lt);
    var cl=a&&a.filter(function(e){return e.res==='clean'}).map(function(e){return e.min});tr.appendChild(el('td','num',cl&&cl.length?Math.min.apply(null,cl)+' min':'–'));
    tr.appendChild(el('td','num',a?String(a.length):'0'));tr.appendChild(el('td')).appendChild(logBtn(p,a?'resolve':'timed'));rows.appendChild(tr)});
  $('count').textContent=list.length+' problems'+(view==='core'?' in the core list':'');
  if(!list.length){var tr2=el('tr','empty-row'),td2=el('td',null,'No problems match these filters.');td2.colSpan=9;tr2.appendChild(td2);rows.appendChild(tr2)}}

function render(){var A=attemptsBy();var S=stats(A);week(A,S);ready();queue(A);bars(A);table(A)}

// ---------- dialog ----------
var dlg=$('dlg'),editing=null;
function setProb(){var v=$('fprob').value.trim(),p=byTitle[v.toLowerCase()];
  $('pinfo').textContent=p?(p.p+' · '+DIF[p.d]+(p.core?' · core':'')):(v?'Not in NeetCode 150: add a pattern and difficulty.':'');
  ['customRow','cpatRow','cdifRow'].forEach(function(id){$(id).hidden=!!p||!v})}
function openDlg(e,p,kind){editing=e||null;$('ferr').textContent='';$('fdel').hidden=!e;$('dt').textContent=e?'Edit log entry':'Log a problem';
  var i=e?entryInfo(e):null,c=e&&!e.slug?e:(p&&p.custom)||null;
  $('fprob').value=e?i.title:(p?p.t:'');$('furl').value=c?(c.url||''):'';
  $('fcpat').value=c&&c.pattern?c.pattern:'Other';$('fcdif').value=c&&c.diff?c.diff:'M';
  $('fdate').value=e?e.date:today();$('fkind').value=e?e.kind:(kind||'timed');
  $('fmin').value=e?e.min:(timer.used?Math.max(1,Math.round(timer.used/60)):'');$('fres').value=e?e.res:'clean';$('fnote').value=e?(e.note||''):'';
  setProb();dlg.showModal();($('fprob').value?$('fmin'):$('fprob')).focus()}
$('fprob').addEventListener('input',setProb);
$('form').addEventListener('submit',function(ev){ev.preventDefault();var v=$('fprob').value.trim(),p=byTitle[v.toLowerCase()],m=parseInt($('fmin').value,10);
  if(!v){$('ferr').textContent='Name the problem.';return}
  if(!(m>=1&&m<=240)){$('ferr').textContent='Minutes must be between 1 and 240.';return}
  if(!$('fdate').value){$('ferr').textContent='Pick a date.';return}
  var rec=editing||{id:uid()};
  rec.date=$('fdate').value;rec.kind=$('fkind').value;rec.min=m;rec.res=$('fres').value;rec.note=$('fnote').value.trim().slice(0,300);
  if(p){rec.slug=p.s;delete rec.title;delete rec.pattern;delete rec.diff;delete rec.url}
  else{delete rec.slug;rec.title=v.slice(0,160);rec.pattern=$('fcpat').value;rec.diff=$('fcdif').value;rec.url=safeUrl($('furl').value.trim())}
  if(!editing)st.log.push(rec);save();dlg.close();timer.used=0;$('tlog').disabled=true;render()});
$('fcancel').onclick=function(){dlg.close()};
$('fdel').onclick=function(){if(!editing)return;st.log=st.log.filter(function(x){return x!==editing});save();dlg.close();render()};
$('logBtn').onclick=function(){openDlg()};

// ---------- timer ----------
var timer={len:25*60,left:25*60,run:null,used:0};
function paint(){var s=Math.abs(timer.left),t=(timer.left<0?'+':'')+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');$('clock').textContent=t;$('clock').classList.toggle('over',timer.left<0)}
function stop(){clearInterval(timer.run);timer.run=null;$('tgo').textContent='Start';timer.used=timer.len-timer.left;$('tlog').disabled=timer.used<30}
$('tgo').onclick=function(){if(timer.run){stop();return}var t0=Date.now(),l0=timer.left;$('tgo').textContent='Pause';$('tlog').disabled=true;
  timer.run=setInterval(function(){timer.left=l0-Math.floor((Date.now()-t0)/1000);paint()},250)};
$('trs').onclick=function(){clearInterval(timer.run);timer.run=null;timer.left=timer.len;timer.used=0;$('tgo').textContent='Start';$('tlog').disabled=true;paint()};
document.querySelectorAll('.lc-timer .seg button').forEach(function(b){b.onclick=function(){if(timer.run)return;
  document.querySelectorAll('.lc-timer .seg button').forEach(function(x){x.classList.toggle('on',x===b)});timer.len=timer.left=+b.dataset.m*60;timer.used=0;$('tlog').disabled=true;paint()}});
$('tlog').onclick=function(){openDlg()};

// ---------- filters, export, import ----------
document.querySelectorAll('#view button').forEach(function(b){b.onclick=function(){view=b.dataset.v;document.querySelectorAll('#view button').forEach(function(x){x.classList.toggle('on',x===b)});$('fst').disabled=view==='log';render()}});
['fpat','fst'].forEach(function(id){$(id).onchange=render});$('q').oninput=render;
var bar0=document.querySelector('.bar');
var exp=el('button','ghost','Export');exp.type='button';exp.title='Download your log as a backup';bar0.appendChild(exp);
var imp=el('button','ghost','Import');imp.type='button';imp.title='Load a backup file (replaces the log in this browser)';bar0.appendChild(imp);
exp.onclick=function(){var a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(st,null,1)],{type:'application/json'}));a.download='leetcode-log-'+today()+'.json';document.body.appendChild(a);a.click();a.remove()};
imp.onclick=function(){$('file').click()};
$('file').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);if(!d||!Array.isArray(d.log))throw 0;
  var ok=d.log.filter(function(e){return e&&typeof e.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(e.date)&&RES[e.res]&&KIND[e.kind]&&e.min>0});
  if(!confirm('Replace your log in this browser with '+ok.length+' entries from the file?'))return;
  st={v:1,log:ok.map(function(e){return {id:String(e.id||uid()),date:e.date,kind:e.kind,min:Math.min(240,Math.round(+e.min)),res:e.res,note:String(e.note||'').slice(0,300),
    slug:e.slug&&bySlug[e.slug]?e.slug:undefined,title:e.slug&&bySlug[e.slug]?undefined:String(e.title||'Untitled').slice(0,160),pattern:e.pattern,diff:e.diff,url:safeUrl(e.url)}})};save();render()}
  catch(x){alert('That file is not a LeetCode log backup.')}};r.readAsText(f);this.value=''};
if(window.Sync)Sync.mount(bar0);if(window.Theme)Theme.mount(bar0);

// ---------- load ----------
fetch('data/neetcode150.json').then(function(r){return r.json()}).then(function(d){
  P=d.problems.map(function(p){p.core=(p.b&&p.d!=='H'&&p.p!=='Math & Geometry'&&p.p!=='Bit Manipulation')||(p.d==='M'&&(p.p==='Heap / Priority Queue'||p.p==='Advanced Graphs'));return p});
  P.forEach(function(p){bySlug[p.s]=p;byTitle[p.t.toLowerCase()]=p;if(PATTERNS.indexOf(p.p)<0)PATTERNS.push(p.p)});
  var dl=$('plist');P.forEach(function(p){var o=el('option');o.value=p.t;dl.appendChild(o)});
  PATTERNS.forEach(function(pt){var o=el('option',null,pt);o.value=pt;$('fpat').appendChild(o);var o2=el('option',null,pt);o2.value=pt;$('fcpat').appendChild(o2)});
  ['SQL','Other'].forEach(function(pt){var o=el('option',null,pt);o.value=pt;$('fcpat').appendChild(o);var o2=el('option',null,pt);o2.value=pt;$('fpat').appendChild(o2)});
  render()}).catch(function(){$('count').textContent='Could not load the problem list. Reload the page.'});
paint();
})();
