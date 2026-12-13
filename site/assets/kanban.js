(function(){
'use strict';
var KEY='careerKanban.v1';
var COLS=[['backlog','Backlog'],['week','This week'],['doing','Doing'],['waiting','Waiting'],['done','Done']];
var LABELS=['Coding','System design','Applications','Referrals','Interview','Project','LinkedIn','Admin'];
var WIP_DOING=3;
// Starter cards are generic.
var SEED=[
 ['doing','Coding: one timed problem a day','Coding','',1,'Log each one: pattern, time, what went wrong'],
 ['week','Baseline mock: 1 medium, timed, talking aloud','Interview','',1,''],
 ['week','Apply: roles closing soonest first (ask for a referral before applying)','Applications','',1,''],
 ['week','Write the STAR stories (6)','Interview','',0,'Ambiguity, failure, a data-quality incident, scale, a project you led, a chatbot or AI feature'],
 ['week','One-page project spec and create the repo','Project','',0,'User-facing AI tool, evals, short demo'],
 ['week','Referral map: 30 contacts, send 5 asks','Referrals','',0,''],
 ['week','2 system design sessions (4-step method, RAG chatbot)','System design','',0,''],
 ['backlog','Create the shared tracker sheet','Admin','',1,''],
 ['backlog','Project v0 working end to end','Project','',0,''],
 ['backlog','LinkedIn post','LinkedIn','',0,''],
 ['backlog','Monthly retro prep: 3 lines on what works and what does not','Admin','',0,''],
 ['backlog','Portfolio rewrite','Project','',0,''],
 ['backlog','Project UI and a deployed demo','Project','',0,''],
 ['backlog','Make LinkedIn, Naukri and the resume match','Admin','',0,''],
 ['backlog','Weekly review: update tracker and pipeline','Admin','',0,'']
];
function uid(){return (window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)}
function seed(){return {v:1,cards:SEED.map(function(s,i){return {id:uid(),col:s[0],title:s[1],label:s[2],due:s[3],star:!!s[4],notes:s[5],order:i}})}}
var state;
try{state=JSON.parse(localStorage.getItem(KEY));}catch(e){}
if(!state||!Array.isArray(state.cards))state=seed();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}if(window.Sync)Sync.changed('kanban')}
if(window.Sync)Sync.register('kanban',function(){return {cards:state.cards.map(function(c){return {id:c.id,col:c.col,title:c.title,label:c.label,due:c.due,star:!!c.star,notes:c.notes||''}})}});
var $=function(id){return document.getElementById(id)};
var board=$('board'),dlg=$('dlg'),editing=null,dragId=null;
function opt(sel,vals,txt){sel.innerHTML='';vals.forEach(function(v,i){var o=document.createElement('option');o.value=v;o.textContent=txt?txt[i]:v;sel.appendChild(o)})}
opt($('label'),LABELS);opt($('col'),COLS.map(function(c){return c[0]}),COLS.map(function(c){return c[1]}));
(function(){var f=$('fLabel');LABELS.forEach(function(l){var o=document.createElement('option');o.value=l;o.textContent=l;f.appendChild(o)})})();
function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function move(id,col,beforeId){
  var c=state.cards.find(function(x){return x.id===id});if(!c)return;
  state.cards=state.cards.filter(function(x){return x.id!==id});c.col=col;
  var idx=beforeId?state.cards.findIndex(function(x){return x.id===beforeId}):-1;
  if(idx<0){var last=-1;state.cards.forEach(function(x,i){if(x.col===col)last=i});idx=last+1}
  state.cards.splice(idx,0,c);save();render()}
