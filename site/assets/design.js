(function(){
'use strict';
// System design and RAG practice log. Saved in this browser only (and copied to your own Google Sheet if Sheet sync is on).
var KEY='careerDesign.v1';
var PLAN_START='2026-12-14'; // Monday of plan week 1
var RES={solid:'Solid',shaky:'Shaky',stuck:"Couldn't finish"};
var RCLS={solid:'clean',shaky:'sol',stuck:'no'};
var KIND={study:'Study',sketch:'Timed sketch',mock:'Mock design'};
var TRACKS=[],T=[],WEEKS=[],R={},byId={},byTitle={};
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
function safeUrl(u){return /^https:\/\//i.test(u||'')?u:''}
function ext(href,text,label){var a=el('a','',text);a.href=href;a.target='_blank';a.rel='noopener';if(label)a.setAttribute('aria-label',label);return a}

var st;try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!st||!Array.isArray(st.log))st={v:1,log:[]};
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}if(window.Sync)Sync.changed('design')}
function info(e){var t=e.tid&&byId[e.tid];return t?{title:t.t,track:t.k,topic:t}:{title:e.title||'Untitled',track:e.track||'',topic:null}}
if(window.Sync)Sync.register('design',function(){return {log:st.log.map(function(e){var i=info(e);
  return {id:e.id,date:e.date,week:weekNo(e.date),topic:i.title,track:i.track,kind:KIND[e.kind]||'',minutes:e.min,result:RES[e.res]||'',note:e.note||'',url:safeUrl(e.url)}})}});

// ---------- derived ----------
function key(e){return e.tid||('x:'+(e.title||'').toLowerCase())}
function attemptsBy(){var m={};st.log.slice().sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0}).forEach(function(e){(m[key(e)]=m[key(e)]||[]).push(e)});return m}
// Next review: 7 days after a shaky or unfinished session; 21 days after a first solid one; none after two solid in a row.
function dueOf(list){var last=list[list.length-1];if(last.res!=='solid')return addDays(last.date,7);
  var prev=list[list.length-2];return prev&&prev.res==='solid'?null:addDays(last.date,21)}
function status(list){if(!list)return 'todo';return list[list.length-1].res==='solid'?'done':'redo'}
function planWeek(n){return WEEKS.filter(function(w){return w.n===n})[0]||WEEKS[WEEKS.length-1]}

// ---------- header and cards ----------
function stats(A){var t=today(),wn=weekNo(t),ws=weekStart(Math.max(wn,1)),we=addDays(ws,6),w=planWeek(Math.max(wn,1));
  var thisWk=st.log.filter(function(e){return e.date>=ws&&e.date<=we&&e.kind!=='study'}).length;
  var solid=T.filter(function(x){return status(A[x.id])==='done'}).length;
  var due=Object.keys(A).filter(function(k){var d=dueOf(A[k]);return d&&d<=t}).length;
  var mocks=st.log.filter(function(e){return e.kind==='mock'}).length;
  var h=$('stats');h.innerHTML='';
  [['Sessions this week',thisWk+' / '+w.s,thisWk>=w.s?'ok':''],['Logged',st.log.length,''],['Topics solid',solid+' / '+T.length,''],
   ['Reviews due',due,due?'bad':''],['Mock designs',mocks,'']].forEach(function(x){
    var d=el('div','stat '+x[2]);d.appendChild(el('b','',x[1]));d.appendChild(el('span','',x[0]));h.appendChild(d)});
  return {wn:wn,w:w,ws:ws,we:we,thisWk:thisWk}}
function bar(n,of,cls){var b=el('div','lc-meter'+(cls?' '+cls:''));b.setAttribute('role','progressbar');b.setAttribute('aria-valuemin',0);b.setAttribute('aria-valuemax',of);b.setAttribute('aria-valuenow',Math.min(n,of));
  var f=el('span');f.style.width=(of?Math.min(100,n/of*100):0)+'%';b.appendChild(f);return b}
