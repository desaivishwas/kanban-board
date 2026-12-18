(function(){
'use strict';
var KEY='careerResume.v1',$=function(i){return document.getElementById(i)};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var cv=$('cv'),jd=$('jd'),out=$('res');
try{cv.value=localStorage.getItem(KEY)||''}catch(e){}
function cnt(){$('cvn').textContent=cv.value.trim()?cv.value.trim().split(/\s+/).length+' words':'';$('jdn').textContent=jd.value.trim()?jd.value.trim().split(/\s+/).length+' words':''}
var lastReport='';
function chips(host,list,cls){list.forEach(function(i){var c=el('span','rc-chip '+cls,i.term);var t=[];if(i.level==='nice')t.push('nice to have');else if(i.level==='resp')t.push('role');else t.push('required');if(i.status==='partial')t.push('related: '+i.near);c.title=t.join(', ');
  if(i.level==='nice'){c.appendChild(el('small','',' nice'))}host.appendChild(c)})}
function card(title,sub){var c=el('section','rc-card');var h=el('h3','',title);c.appendChild(h);if(sub)c.appendChild(el('p','mute st',sub));return c}
function run(){
  out.innerHTML='';cnt();
  if(!cv.value.trim()||!jd.value.trim()){out.appendChild(el('p','empty',(!cv.value.trim()?'Paste your resume':'Paste the job description')+' to see the result.'));return}
  var r=ResumeCheck.analyse(jd.value,cv.value);lastReport=ResumeCheck.report(r);
  var top=el('div','rc-top');
  var sc=el('div','rc-score'+(r.score===null?'':r.score>=75?' hi':r.score>=50?' mid':' lo'));sc.appendChild(el('b','',r.score===null?'–':r.score+'%'));sc.appendChild(el('span','','keyword match'));top.appendChild(sc);
  var miss=r.items.filter(function(i){return i.status==='missing'}),part=r.items.filter(function(i){return i.status==='partial'}),ok=r.items.filter(function(i){return i.status==='match'});
  var st=el('div','stats');[['Matched',ok.length,'ok'],['Related',part.length,''],['Missing',miss.length,miss.length?'bad':'']].forEach(function(x){var d=el('div','stat '+x[2]);d.appendChild(el('b','',x[1]));d.appendChild(el('span','',x[0]));st.appendChild(d)});top.appendChild(st);
  var cp=el('button','','Copy report');cp.type='button';cp.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText(lastReport).then(function(){cp.textContent='Copied'},function(){cp.textContent='Copy failed'});setTimeout(function(){cp.textContent='Copy report'},1800)};top.appendChild(cp);
  out.appendChild(top);
  if(r.score===null)out.appendChild(el('p','empty','No known skill keywords were found in that posting. Check that you pasted the full description.'));
  var g=el('div','rc-grid');
  var c1=card('Missing from your resume','Asked for in the posting, not found in your resume.');var w=el('div','rc-chips');if(miss.length)chips(w,miss.sort(function(a,b){return (b.level==='req')-(a.level==='req')}),'miss');else w.appendChild(el('span','mute st','Nothing missing.'));c1.appendChild(w);g.appendChild(c1);
  var c2=card('Related only','You have a neighbouring skill. Reword only if it is genuinely the same.');w=el('div','rc-chips');if(part.length)chips(w,part,'part');else w.appendChild(el('span','mute st','None.'));c2.appendChild(w);g.appendChild(c2);
  var c3=card('Already covered');w=el('div','rc-chips');if(ok.length)chips(w,ok,'ok');else w.appendChild(el('span','mute st','No overlap found.'));c3.appendChild(w);g.appendChild(c3);
  var e=r.experience,c4=card('Experience asked');
  c4.appendChild(el('p','',e.ask===null?'The posting does not state years of experience.':'Posting asks for '+e.ask+'+ years.'));
  c4.appendChild(el('p','',e.have===null?'Your resume does not state years of experience.':'Your resume says '+e.have+'+ years.'));
  if(e.ask!==null&&e.have!==null)c4.appendChild(el('p','st '+(e.ask>e.have?'err':'ok'),e.ask>e.have?'Short by '+(e.ask-e.have)+' year(s). Check the experience gate before applying.':'Meets the stated minimum.'));g.appendChild(c4);
  out.appendChild(g);
  if(r.other.length){var c5=card('Other words the posting repeats','Not in your resume. Echo them only where they are true.');w=el('div','rc-chips');r.other.forEach(function(o){w.appendChild(el('span','rc-chip plain',o.term+' ×'+o.count))});c5.appendChild(w);out.appendChild(c5)}
  var h=r.hygiene,c6=card('Resume hygiene');var ul=el('ul','rc-list');
  [['Length',h.wordCount+' words (one page is about 450 to 650)'],['Bullets with a number',h.bullets?h.withNumbers+' of '+h.bullets:'no bullets detected'],['Sections',Object.keys(h.sections).map(function(k){return k+(h.sections[k]?' yes':' missing')}).join(', ')]].forEach(function(x){var li=el('li');li.appendChild(el('b','',x[0]+': '));li.appendChild(document.createTextNode(x[1]));ul.appendChild(li)});c6.appendChild(ul);out.appendChild(c6);
  var c7=card('What to improve');var ol=el('ol','rc-list');ResumeCheck.tips(r).forEach(function(x){ol.appendChild(el('li','',x))});c7.appendChild(ol);out.appendChild(c7);
}
var timer;function later(){clearTimeout(timer);timer=setTimeout(run,300)}
cv.oninput=function(){try{localStorage.setItem(KEY,cv.value)}catch(e){}cnt();later()};jd.oninput=function(){cnt();later()};
$('go').onclick=run;$('clj').onclick=function(){jd.value='';run();jd.focus()};
$('clr').onclick=function(){if(confirm('Remove the saved resume text from this browser?')){cv.value='';try{localStorage.removeItem(KEY)}catch(e){}run()}};
cnt();run();
if(window.Theme)Theme.mount(document.querySelector('.bar'));
})();
