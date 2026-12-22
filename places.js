/* 坐标换算：WGS84 <-> GCJ02（高德底图是 GCJ02，存储统一用 GPS 的 WGS84） */
var _PI = 3.1415926535897932384626, _A = 6378245.0, _EE = 0.00669342162296594323;
function _outOfChina(lat, lng){ return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271; }
function _tLat(x, y){
var r = -100 + 2*x + 3*y + 0.2*y*y + 0.1*x*y + 0.2*Math.sqrt(Math.abs(x));
r += (20*Math.sin(6*x*_PI) + 20*Math.sin(2*x*_PI)) * 2/3;
r += (20*Math.sin(y*_PI) + 40*Math.sin(y/3*_PI)) * 2/3;
r += (160*Math.sin(y/12*_PI) + 320*Math.sin(y*_PI/30)) * 2/3;
return r;
}
function _tLng(x, y){
var r = 300 + x + 2*y + 0.1*x*x + 0.1*x*y + 0.1*Math.sqrt(Math.abs(x));
r += (20*Math.sin(6*x*_PI) + 20*Math.sin(2*x*_PI)) * 2/3;
r += (20*Math.sin(x*_PI) + 40*Math.sin(x/3*_PI)) * 2/3;
r += (150*Math.sin(x/12*_PI) + 300*Math.sin(x/30*_PI)) * 2/3;
return r;
}
function wgs2gcj(lat, lng){
if(_outOfChina(lat, lng)) return { lat: lat, lng: lng };
var dLat = _tLat(lng - 105, lat - 35), dLng = _tLng(lng - 105, lat - 35);
var radLat = lat / 180 * _PI, magic = Math.sin(radLat);
magic = 1 - _EE * magic * magic;
var sq = Math.sqrt(magic);
dLat = (dLat * 180) / ((_A * (1 - _EE)) / (magic * sq) * _PI);
dLng = (dLng * 180) / (_A / sq * Math.cos(radLat) * _PI);
return { lat: lat + dLat, lng: lng + dLng };
}
function gcj2wgs(lat, lng){
if(_outOfChina(lat, lng)) return { lat: lat, lng: lng };
var w = { lat: lat, lng: lng };
for(var i = 0; i < 4; i++){
var g = wgs2gcj(w.lat, w.lng);
w.lat += lat - g.lat;
w.lng += lng - g.lng;
}
return w;
}
/* 反查地址：BigDataCloud，免 key */
function reverseGeocode(lat, lng){
var url = "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + encodeURIComponent(lat) +
"&longitude=" + encodeURIComponent(lng) + "&localityLanguage=zh-Hans";
return fetch(url).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
if(!j) return null;
var names = [], adm = (j.localityInfo && j.localityInfo.administrative) || [];
adm.forEach(function(a){
if(a && a.name && a.name !== j.countryName && names.indexOf(a.name) < 0) names.push(a.name);
});
if(!names.length){
[j.principalSubdivision, j.city, j.locality].forEach(function(n){ if(n && names.indexOf(n) < 0) names.push(n); });
}
return { addr: names.join(" "), short: j.locality || j.city || j.principalSubdivision || "" };
}).catch(function(){ return null; });
}
function resolveAddress(lat, lng, name, fallback){
return reverseGeocode(lat, lng).then(function(g){
var shortName = (g && g.short) || "";
if(g && g.addr){
var a = g.addr;
if(name && a.indexOf(name) < 0) a += " " + name;
return { addr: a, short: name || shortName };
}
return { addr: fallback || "", short: name || shortName };
});
}
/* 常去的地方：先写感悟再记下 */
function openQuickNote(id){
var src = null;
S.visits.forEach(function(v){ if(v.id === id) src = v; });
if(!src) return;
openSheet(
'<h3>再记一次「' + esc(src.name || "未命名") + '」</h3>' +
'<p class="tiny" style="margin:0 0 12px">' + esc(src.addr || src.category || "") + ' · 时间记为现在</p>' +
'<div class="field"><label for="q-note">这一程的感悟</label><textarea id="q-note" rows="3" maxlength="300" placeholder="此刻想到什么？一句话也行"></textarea></div>' +
'<button type="button" class="primary" id="q-save">记下这一程</button>' +
'<button type="button" class="ghost" id="q-cancel" style="margin-top:9px">取消</button>'
);
$("q-cancel").onclick = closeSheet;
$("q-save").onclick = function(){
var note = $("q-note").value.trim();
if(!note){ toast("写一句这一程的感悟再记下"); $("q-note").focus(); return; }
S.visits.push({
id: "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
name: src.name, addr: src.addr || "", lat: src.lat, lng: src.lng, category: src.category || "其他",
at: new Date().toISOString(), source: src.source || "manual", note: note
});
save(); closeSheet(); renderAll();
toast("已记下「" + (src.name || "未命名") + "」");
};
setTimeout(function(){ if($("q-note")) $("q-note").focus(); }, 60);
}
/* 修改一条记录 */
function editVisit(id){
var v = null;
S.visits.forEach(function(x){ if(x.id === id) v = x; });
if(!v) return;
var dt = new Date(v.at);
var when = isNaN(dt.getTime()) ? "" : localInputValue(dt);
openSheet(
'<h3>修改这一程</h3>' +
'<div class="field"><label for="e-name">地点名</label><input id="e-name" maxlength="40" value="' + esc(v.name || "") + '"></div>' +
'<div class="field"><label for="e-addr">地图地址</label><input id="e-addr" maxlength="80" value="' + esc(v.addr || "") + '"></div>' +
'<div class="field"><label>类别</label><div class="chips" id="e-cats">' + CATS.map(function(c){
return '<button type="button" class="chip' + (c === (v.category || "其他") ? " on" : "") + '" data-ecat="' + c + '">' + c + '</button>';
}).join("") + '</div></div>' +
'<div class="field"><label for="e-when">什么时候去的</label><input id="e-when" type="datetime-local" value="' + when + '"></div>' +
'<div class="field"><label for="e-note">这一程的感悟</label><textarea id="e-note" rows="3" maxlength="300" placeholder="此刻想到什么？一句话也行">' + esc(v.note || "") + '</textarea></div>' +
'<button class="primary" id="e-save" type="button">保存修改</button>' +
'<button class="ghost" id="e-cancel" type="button" style="margin-top:9px">取消</button>'
);
var ecat = v.category || "其他";
$("e-cats").addEventListener("click", function(ev){
var b = ev.target.closest("[data-ecat]");
if(!b) return;
ecat = b.getAttribute("data-ecat");
document.querySelectorAll("#e-cats .chip").forEach(function(c){ c.classList.toggle("on", c.getAttribute("data-ecat") === ecat); });
});
$("e-cancel").onclick = closeSheet;
$("e-save").onclick = function(){
var nm = $("e-name").value.trim();
if(!nm){ toast("给这个地方起个名字"); return; }
var note = $("e-note").value.trim();
if(!note){ toast("写一句这一程的感悟再保存"); $("e-note").focus(); return; }
var t = new Date($("e-when").value);
if(isNaN(t.getTime())) t = new Date(v.at);
if(t.getTime() > Date.now() + 60000) t = new Date();
v.name = nm; v.addr = $("e-addr").value.trim(); v.category = ecat; v.at = t.toISOString(); v.note = note;
save(); closeSheet(); renderAll();
toast("已更新");
};
}