function logBtn(t,kind){var b=el('button','ghost lc-log','Log');b.type='button';b.setAttribute('aria-label','Log a session on '+t.t);b.onclick=function(){openDlg(null,t,kind)};return b}
function week(A,S){var box=$('wk');box.innerHTML='';
  if(S.wn<1){box.appendChild(el('p','st','The plan starts on '+fmtDay(PLAN_START)+'.'));return}
  var head=el('p','lc-wkh');head.appendChild(el('b','','Week '+S.wn+(S.wn>WEEKS.length?' (after the plan)':'')));head.appendChild(document.createTextNode(' · '+fmtDay(S.ws)+' – '+fmtDay(S.we)));box.appendChild(head);
  box.appendChild(bar(S.thisWk,S.w.s,S.thisWk>=S.w.s?'ok':''));
  box.appendChild(el('p','st mute',S.thisWk+' of '+S.w.s+' design sessions this week (timed sketches and mocks count; Wed and Sat in the routine).'));
  if(S.w.ids.length){var ul=el('ul','lc-mini');S.w.ids.forEach(function(id){var t=byId[id];if(!t)return;var li=el('li');
      var a=el('a','',t.t);a.href='#t-'+t.id;a.onclick=function(ev){ev.preventDefault();jump(t.id)};li.appendChild(a);
      var s=status(A[t.id]);li.appendChild(el('span','res r-'+(s==='done'?'clean':s==='redo'?'sol':''),s==='done'?'Solid':s==='redo'?'Again':'To do'));
      li.appendChild(logBtn(t,'sketch'));ul.appendChild(li)});box.appendChild(ul)}
  if(S.w.extra)box.appendChild(el('p','st',S.w.extra));
  var nxt=WEEKS.filter(function(w){return w.n===S.wn+1})[0];
  if(nxt&&nxt.ids.length)box.appendChild(el('p','st mute','Next week: '+nxt.ids.map(function(id){var x=byId[id]?byId[id].t.replace(/^Design (a|an) /,''):'';return /^[A-Z][a-z]/.test(x)?x[0].toLowerCase()+x.slice(1):x}).join(', ')+'.'))}
function queue(A){var box=$('rs');box.innerHTML='';var t=today();
  var due=Object.keys(A).map(function(k){return {k:k,list:A[k],d:dueOf(A[k])}}).filter(function(x){return x.d}).sort(function(a,b){return a.d<b.d?-1:1});
  if(!due.length){box.appendChild(el('p','st mute','Nothing to review yet. Shaky topics come back after a week; first solid ones after three weeks.'));return}
  var ul=el('ul','lc-mini');due.slice(0,6).forEach(function(x){var e=x.list[x.list.length-1],i=info(e),li=el('li');
    if(i.topic){var a=el('a','',i.title);a.href='#t-'+i.topic.id;a.onclick=function(ev){ev.preventDefault();jump(i.topic.id)};li.appendChild(a)}else li.appendChild(el('span','',i.title));
    li.appendChild(el('span','due'+(x.d<=t?' late':''),x.d<=t?'due':fmtDay(x.d)));
    li.appendChild(logBtn(i.topic||{t:i.title,custom:e},'sketch'));ul.appendChild(li)});box.appendChild(ul);
  if(due.length>6)box.appendChild(el('p','st mute','+'+(due.length-6)+' more: filter the list by "Needs another go".'))}
function bars(A){var box=$('bars');box.innerHTML='';
  TRACKS.forEach(function(tr){var ts=T.filter(function(x){return x.k===tr}),done=ts.filter(function(x){return status(A[x.id])==='done'}).length,
    tried=ts.filter(function(x){return A[x.id]}).length,wk=ts.map(function(x){return x.w[0]}).filter(Boolean).sort(function(a,b){return a-b});
    var r=el('div','lc-bar');var l=el('div','lc-bl');l.appendChild(el('span','',tr));l.appendChild(el('span','badge',wk.length?'Wk '+wk[0]+(wk.length>1&&wk[wk.length-1]!==wk[0]?'–'+wk[wk.length-1]:''):'extra'));r.appendChild(l);
    r.appendChild(bar(done,ts.length,done&&done===ts.length?'ok':''));r.appendChild(el('span','st mute lc-bn',done+'/'+ts.length+' solid · '+tried+' started'));box.appendChild(r)})}

