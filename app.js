function injectWhenField(){
if($("f-when")) return;
var frm = $("addForm");
var wf = document.createElement("div");
wf.className = "field";
wf.innerHTML = '<label for="f-when">什么时候去的</label><input id="f-when" type="datetime-local">';
frm.insertBefore(wf, frm.querySelector('button[type="submit"]'));
}
function resetAddForm(){
["f-name","f-addr","f-lat","f-lng","f-km","f-when","f-note"].forEach(function(id){
var el = $(id); if(el) el.value = "";
});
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
hint.textContent = "已拿到坐标，正在识别地址…";
openAdd(true);
pendingSource = "gps";
$("f-lat").value = pos.coords.latitude.toFixed(6);
$("f-lng").value = pos.coords.longitude.toFixed(6);
reverseGeocode(pos.coords.latitude, pos.coords.longitude).then(function(g){
if(g){
if(!$("f-addr").value.trim()) $("f-addr").value = g.addr;
if(!$("f-name").value.trim() && g.short) $("f-name").value = g.short;
hint.textContent = "已识别地址。补个名字、写一句感悟就行。";
}else{
hint.textContent = "已拿到坐标。地址可手填，也可以点「地图选点」。";
}
});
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
resetAddForm();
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
var note = $("f-note").value.trim();
if(!note){ toast("写一句这一程的感悟再保存"); $("f-note").focus(); return; }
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
if(!isFinite(km)){ toast("填经纬度、地图选点，或者填距离和方位"); return; }
var pos = offsetFrom(S.home, km, isFinite(dir) ? dir : 0);
lat = pos.lat; lng = pos.lng;
source = "estimate";
}
var at = new Date($("f-when") && $("f-when").value ? $("f-when").value : Date.now());
if(isNaN(at.getTime()) || at.getTime() > Date.now() + 60000) at = new Date();
S.visits.push({
id: "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
name: name, addr: $("f-addr").value.trim(), lat: lat, lng: lng, category: activeCat,
at: at.toISOString(), source: source, note: note
});
save();
$("addForm").classList.add("hidden");
resetAddForm();
$("geoHint").textContent = "";
var d = S.home ? distKm(S.home, {lat:lat, lng:lng}) : null;
var dirTx = S.home ? DIRS[dirIndex(bearingDeg(S.home, {lat:lat, lng:lng}))] : "";
toast(d === null ? "记下了" : "记下了，离家 " + d.toFixed(1) + " 公里 " + dirTx);
renderAll();
});
// 删除：先确认，删完还能撤销
$("recentList").addEventListener("click", function(e){
var b = e.target.closest("[data-del]");
if(!b) return;
askDeleteVisit(b.dataset.del);
});
// 常去的地方 / 首次引导 / 修改条目 / 地图选点 / 备份时间
document.addEventListener("click", function(e){
var ar = $("f-addr-res");
if(ar && !e.target.closest("#f-addr") && !e.target.closest("#f-addr-res")) ar.classList.add("hidden");
var q = e.target.closest("[data-quick]");
if(q){ openQuickNote(q.getAttribute("data-quick")); return; }
if(e.target.closest("#btnSetHome")){ showHomeForm(); return; }
var ed = e.target.closest("[data-edit]");
if(ed){ editVisit(ed.getAttribute("data-edit")); return; }
if(e.target.closest("#btnPickMap")){ openMapPicker(); return; }
if(e.target.closest("#setExport")){
S.lastExport = Date.now(); save();
var bi = $("backupInfo"); if(bi) bi.textContent = backupHintText();
}
});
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
bindAddrSuggest();
initViewport();
if(typeof restoredNote === "string" && restoredNote){
setTimeout(function(){ toast(restoredNote); }, 800);
}
else if(typeof backupAfterSave === "function"){ try{ backupAfterSave(S); }catch(e){} }
document.querySelector('#f-cats .chip[data-cat="' + activeCat + '"]').classList.add("on");
renderAll();
if(!S.home){
$("geoHint").textContent = "先到设置里定个「家」，半径才有意义。";
}
