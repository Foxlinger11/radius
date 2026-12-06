function bind(){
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
var lat = parseFloat($("f-lat").value), lng = parseFloat($("f-lng").value);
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
S.visits.push({
id: "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
name: name, lat: lat, lng: lng, category: activeCat,
at: new Date().toISOString(), source: source, note: ""
});
save();
$("addForm").classList.add("hidden");
$("f-name").value = ""; $("f-lat").value = ""; $("f-lng").value = ""; $("f-km").value = "";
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
}
function hintForGeoError(err){
if(!err) return "定位失败，用下面的表单手动添加。";
if(err.code === 1) return "浏览器拒绝了定位权限（本地文件打开时常会这样）。用下面的表单手动添加。";
if(err.code === 2) return "暂时拿不到坐标。用下面的表单手动添加。";
if(err.code === 3) return "定位超时。用下面的表单手动添加。";
return "定位失败，用下面的表单手动添加。";
}
/* 启动 */
load();
injectAddControls();
bind();
document.querySelector('#f-cats .chip[data-cat="' + activeCat + '"]').classList.add("on");
renderAll();
if(!S.home){
$("geoHint").textContent = "先到设置里定个「家」，半径才有意义。";
}