// ---------- table ----------
var view='plan';
function head(cols){var tr=el('tr');cols.forEach(function(c){var th=el('th','plain'+(c==='Wk'?' no':''),c);th.scope='col';tr.appendChild(th)});var h=$('thead');h.innerHTML='';h.appendChild(tr)}
function jump(id){if(view==='log'){view='all';syncView()}
  $('ftrk').value='';$('fst').value='';$('q').value='';render();var r=$('t-'+id);if(r){r.scrollIntoView({block:'center'});var d=r.querySelector('details');if(d)d.open=true;r.classList.add('flash');setTimeout(function(){r.classList.remove('flash')},1600)}}
function topicCell(t){var td=el('td','sd-topic');td.appendChild(el('b','',t.t));td.appendChild(el('p','st mute sd-ask','“'+t.ask+'”'));
  var d=el('details','sd-cover');d.appendChild(el('summary','','What to cover'));var ul=el('ul');t.cover.forEach(function(c){ul.appendChild(el('li','',c))});d.appendChild(ul);td.appendChild(d);return td}
function resCell(t){var td=el('td','sd-res');t.r.forEach(function(id){var r=R[id];if(!r)return;var a=ext(r.u,r.t,r.t+' ('+r.by+'), opens in a new tab');a.title=r.by;td.appendChild(a)});return td}
function table(A){var rows=$('rows');rows.innerHTML='';var q=$('q').value.trim().toLowerCase(),ft=$('ftrk').value,fs=$('fst').value;
  if(view==='log'){head(['Date','Topic','Track','Kind','Min','How it went','The key trade-off','']);
    var L=st.log.slice().sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:0}).filter(function(e){var i=info(e);
      return (!ft||i.track===ft)&&(!q||(i.title+' '+(e.note||'')).toLowerCase().indexOf(q)>-1)});
    L.forEach(function(e){var i=info(e),tr=el('tr');tr.appendChild(el('td','st',fmtDay(e.date)));
      var td=el('td');td.appendChild(el('span','',i.title));var u=safeUrl(e.url);if(u){td.appendChild(document.createTextNode(' '));td.appendChild(ext(u,'sketch','Open the sketch for '+i.title))}tr.appendChild(td);
      tr.appendChild(el('td','st',i.track));tr.appendChild(el('td','st',KIND[e.kind]||''));tr.appendChild(el('td','num',String(e.min)));
      tr.appendChild(el('td','st',null)).appendChild(el('span','res r-'+RCLS[e.res],RES[e.res]||''));
      tr.appendChild(el('td','st mute',e.note||''));
      var b=el('button','ghost lc-log','Edit');b.type='button';b.onclick=function(){openDlg(e)};tr.appendChild(el('td')).appendChild(b);rows.appendChild(tr)});
    $('count').textContent=L.length+' of '+st.log.length+' log entries';
    if(!L.length){var tr=el('tr','empty-row'),td=el('td',null,'No sessions yet. Use “+ Log a session” after each one.');td.colSpan=8;tr.appendChild(td);rows.appendChild(tr)}
    return}
  head(['Wk','Topic','Track','Read first','Last session','Sessions','']);
  var list=T.filter(function(t){return (view==='all'||t.w.length)&&(!ft||t.k===ft)&&(!fs||status(A[t.id])===fs)&&
    (!q||(t.t+' '+t.ask+' '+t.cover.join(' ')).toLowerCase().indexOf(q)>-1)});
  if(view==='plan')list.sort(function(a,b){return a.w[0]-b.w[0]});
  list.forEach(function(t){var a=A[t.id],tr=el('tr');tr.id='t-'+t.id;if(a&&status(a)==='done')tr.className='applied';
    tr.appendChild(el('td','no sd-wk',t.w.length?String(t.w[0]):'–'));tr.appendChild(topicCell(t));tr.appendChild(el('td','st',t.k));tr.appendChild(resCell(t));
    var last=a&&a[a.length-1];var lt=el('td','st');if(last){lt.appendChild(el('span','res r-'+RCLS[last.res],RES[last.res]));lt.appendChild(el('span','mute',' '+fmtDay(last.date)))}else lt.appendChild(el('span','mute','–'));tr.appendChild(lt);
    tr.appendChild(el('td','num',a?String(a.length):'0'));tr.appendChild(el('td')).appendChild(logBtn(t,a?'sketch':'study'));rows.appendChild(tr)});
  $('count').textContent=list.length+' topics'+(view==='plan'?' in the 12-week plan':'');
  if(!list.length){var tr2=el('tr','empty-row'),td2=el('td',null,'No topics match these filters.');td2.colSpan=7;tr2.appendChild(td2);rows.appendChild(tr2)}}

