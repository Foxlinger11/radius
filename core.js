"use strict";
var CATS = ["餐饮","工作","运动","社交","探索","其他"];
var DIRS = ["北","东北","东","东南","南","西南","西","西北"]; // 0° 起顺时针，每 45°
var TIMES = ["早晨","上午","中午","下午","晚上","深夜"];
var EARTH = 6371;
var KEY = "radius.v2";
var S = { home: null, visits: [] };
var activeCat = "探索";
var pendingCoords = null, pendingSource = "manual";
function $(id){ return document.getElementById(id); }
function toRad(d){ return d * Math.PI / 180; }
function toDeg(r){ return r * 180 / Math.PI; }
function distKm(a, b){
if(!a || !b) return 0;
var dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
var s = Math.sin(dLat/2)*Math.sin(dLat/2) +
Math.cos(toRad(a.lat))*Math.cos(toRad(b.lat))*Math.sin(dLng/2)*Math.sin(dLng/2);
return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(s)));
}
function bearingDeg(a, b){
var y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
var x = Math.cos(toRad(a.lat))*Math.sin(toRad(b.lat)) -
Math.sin(toRad(a.lat))*Math.cos(toRad(b.lat))*Math.cos(toRad(b.lng - a.lng));
return (toDeg(Math.atan2(y, x)) + 360) % 360;
}
function dirIndex(b){ return Math.round(b / 45) % 8; }
function offsetFrom(home, km, deg){
var d = km / EARTH, br = toRad(deg);
var lat1 = toRad(home.lat), lng1 = toRad(home.lng);
var lat2 = Math.asin(Math.sin(lat1)*Math.cos(d) + Math.cos(lat1)*Math.sin(d)*Math.cos(br));
var lng2 = lng1 + Math.atan2(Math.sin(br)*Math.sin(d)*Math.cos(lat1),
Math.cos(d) - Math.sin(lat1)*Math.sin(lat2));
return { lat: toDeg(lat2), lng: toDeg(lng2) };
}
function pct(arr, p){
if(!arr.length) return 0;
var a = arr.slice().sort(function(x,y){ return x-y; });
var i = (a.length - 1) * p;
var lo = Math.floor(i), hi = Math.ceil(i);
return a[lo] + (a[hi] - a[lo]) * (i - lo);
}
function dayKey(d){
var x = new Date(d);
return x.getFullYear() + "-" + String(x.getMonth()+1).padStart(2,"0") + "-" + String(x.getDate()).padStart(2,"0");
}
function daysAgo(d, now){
var a = new Date(d); a.setHours(0,0,0,0);
var b = new Date(now); b.setHours(0,0,0,0);
return Math.round((b - a) / 86400000);
}
function fmtDate(d){
var x = new Date(d);
return (x.getMonth()+1) + "月" + x.getDate() + "日";
}
function fmtClock(d){
var x = new Date(d);
return String(x.getHours()).padStart(2, "0") + ":" + String(x.getMinutes()).padStart(2, "0");
}
function fmtDateTime(d){
return fmtDate(d) + " " + fmtClock(d);
}
function esc(s){
return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
});
}
function timeSlot(d){
var h = new Date(d).getHours();
if(h >= 5 && h < 9) return 0;
if(h >= 9 && h < 12) return 1;
if(h >= 12 && h < 14) return 2;
if(h >= 14 && h < 18) return 3;
if(h >= 18 && h < 22) return 4;
return 5;
}
function toast(msg){
var t = $("toast");
t.textContent = msg;
t.classList.add("on");
clearTimeout(t._tm);
t._tm = setTimeout(function(){ t.classList.remove("on"); }, 2000);
}
function load(){
try{
var raw = localStorage.getItem(KEY);
if(raw){
var o = JSON.parse(raw);
if(o && Array.isArray(o.visits)){
S.home = o.home || null;
S.visits = o.visits.filter(function(v){
return v && isFinite(v.lat) && isFinite(v.lng) && v.at;
});
}
}
}catch(e){  }
}
function save(){
try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){}
}
function enriched(){
if(!S.home) return [];
return S.visits.map(function(v){
return {
v: v,
t: new Date(v.at),
d: distKm(S.home, v),
b: bearingDeg(S.home, v)
};
}).filter(function(r){ return !isNaN(r.t.getTime()); });
}
function ringBuckets(list){
var edges = [[0,1],[1,3],[3,5],[5,10],[10,20],[20,Infinity]];
return edges.map(function(e){
return {
label: e[1] === Infinity ? "20+ km" : e[0] + "–" + e[1] + " km",
n: list.filter(function(r){ return r.d >= e[0] && r.d < e[1]; }).length
};
});
}
function renderCheckin(){
$("homeLabel").textContent = S.home ? (S.home.label || "基地") : "未设置基地";
var cta = $("ctaHome");
if(!cta){
cta = document.createElement("div");
cta.id = "ctaHome";
var sec = $("view-checkin");
sec.insertBefore(cta, sec.firstChild);
}
if(!S.home){
cta.innerHTML = '<div class="card" style="border-color:var(--accent)"><h2>第一步 · 先定个「家」</h2><p class="muted" style="margin:0 0 12px">半径是从家量出去的。用定位最准，也可以手填坐标。</p><button type="button" class="primary" id="btnSetHome">设置我的家</button></div>';
}else if(cta.innerHTML){ cta.innerHTML = ''; }
var quick = $("quickWrap");
if(!quick){
quick = document.createElement("div");
quick.id = "quickWrap";
var rc = $("recentCard");
rc.insertBefore(quick, rc.firstChild);
}
var tops = S.visits.length >= 3 ? topPlaces(4) : [];
if(tops.length){
quick.innerHTML = '<div class="tiny" style="margin:-4px 0 8px">常去的地方 · 点一下记到现在</div><div class="chips" style="margin-bottom:16px">' +
tops.map(function(e){ return '<button type="button" class="chip" data-quick="' + esc(e.v.id) + '">' + esc(e.v.name || "未命名") + '</button>'; }).join("") + '</div>';
}else if(quick.innerHTML){ quick.innerHTML = ''; }
var list = $("recentList");
if(!S.visits.length){
list.innerHTML = '<li class="empty"><b>还没有记录</b>点上面的按钮记录第一个地方。<br>想去的地方先从最近的开始。</li>';
return;
}
var items = S.visits.slice().sort(function(a,b){ return new Date(b.at) - new Date(a.at); }).slice(0,20);
list.innerHTML = items.map(function(v){
var d = S.home ? distKm(S.home, v) : null;
var dir = S.home ? DIRS[dirIndex(bearingDeg(S.home, v))] : "";
var meta = [v.category || "其他", fmtDateTime(v.at)];
if(v.source === "estimate") meta.push("估算");
return '<li class="item">' +
'<span class="dot"></span>' +
'<div class="main" data-edit="' + esc(v.id) + '" style="cursor:pointer" title="点一下可以修改"><b>' + esc(v.name || "未命名") + '</b>' +
(v.addr ? '<span class="addr">' + esc(v.addr) + '</span>' : '') +
'<small>' + esc(meta.join(" · ")) + '</small>' +
(v.note ? '<span class="note">「' + esc(v.note) + '」</span>' : '') + '</div>' +
(d === null ? '' : '<span class="km">' + d.toFixed(1) + ' km ' + dir + '</span>') +
'<button class="del" data-del="' + esc(v.id) + '" aria-label="删除">×</button>' +
'</li>';
}).join("");
}
function openAdd(fromGps){
$("addForm").classList.remove("hidden");
$("addTitle").textContent = fromGps ? "补全这一程" : "手动记一程";
pendingSource = fromGps ? "gps" : "manual";
var wf = $("f-when");
if(wf) wf.value = localInputValue(new Date());
["f-addr", "f-note", "f-lat", "f-lng", "f-km"].forEach(function(id){ var el = $(id); if(el) el.value = ""; });
if(!S.home){
var w = $("addWarn");
w.classList.remove("hidden");
w.innerHTML = "还没设置基地位置。先去设置里定个「家」，距离和半径才算得出来。";
} else {
$("addWarn").classList.add("hidden");
}
if(!S.home) $("estBox").open = true;
$("addForm").scrollIntoView({behavior:"smooth", block:"start"});
}