function step(c,dir){var i=COLS.findIndex(function(x){return x[0]===c.col})+dir;if(i>=0&&i<COLS.length)move(c.id,COLS[i][0])}
function visible(c){var l=$('fLabel').value,q=$('q').value.trim().toLowerCase();
  return (!l||c.label===l)&&(!q||(c.title+' '+(c.notes||'')).toLowerCase().indexOf(q)>-1)}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function render(){
  board.innerHTML='';var t=today();
  COLS.forEach(function(cd){
    var col=el('section','col');col.dataset.col=cd[0];
    var cards=state.cards.filter(function(c){return c.col===cd[0]});
    var h=el('h2');h.appendChild(el('span','',cd[1]));
    var n=el('span',cd[0]==='doing'&&cards.length>WIP_DOING?'warn':'',cards.length+(cd[0]==='doing'?' / '+WIP_DOING:''));
    if(cd[0]==='doing'&&cards.length>WIP_DOING)n.title='More than '+WIP_DOING+' in progress';h.appendChild(n);col.appendChild(h);
    cards.filter(visible).forEach(function(c){
      var d=el('article','card');d.draggable=true;d.dataset.id=c.id;
      d.appendChild(el('div','t',(c.star?'★ ':'')+c.title));
      var m=el('div','m');m.appendChild(el('span','tag',c.label));
      if(c.due){var late=c.due<t&&c.col!=='done';m.appendChild(el('span','due'+(late?' late':''),(late?'overdue ':'due ')+c.due))}
      var mv=el('span','mv');var a=el('button','','◀');a.title='Move left';a.setAttribute('aria-label','Move left');var b=el('button','','▶');b.title='Move right';b.setAttribute('aria-label','Move right');
      a.onclick=function(e){e.stopPropagation();step(c,-1)};b.onclick=function(e){e.stopPropagation();step(c,1)};mv.appendChild(a);mv.appendChild(b);m.appendChild(mv);d.appendChild(m);
      d.onclick=function(){openDlg(c)};
      d.ondragstart=function(e){dragId=c.id;d.classList.add('drag');e.dataTransfer.setData('text/plain',c.id);e.dataTransfer.effectAllowed='move'};
      d.ondragend=function(){d.classList.remove('drag')};
      d.ondragover=function(e){e.preventDefault()};
      d.ondrop=function(e){e.preventDefault();e.stopPropagation();if(dragId&&dragId!==c.id)move(dragId,c.col,c.id);dragId=null};
      col.appendChild(d)});
    var add=el('button','add','+ Add card');add.onclick=function(){openDlg(null,cd[0])};col.appendChild(add);
    col.ondragover=function(e){e.preventDefault();col.classList.add('over')};col.ondragleave=function(){col.classList.remove('over')};
    col.ondrop=function(e){e.preventDefault();col.classList.remove('over');if(dragId)move(dragId,cd[0]);dragId=null};
    board.appendChild(col)})}
function openDlg(c,col){editing=c;$('dt').textContent=c?'Edit card':'New card';
  $('title').value=c?c.title:'';$('label').value=c?c.label:LABELS[0];$('col').value=c?c.col:(col||'backlog');
  $('due').value=c?c.due:'';$('star').checked=c?!!c.star:false;$('notes').value=c?c.notes||'':'';$('del').style.display=c?'':'none';dlg.showModal();$('title').focus()}
$('cancel').onclick=function(){dlg.close()};
$('del').onclick=function(){if(editing&&confirm('Delete this card?')){state.cards=state.cards.filter(function(x){return x.id!==editing.id});save();render();dlg.close()}};
$('form').onsubmit=function(e){e.preventDefault();var v=$('title').value.trim();if(!v)return;
  if(editing){editing.title=v;editing.label=$('label').value;editing.due=$('due').value;editing.star=$('star').checked;editing.notes=$('notes').value;
    if(editing.col!==$('col').value){save();move(editing.id,$('col').value);dlg.close();return}}
  else state.cards.push({id:uid(),col:$('col').value,title:v,label:$('label').value,due:$('due').value,star:$('star').checked,notes:$('notes').value});
  save();render();dlg.close()};
$('fLabel').onchange=render;$('q').oninput=render;
$('exp').onclick=function(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='kanban-'+today()+'.json';a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},500)};
$('imp').onclick=function(){$('file').click()};
$('file').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var s=JSON.parse(r.result);if(!s||!Array.isArray(s.cards))throw 0;
  if(confirm('Replace the current board with this file?')){state=s;save();render()}}catch(e){alert('That file is not a board export.')}};r.readAsText(f);this.value=''};
$('rst').onclick=function(){if(confirm('Reset to the starter cards? Your current board will be lost (export first).')){state=seed();save();render()}};
render();
if(window.Sync)Sync.mount(document.querySelector('.bar'));
})();