function render(){var A=attemptsBy();var S=stats(A);week(A,S);queue(A);bars(A);table(A)}

// ---------- dialog ----------
var dlg=$('dlg'),editing=null;
function setTop(){var v=$('ftop').value.trim(),t=byTitle[v.toLowerCase()];
  $('tinfo').textContent=t?(t.k+(t.w.length?' · plan week '+t.w[0]:'')):(v?'Not in the topic list: pick a track.':'');
  $('ctrkRow').hidden=!!t||!v}
function openDlg(e,t,kind){editing=e||null;$('ferr').textContent='';$('fdel').hidden=!e;$('dt').textContent=e?'Edit session':'Log a session';
  var i=e?info(e):null,c=e&&!e.tid?e:(t&&t.custom)||null;
  $('ftop').value=e?i.title:(t?t.t:'');$('fctrk').value=c&&c.track?c.track:'Classic designs';
  $('fdate').value=e?e.date:today();$('fkind').value=e?e.kind:(kind||'sketch');
  $('fmin').value=e?e.min:(timer.used?Math.max(1,Math.round(timer.used/60)):'');$('fres').value=e?e.res:'solid';
  $('fnote').value=e?(e.note||''):'';$('furl').value=e?(e.url||''):'';
  setTop();dlg.showModal();($('ftop').value?$('fmin'):$('ftop')).focus()}
$('ftop').addEventListener('input',setTop);
$('form').addEventListener('submit',function(ev){ev.preventDefault();var v=$('ftop').value.trim(),t=byTitle[v.toLowerCase()],m=parseInt($('fmin').value,10);
  if(!v){$('ferr').textContent='Name the topic.';return}
  if(!(m>=1&&m<=300)){$('ferr').textContent='Minutes must be between 1 and 300.';return}
  if(!$('fdate').value){$('ferr').textContent='Pick a date.';return}
  var u=$('furl').value.trim();if(u&&!safeUrl(u)){$('ferr').textContent='The link must start with https://';return}
  var rec=editing||{id:uid()};
  rec.date=$('fdate').value;rec.kind=$('fkind').value;rec.min=m;rec.res=$('fres').value;rec.note=$('fnote').value.trim().slice(0,300);rec.url=safeUrl(u);
  if(t){rec.tid=t.id;delete rec.title;delete rec.track}
  else{delete rec.tid;rec.title=v.slice(0,160);rec.track=$('fctrk').value}
  if(!editing)st.log.push(rec);save();dlg.close();timer.used=0;$('tlog').disabled=true;render()});
$('fcancel').onclick=function(){dlg.close()};
$('fdel').onclick=function(){if(!editing)return;st.log=st.log.filter(function(x){return x!==editing});save();dlg.close();render()};
$('logBtn').onclick=function(){openDlg()};

