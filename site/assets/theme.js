(function(){
'use strict';
// Light / dark / system. Stored in this browser only. Runs in <head> so there is no flash.
var KEY='careerTheme.v1',root=document.documentElement;
function get(){try{return localStorage.getItem(KEY)||''}catch(e){return ''}}
function apply(v){if(v)root.setAttribute('data-theme',v);else root.removeAttribute('data-theme')}
apply(get());
function cur(){return get()||(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}
window.Theme={mount:function(){
  var b=Shell.item('look',{label:'',icon:'moon',stay:true,act:function(){var n=cur()==='dark'?'light':'dark';try{localStorage.setItem(KEY,n)}catch(e){}apply(n);paint()}});
  function paint(){var d=cur()==='dark';b.relabel(d?'Switch to light theme':'Switch to dark theme',d?'sun':'moon')}
  paint()}};
})();
