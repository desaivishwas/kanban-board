(function(){
'use strict';
// The header every page shares: a menu button that opens the page list, the page title, and one Options dialog.
// Loaded right after <header class="top" data-page="…" data-title="…">, so the header is there before the first paint.
// Pages add their own actions with Shell.item(); to add a page to the site, add a line to PAGES.
function svg(p){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>'}
var IC={
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',
 options:'<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="16" r="2.5"/>',
 board:'<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
 jobs:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
 resume:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4"/>',
 code:'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
 design:'<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
 download:'<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',upload:'<path d="M12 15V3M7 8l5-5 5 5M4 20h16"/>',reset:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
 sheet:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 9v12"/>',sync:'<path d="M20 11a8 8 0 0 0-14.5-3.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 3.5L20 15M20 20v-5h-5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'};
var PAGES=[['index','board','Plan board','Cards for this week and later'],['jobs','jobs','Job tracker','Roles in India, fit and status'],
 ['resume','resume','Resume builder','Match and tailor for a role'],['leetcode','code','LeetCode','Problems, timer and log'],['design','design','System design','Topics, timer and log']];
var SECTIONS=[['backup','Backup'],['sheet','Google Sheet'],['look','Appearance']];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function button(cls,icon,label){var b=el('button',cls);b.type='button';b.innerHTML=svg(IC[icon]);if(label)b.setAttribute('aria-label',label);return b}

// A button that shows and hides a panel. Escape or a click elsewhere closes it; tabbing out closes it too.
function popover(btn,panel){
  function set(open){panel.hidden=!open;btn.setAttribute('aria-expanded',open)}
  function within(n){return btn.contains(n)||panel.contains(n)}
  btn.setAttribute('aria-controls',panel.id);set(false);
  btn.addEventListener('click',function(){set(panel.hidden)});
  document.addEventListener('pointerdown',function(e){if(!panel.hidden&&!within(e.target))set(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden){set(false);btn.focus()}});
  panel.addEventListener('focusout',function(e){if(e.relatedTarget&&!within(e.relatedTarget))set(false)});
  return {close:function(){set(false)}}}

var head=document.querySelector('header.top'),page=head.dataset.page;
var menuBtn=button('icon ghost','menu','Open the page menu');menuBtn.setAttribute('aria-haspopup','dialog');
var logo=el('span','logo');logo.innerHTML=svg(IC.board);
var wrap=el('div','pop-wrap'),optBtn=button('ghost opt-btn','options'),optLabel=el('span','opt-label','Options'),dot=el('span','sync-dot');
dot.hidden=true;optBtn.appendChild(optLabel);optBtn.appendChild(dot);
var live=el('span','sr');live.setAttribute('role','status');
[optBtn,live].forEach(function(x){wrap.appendChild(x)});
[menuBtn,el('h1','',head.dataset.title),wrap].forEach(function(x){head.appendChild(x)});

// ---- page list
var drawer=el('dialog','drawer');drawer.setAttribute('aria-label','Pages');
var dh=el('div','drawer-head'),closeBtn=button('icon ghost','close','Close the page menu');
dh.appendChild(logo);dh.appendChild(el('b','','Career board'));dh.appendChild(closeBtn);drawer.appendChild(dh);
var nav=el('nav');nav.setAttribute('aria-label','Pages');
PAGES.forEach(function(p){var a=el('a');a.href=p[0]+'.html';a.innerHTML=svg(IC[p[1]]);
  var t=el('span');t.appendChild(el('b','',p[2]));t.appendChild(el('small','',p[3]));a.appendChild(t);
  if(p[0]===page){a.setAttribute('aria-current','page');a.autofocus=true}nav.appendChild(a)});
drawer.appendChild(nav);document.body.appendChild(drawer);
menuBtn.onclick=function(){drawer.showModal()};closeBtn.onclick=function(){drawer.close()};
drawer.onclick=function(e){if(e.target===drawer)drawer.close()}; // the backdrop

// ---- options dialog
var panel=el('dialog','opt-dlg'),oh=el('div','dlg-head'),ot=el('h2','','Options'),optClose=button('icon ghost','close','Close options'),groups={};
panel.id='options';ot.id='optTitle';panel.setAttribute('aria-labelledby','optTitle');oh.appendChild(ot);oh.appendChild(optClose);panel.appendChild(oh);
SECTIONS.forEach(function(s){var g=el('section'),list=el('div','opt-group'),h;g.hidden=true;g.setAttribute('aria-label',s[1]);h=el('div','opt-h');h.appendChild(el('h3','',s[1]));g.appendChild(h);g.appendChild(list);panel.appendChild(g);groups[s[0]]=list});
document.body.appendChild(panel);optBtn.setAttribute('aria-haspopup','dialog');
optBtn.onclick=function(){panel.showModal()};optClose.onclick=function(){panel.close()};
panel.onclick=function(e){if(e.target===panel)panel.close()}; // the backdrop: the contents cover the dialog's own box
// A short status beside a section's heading.
function note(section,node){groups[section].previousSibling.appendChild(node);return node}
// o: label, icon, hint, danger, act, stay (leave the dialog open after a click)
function item(section,o){
  var b=button('opt'+(o.danger?' danger':''),o.icon),t=el('span'),l=el('span','',o.label);t.appendChild(l);if(o.hint)t.appendChild(el('small','',o.hint));b.appendChild(t);
  b.onclick=function(){if(!o.stay)panel.close();o.act()};
  b.relabel=function(label,icon){l.textContent=label;b.querySelector('svg').innerHTML=IC[icon]};
  groups[section].parentNode.hidden=false;groups[section].appendChild(b);return b}
// The sync state shows as a dot on the Options button; a failure also changes the button's words, so it is not missed.
function syncState(text,cls){var bad=cls==='err';dot.hidden=!cls;dot.dataset.s=cls;optLabel.textContent=bad?'Sync failed':'Options';optBtn.classList.toggle('bad',bad);optBtn.title=cls?text:'';live.textContent=bad?text:''}
// On a phone each table row becomes a card with no header row, so every cell carries its column name for the CSS to show.
function labelCells(){var h=[].map.call(document.querySelectorAll('#thead th'),function(x){return x.textContent});
  document.querySelectorAll('#rows tr:not(.empty-row)').forEach(function(r){[].forEach.call(r.children,function(c,i){c.dataset.l=h[i]||''})})}
window.Shell={labelCells:labelCells,item:item,note:note,popover:popover,syncState:syncState};
})();