// ---------- timer ----------
var timer={len:45*60,left:45*60,run:null,used:0};
function paint(){var s=Math.abs(timer.left),t=(timer.left<0?'+':'')+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');$('clock').textContent=t;$('clock').classList.toggle('over',timer.left<0)}
function stop(){clearInterval(timer.run);timer.run=null;$('tgo').textContent='Start';timer.used=timer.len-timer.left;$('tlog').disabled=timer.used<30}
$('tgo').onclick=function(){if(timer.run){stop();return}var t0=Date.now(),l0=timer.left;$('tgo').textContent='Pause';$('tlog').disabled=true;
  timer.run=setInterval(function(){timer.left=l0-Math.floor((Date.now()-t0)/1000);paint()},250)};
$('trs').onclick=function(){clearInterval(timer.run);timer.run=null;timer.left=timer.len;timer.used=0;$('tgo').textContent='Start';$('tlog').disabled=true;paint()};
document.querySelectorAll('.lc-timer .seg button').forEach(function(b){b.onclick=function(){if(timer.run)return;
  document.querySelectorAll('.lc-timer .seg button').forEach(function(x){x.classList.toggle('on',x===b)});timer.len=timer.left=+b.dataset.m*60;timer.used=0;$('tlog').disabled=true;paint()}});
$('tlog').onclick=function(){openDlg()};

// ---------- filters, export, import ----------
function syncView(){document.querySelectorAll('#view button').forEach(function(x){x.classList.toggle('on',x.dataset.v===view)});$('fst').disabled=view==='log'}
document.querySelectorAll('#view button').forEach(function(b){b.onclick=function(){view=b.dataset.v;syncView();render()}});
['ftrk','fst'].forEach(function(id){$(id).onchange=render});$('q').oninput=render;
var bar0=document.querySelector('.bar');
var exp=el('button','ghost','Export');exp.type='button';exp.title='Download your log as a backup';bar0.appendChild(exp);
var imp=el('button','ghost','Import');imp.type='button';imp.title='Load a backup file (replaces the log in this browser)';bar0.appendChild(imp);
exp.onclick=function(){var a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(st,null,1)],{type:'application/json'}));a.download='design-log-'+today()+'.json';document.body.appendChild(a);a.click();a.remove()};
imp.onclick=function(){$('file').click()};
$('file').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);if(!d||!Array.isArray(d.log))throw 0;
  var ok=d.log.filter(function(e){return e&&typeof e.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(e.date)&&RES[e.res]&&KIND[e.kind]&&e.min>0});
  if(!confirm('Replace your log in this browser with '+ok.length+' entries from the file?'))return;
  st={v:1,log:ok.map(function(e){var known=e.tid&&byId[e.tid];return {id:String(e.id||uid()),date:e.date,kind:e.kind,min:Math.min(300,Math.round(+e.min)),res:e.res,note:String(e.note||'').slice(0,300),url:safeUrl(e.url),
    tid:known?e.tid:undefined,title:known?undefined:String(e.title||'Untitled').slice(0,160),track:known?undefined:(TRACKS.indexOf(e.track)>-1?e.track:'Classic designs')}})};save();render()}
  catch(x){alert('That file is not a system design log backup.')}};r.readAsText(f);this.value=''};
if(window.Sync)Sync.mount(bar0);if(window.Theme)Theme.mount(bar0);

// ---------- load ----------
fetch('data/design-topics.json').then(function(r){return r.json()}).then(function(d){
  TRACKS=d.tracks;R=d.resources;WEEKS=d.weeks;
  T=d.topics.map(function(t,i){t.i=i;return t});
  WEEKS.forEach(function(w){w.ids.forEach(function(id){var t=T.filter(function(x){return x.id===id})[0];if(t&&t.w.indexOf(w.n)<0)t.w.push(w.n)})});
  T.forEach(function(t){byId[t.id]=t;byTitle[t.t.toLowerCase()]=t});
  var dl=$('tlist');T.forEach(function(t){var o=el('option');o.value=t.t;dl.appendChild(o)});
  TRACKS.forEach(function(tr){var o=el('option',null,tr);o.value=tr;$('ftrk').appendChild(o);var o2=el('option',null,tr);o2.value=tr;$('fctrk').appendChild(o2)});
  render()}).catch(function(){$('count').textContent='Could not load the topic list. Reload the page.'});
paint();
})();
