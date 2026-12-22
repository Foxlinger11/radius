/* 地图选点：高德底图 + 自由拖动 + 地点搜索（结果按距离就近、显示完整地址） */
function openMapPicker(){
var lat = parseFloat($("f-lat").value), lng = parseFloat($("f-lng").value);
if(!isFinite(lat) || !isFinite(lng)){
if(S.home && isFinite(S.home.lat)){ lat = S.home.lat; lng = S.home.lng; }
else { lat = 31.2304; lng = 121.4737; }
}
var st = { zoom: 15, gcj: wgs2gcj(lat, lng), picked: null, seq: 0, timer: null };
openSheet(
'<h3>在地图上选点</h3>' +
'<div class="mapsearch"><input id="ms-q" placeholder="输入地址或地名，如 湖光岩" autocomplete="off"><button type="button" class="mini" id="ms-go">搜索</button></div>' +
'<div class="mapres hidden" id="ms-res"></div>' +
'<div class="mapview" id="mv"><div id="tiles"></div>' +
'<svg class="mappin" viewBox="0 0 26 34"><path d="M13 1C6.9 1 2 5.9 2 12c0 8.2 11 21 11 21s11-12.8 11-21c0-6.1-4.9-11-11-11z" fill="var(--accent)"/><circle cx="13" cy="12" r="4" fill="#fff"/></svg>' +
'<div class="mapctrl"><button type="button" id="mz-in" aria-label="放大">＋</button><button type="button" id="mz-out" aria-label="缩小">－</button></div>' +
'<div class="mapcoord" id="mcoord"></div></div>' +
'<p class="tiny maphint">拖动地图或点任意处，让针尖落在目的地；也可以在上面搜地址后从候选里挑。</p>' +
'<button type="button" class="primary" id="mapUse">用这里</button>' +
'<button type="button" class="ghost" id="mapCancel" style="margin-top:9px">取消</button>'
);
var mv = $("mv");
function tx(x, z){ return (x + 180) / 360 * Math.pow(2, z); }
function ty(y, z){ var s = Math.sin(y * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * Math.pow(2, z); }
function lngOf(x, z){ return x / Math.pow(2, z) * 360 - 180; }
function latOf(y, z){ var n = Math.PI - 2 * Math.PI * y / Math.pow(2, z); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); }
function draw(){
var w = mv.clientWidth, h = mv.clientHeight, z = st.zoom, n = Math.pow(2, z);
var cx = tx(st.gcj.lng, z), cy = ty(st.gcj.lat, z);
var left = cx * 256 - w / 2, top = cy * 256 - h / 2;
var html = "";
for(var px = Math.floor(left / 256); px <= Math.floor((left + w) / 256); px++){
for(var py = Math.floor(top / 256); py <= Math.floor((top + h) / 256); py++){
if(py < 0 || py >= n) continue;
var wx = ((px % n) + n) % n;
var sub = 1 + (((px + py) % 4) + 4) % 4;
html += '<img class="tile" alt="" draggable="false" src="https://webrd0' + sub + '.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=' + wx + '&y=' + py + '&z=' + z + '" style="left:' + (px * 256 - left).toFixed(1) + 'px;top:' + (py * 256 - top).toFixed(1) + 'px">';
}
}
$("tiles").innerHTML = html;
var wg = gcj2wgs(st.gcj.lat, st.gcj.lng);
$("mcoord").textContent = wg.lat.toFixed(5) + ", " + wg.lng.toFixed(5);
}
function moveCenterBy(dx, dy){
var z = st.zoom, n = Math.pow(2, z);
var cx = tx(st.gcj.lng, z) - dx / 256, cy = ty(st.gcj.lat, z) - dy / 256;
cx = Math.min(n - 0.001, Math.max(0.001, cx));
cy = Math.min(n - 0.001, Math.max(0.001, cy));
st.gcj = { lat: latOf(cy, z), lng: lngOf(cx, z) };
st.picked = null;
}
var drag = null;
mv.addEventListener("pointerdown", function(e){
drag = { x: e.clientX, y: e.clientY, moved: 0 };
try { mv.setPointerCapture(e.pointerId); } catch (err) {}
});
mv.addEventListener("pointermove", function(e){
if(!drag) return;
var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
if(dx || dy){
drag.moved += Math.abs(dx) + Math.abs(dy);
drag.x = e.clientX; drag.y = e.clientY;
moveCenterBy(dx, dy);
draw();
}
});
function endDrag(e){
if(!drag) return;
var moved = drag.moved; drag = null;
if(moved < 6 && e && typeof e.clientX === "number"){
var r = mv.getBoundingClientRect();
var dx = (e.clientX - r.left) - r.width / 2, dy = (e.clientY - r.top) - r.height / 2;
moveCenterBy(-dx, -dy);
draw();
}
}
mv.addEventListener("pointerup", endDrag);
mv.addEventListener("pointercancel", function(){ drag = null; });
$("mz-in").onclick = function(){ st.zoom = Math.min(18, st.zoom + 1); draw(); };
$("mz-out").onclick = function(){ st.zoom = Math.max(5, st.zoom - 1); draw(); };
$("mapCancel").onclick = closeSheet;
function doSearch(){
var q = $("ms-q").value.trim();
if(!q) return;
var box = $("ms-res");
var my = ++st.seq;
box.classList.remove("hidden");
box.innerHTML = '<div class="tiny">搜索中…</div>';
var bias = gcj2wgs(st.gcj.lat, st.gcj.lng);
searchPlaces(q, bias).then(function(list){
if(my !== st.seq) return;
if(!list.length){ box.innerHTML = '<div class="tiny">没搜到。换个更具体的写法试试（比如只写地名「湖光岩」），或者直接拖动地图选点。</div>'; box._list = []; return; }
renderPlaceResults(box, list, bias, function(r){
st.zoom = 16;
st.gcj = wgs2gcj(r.lat, r.lng);
st.picked = { lat: r.lat, lng: r.lng, name: r.name, addr: r.addr };
draw();
box.classList.add("hidden");
box.innerHTML = "";
});
});
}
$("ms-go").onclick = doSearch;
$("ms-q").addEventListener("input", function(){
clearTimeout(st.timer);
var q = $("ms-q").value.trim();
if(q.length < 2){ $("ms-res").classList.add("hidden"); return; }
st.timer = setTimeout(doSearch, 420);
});
$("ms-q").addEventListener("keydown", function(e){ if(e.key === "Enter"){ e.preventDefault(); clearTimeout(st.timer); doSearch(); } });
$("mapUse").onclick = function(){
var w = st.picked ? { lat: st.picked.lat, lng: st.picked.lng } : gcj2wgs(st.gcj.lat, st.gcj.lng);
var nm = st.picked ? (st.picked.name || "") : "";
var prelim = st.picked ? (st.picked.addr || "") : "";
$("f-lat").value = w.lat.toFixed(6);
$("f-lng").value = w.lng.toFixed(6);
if(prelim) $("f-addr").value = prelim;
if(nm && !$("f-name").value.trim()) $("f-name").value = nm;
closeSheet();
toast("已选好位置");
var latKey = $("f-lat").value;
resolveAddress(w.lat, w.lng, nm, prelim).then(function(r){
if(!r || !r.addr) return;
var inp = $("f-addr");
if(!inp || $("addForm").classList.contains("hidden") || $("f-lat").value !== latKey) return;
if(inp.value === prelim || !inp.value.trim()) inp.value = r.addr;
if(!$("f-name").value.trim() && r.short) $("f-name").value = r.short;
});
};
setTimeout(draw, 30);
}
