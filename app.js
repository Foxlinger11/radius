function injectWhenField(){
if($("f-when")) return;
var frm = $("addForm");
var wf = document.createElement("div");
wf.className = "field";
wf.innerHTML = '<label for="f-when">什么时候去的</label><input id="f-when" type="datetime-local">';
frm.insertBefore(wf, frm.querySelector('button[type="submit"]'));
}
function bind(){
injectWhenField();
document.querySelectorAll(".tab").forEach(function(t){
t.onclick = function(){ go(t.dataset.view); };
});
$("btnSettings").onclick = showSettings;
$("sheet").onclick = function(e){ if(e.target === $("sheet")) closeSheet(); };
// 记录当前位置
$("btnRecord").onclick = function(){
var hint = $("geoHint");
if(!navigator.geolocation){
hint.textContent = "这个浏览器不支持定位，用下面的表单手动添加。";
openAdd(false);
return;
}
var btn = $("btnRecord");
btn.disabled = true; btn.textContent = "定位中…";
navigator.geolocation.getCurrentPosition(function(pos){
btn.disabled = false; btn.textContent = "记录当前位置";
hint.textContent = "已拿到坐标，补个名字就好。";
openAdd(true);
pendingSource = "gps";
$("f-lat").value = pos.coords.latitude.toFixed(6);
$("f-lng").value = pos.coords.longitude.toFixed(6);
$("f-name").focus();
}, function(err){
btn.disabled = false; btn.textContent = "记录当前位置";
hint.textContent = hintForGeoError(err);
openAdd(false);
}, {timeout:10000, enableHighAccuracy:true, maximumAge:0});
};
// 取消
$("btnCancelAdd").onclick = function(){
$("addForm").classList.add("hidden");
$("geoHint").textContent = "";
$("f-name").value = ""; $("f-lat").value = ""; $("f-lng").value = ""; $("f-km").value = "";
if($("f-when")) $("f-when").value = "";
};
// 类别 chip
$("f-cats").addEventListener("click", function(e){
var b = e.target.closest("[data-cat]");
if(!b) return;
activeCat = b.dataset.cat;
document.querySelectorAll("#f-cats .chip").forEach(function(c){
c.classList.toggle("on", c.dataset.cat === activeCat);
});
});
// 提交
$("addForm").addEventListener("submit", function(e){
e.preventDefault();
var name = $("f-name").value.trim();
if(!name){ toast("给这个地方起个名字"); $("f-name").focus(); return; }
var rawLat = $("f-lat").value.trim();
var lat = parseFloat(rawLat), lng = parseFloat($("f-lng").value);
if((rawLat.indexOf(",") >= 0 || rawLat.indexOf("，") >= 0) && !$("f-lng").value.trim()){
var parts = rawLat.split(/[,，\s]+/).filter(function(x){ return x !== ""; });
if(parts.length >= 2){ lat = parseFloat(parts[0]); lng = parseFloat(parts[1]); $("f-lat").value = parts[0]; $("f-lng").value = parts[1]; }
}
var source = pendingSource;
if(!isFinite(lat) || !isFinite(lng)){
var km = parseFloat($("f-km").value), dir = parseFloat($("f-dir").value);
if(!S.home){
toast("没有基地位置，先设置基地");
return;
}
if(!isFinite(km)){ toast("填经纬度，或者填距离和方位"); return; }
var pos = offsetFrom(S.home, km, isFinite(dir) ? dir : 0);
lat = pos.lat; lng = pos.lng;
source = "estimate";
}
var at = new Date($("f-when") && $("f-when").value ? $("f-when").value : Date.now());
if(isNaN(at.getTime()) || at.getTime() > Date.now() + 60000) at = new Date();
S.visits.push({
id: "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
name: name, lat: lat, lng: lng, category: activeCat,
at: at.toISOString(), source: source, note: ""
});
save();
$("addForm").classList.add("hidden");
$("f-name").value = ""; $("f-lat").value = ""; $("f-lng").value = ""; $("f-km").value = "";
if($("f-when")) $("f-when").value = "";
$("geoHint").textContent = "";
var d = S.home ? distKm(S.home, {lat:lat, lng:lng}) : null;
var dirTx = S.home ? DIRS[dirIndex(bearingDeg(S.home, {lat:lat, lng:lng}))] : "";
toast(d === null ? "记下了" : "记下了，离家 " + d.toFixed(1) + " 公里 " + dirTx);
renderAll();
});
// 删除
$("recentList").addEventListener("click", function(e){
var b = e.target.closest("[data-del]");
if(!b) return;
var id = b.dataset.del;
S.visits = S.visits.filter(function(v){ return v.id !== id; });
save(); renderAll();
toast("已删除");
});
// 常去的地方 / 首次引导 / 修改条目 / 备份时间
document.addEventListener("click", function(e){
var q = e.target.closest("[data-quick]");
if(q){ quickAdd(q.getAttribute("data-quick")); return; }
if(e.target.closest("#btnSetHome")){ showHomeForm(); return; }
var ed = e.target.closest("[data-edit]");
if(ed){ editVisit(ed.getAttribute("data-edit")); return; }
if(e.target.closest("#setExport")){
S.lastExport = Date.now(); save();
var bi = $("backupInfo"); if(bi) bi.textContent = backupHintText();
}
});
}
function hintForGeoError(err){
if(!err) return "定位失败，用下面的表单手动添加。";
if(err.code === 1) return "浏览器拒绝了定位权限（本地文件打开时常会这样）。用下面的表单手动添加。";
if(err.code === 2) return "暂时拿不到坐标。用下面的表单手动添加。";
if(err.code === 3) return "定位超时。用下面的表单手动添加。";
return "定位失败，用下面的表单手动添加。";
}
function quickAdd(id){
var src = null;
S.visits.forEach(function(v){ if(v.id === id) src = v; });
if(!src) return;
S.visits.push({
id: "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
name: src.name, lat: src.lat, lng: src.lng, category: src.category || "其他",
at: new Date().toISOString(), source: src.source || "manual", note: ""
});
save(); renderAll();
toast("已记下「" + (src.name || "未命名") + "」，记错了点条目右边的 × 删除");
}
function backupHintText(){
return S.lastExport
? ("上次备份：" + fmtDate(S.lastExport) + " · 记录只存在这个浏览器里")
: "还没备份过 · 记录只存在这个浏览器里，换设备或清缓存会丢，建议偶尔导出一份";
}
var _baseShowSettings = showSettings;
showSettings = function(){
_baseShowSettings();
var box = $("sheetBox");
if(box && !$("backupInfo")){
var info = document.createElement("p");
info.id = "backupInfo";
info.className = "tiny";
info.style.cssText = "margin:12px 0 0";
info.textContent = backupHintText();
box.insertBefore(info, $("sheetClose"));
}
};
/* 启动 */
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
window.addEventListener("load", function () {
navigator.serviceWorker.register("./sw.js").catch(function () {});
});
}
load();
injectAddControls();
bind();
document.querySelector('#f-cats .chip[data-cat="' + activeCat + '"]').classList.add("on");
renderAll();
if(!S.home){
$("geoHint").textContent = "先到设置里定个「家」，半径才有意义。";
}
