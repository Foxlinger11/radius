function showSettings(){
openSheet(
'<h3>设置</h3>' +
'<div class="act">' +
'<button id="setHome">设置基地位置<small>' + (S.home ? esc(S.home.label) + " · " + S.home.lat.toFixed(4) + ", " + S.home.lng.toFixed(4) : "还没设置") + '</small></button>' +
'<button id="setSample">载入示例数据<small>约 120 条、跨 12 周，先看看效果</small></button>' +
'<button id="setDropSample">删除示例数据<small>只删示例，保留你自己记的</small></button>' +
'<button id="setExport">导出数据<small>下载完整 JSON 备份</small></button>' +
'<button id="setImport">导入数据<small>从 JSON 文件合并进来，不会覆盖已有记录</small></button>' +
'<button id="setClear" style="color:var(--warn)">清空全部数据<small>会先自动下载备份，还要手动输入确认</small></button>' +
'</div>' +
(typeof snapListHtml === "function" ? snapListHtml() : '') +
'<button class="ghost" id="sheetClose" style="margin-top:14px">关闭</button>' +
'<input type="file" id="fileInput" accept="application/json,.json" class="hidden">'
);
document.querySelectorAll("#sheetBox [data-snap]").forEach(function(b){
b.onclick = function(){ restoreSnap(b.getAttribute("data-snap")); };
});
$("sheetClose").onclick = closeSheet;
$("setHome").onclick = showHomeForm;
$("setSample").onclick = function(){
if(S.visits.length && !confirm("这会用示例数据覆盖当前的 " + S.visits.length + " 条记录，继续？\n覆盖前会先自动下载一份备份。")) return;
if(S.visits.length) downloadBackup(S, "载入示例前");
try { localStorage.setItem("radius.v2.preSample", JSON.stringify(S)); } catch(e){}
S = sampleData();
save(); closeSheet(); renderAll(); go("radius");
toast("已载入 " + S.visits.length + " 条示例数据");
};
$("setDropSample").onclick = function(){
var kept = S.visits.filter(function(v){ return !/^s\d+$/.test(v.id || ""); });
var removed = S.visits.length - kept.length;
if(!removed){ toast("没有示例数据"); return; }
if(!confirm("删掉 " + removed + " 条示例记录，保留你自己的 " + kept.length + " 条？")) return;
var restoredHome = null;
try {
var bk = JSON.parse(localStorage.getItem("radius.v2.preSample") || "null");
if(bk){
var have = {};
kept.forEach(function(v){ have[v.id] = 1; });
(bk.visits || []).forEach(function(v){
if(!/^s\d+$/.test(v.id || "") && !have[v.id]){ kept.push(v); have[v.id] = 1; }
});
if(bk.home) restoredHome = bk.home;
localStorage.removeItem("radius.v2.preSample");
}
} catch(e){}
S.visits = kept;
if(restoredHome) S.home = restoredHome;
save(); closeSheet(); renderAll();
toast("已删除 " + removed + " 条示例数据" + (restoredHome ? "，基地已恢复" : ""));
};
$("setExport").onclick = function(){
S.lastExport = Date.now(); save();
downloadBackup(S, "");
var bi = $("backupInfo"); if(bi) bi.textContent = backupHintText();
toast("已导出完整备份");
};
$("setImport").onclick = function(){ $("fileInput").click(); };
$("fileInput").onchange = function(e){
var f = e.target.files[0];
if(!f) return;
var fr = new FileReader();
fr.onload = function(){
try{
var o = JSON.parse(fr.result);
if(!o || !Array.isArray(o.visits)) throw new Error("格式不对");
var have = {};
S.visits.forEach(function(v){ have[v.id] = 1; });
var added = 0;
o.visits.forEach(function(v){
if(v && v.id && !have[v.id]){ have[v.id] = 1; S.visits.push(v); added++; }
});
if(!S.trash) S.trash = [];
(Array.isArray(o.trash) ? o.trash : []).forEach(function(t){ if(t && t.v && t.v.id) S.trash.push(t); });
if(!S.home && o.home) S.home = o.home;
save(); closeSheet(); renderAll();
toast("导入完成：新增 " + added + " 条，原有 " + (S.visits.length - added) + " 条全部保留");
}catch(err){ toast("导入失败：文件格式不对"); }
};
fr.readAsText(f);
};
$("setClear").onclick = function(){
var ans = prompt("清空会删掉全部 " + S.visits.length + " 条记录。\n点确定后我会先自动下载一份完整备份。\n如仍要清空，请输入：清空");
if(ans !== "清空"){ toast("已取消，什么都没动"); return; }
downloadBackup(S, "清空前");
S = { home: null, visits: [], trash: [] };
try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){}
if(typeof wipeBackups === "function") wipeBackups();
closeSheet(); renderAll(); go("checkin");
toast("已清空（备份文件已下载）");
};
}
function showHomeForm(){
openSheet(
'<h3>设置基地位置</h3>' +
'<p class="tiny" style="margin:0 0 14px">半径从这里量出去。用当前位置定位最准，也可以直接填坐标。</p>' +
'<button class="primary" id="homeGeo" style="margin-bottom:12px">用当前位置</button>' +
'<div class="field"><label for="h-label">名称</label><input id="h-label" placeholder="例如 家 / 人民广场" value="' + esc(S.home ? S.home.label : "") + '"></div>' +
'<div class="row2">' +
'<div class="field"><label for="h-lat">纬度</label><input id="h-lat" inputmode="decimal" value="' + (S.home ? S.home.lat : "") + '" placeholder="31.2304"></div>' +
'<div class="field"><label for="h-lng">经度</label><input id="h-lng" inputmode="decimal" value="' + (S.home ? S.home.lng : "") + '" placeholder="121.4737"></div>' +
'</div>' +
'<button class="primary" id="homeSave">保存基地</button>' +
'<button class="ghost" id="homeCancel" style="margin-top:9px">返回</button>'
);
$("homeCancel").onclick = showSettings;
$("homeGeo").onclick = function(){
var btn = $("homeGeo");
btn.disabled = true; btn.textContent = "定位中…";
if(!navigator.geolocation){
btn.disabled = false; btn.textContent = "用当前位置";
toast("这个浏览器不支持定位，请手填坐标");
return;
}
navigator.geolocation.getCurrentPosition(function(pos){
$("h-lat").value = pos.coords.latitude.toFixed(6);
$("h-lng").value = pos.coords.longitude.toFixed(6);
btn.disabled = false; btn.textContent = "用当前位置";
toast("已填入坐标");
}, function(){
btn.disabled = false; btn.textContent = "用当前位置";
toast("定位失败，手填经纬度即可");
}, {timeout:8000, enableHighAccuracy:false});
};
$("homeSave").onclick = function(){
var lat = parseFloat($("h-lat").value), lng = parseFloat($("h-lng").value);
if(!isFinite(lat) || !isFinite(lng)){ toast("请填写有效的经纬度"); return; }
S.home = { lat: lat, lng: lng, label: $("h-label").value.trim() || "基地", at: new Date().toISOString() };
save(); closeSheet(); renderAll();
toast("基地已保存");
};
}
/* 视图切换 */
function go(view){
document.querySelectorAll("section.view").forEach(function(s){
s.classList.toggle("on", s.id === "view-" + view);
});
document.querySelectorAll(".tab").forEach(function(t){
t.classList.toggle("on", t.dataset.view === view);
});
window.scrollTo({top:0, behavior:"instant"});
}
function renderAll(){
renderCheckin();
renderRadius();
renderPattern();
}
/* 事件绑定 */
