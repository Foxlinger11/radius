/* 地图选点：高德底图 + 自由拖动 + 地点搜索（Photon） */
function openMapPicker(){
var lat = parseFloat($("f-lat").value), lng = parseFloat($("f-lng").value);
if(!isFinite(lat) || !isFinite(lng)){
if(S.home && isFinite(S.home.lat)){ lat = S.home.lat; lng = S.home.lng; }
else { lat = 31.2304; lng = 121.4737; }
}
var st = { zoom: 15, gcj: wgs2gcj(lat, lng), picked: null };
openSheet(
'<h3>在地图上选点</h3>' +
'<div class="mapsearch"><input id="ms-q" placeholder="搜地点名，如 湖光岩" autocomplete="off"><button type="button" class="mini" id="ms-go">搜索</button></div>' +
'<div class="mapres hidden" id="ms-res"></div>' +
'<div class="mapview" id="mv"><div id="tiles"></div>' +
'<svg class="mappin" viewBox="0 0 26 34"><path d="M13 1C6.9 1 2 5.9 2 12c0 8.2 11 21 11 21s11-12.8 11-21c0-6.1-4.9-11-11-11z" fill="var(--accent)"/><circle cx="13" cy="12" r="4" fill="#fff"/></svg>' +
'<div class="mapctrl"><button type="button" id="mz-in" aria-label="放大">＋</button><button type="button" id="mz-out" aria-label="缩小">－</button></div>' +
'<div class="mapcoord" id="mcoord"></div></div>' +
'<p class="tiny maphint">拖动地图，让针尖落在目的地；点地图任意处可以直接把针挪过去。</p>' +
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
function addrOfProps(p){
return [p.state, p.city, p.district, p.street, p.name].filter(function(x, k, a){ return x && a.indexOf(x) === k; }).join(" ");
}
function doSearch(){
var q = $("ms-q").value.trim();
if(!q) return;
var box = $("ms-res");
box.classList.remove("hidden");
box.innerHTML = '<div class="tiny">搜索中…</div>';
fetch("https://photon.komoot.io/api/?limit=5&q=" + encodeURIComponent(q)).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
var feats = (j && j.features) || [];
if(!feats.length){ box.innerHTML = '<div class="tiny">没搜到，换个说法试试（比如「湖光岩」而不是「湛江湖光」），也可以直接拖地图。</div>'; return; }
box.innerHTML = feats.map(function(f, i){
var p = f.properties || {};
return '<button type="button" data-mres="' + i + '">' + esc(p.name || addrOfProps(p)) + '<small>' + esc(addrOfProps(p)) + '</small></button>';
}).join("");
box._feats = feats;
}).catch(function(){ box.innerHTML = '<div class="tiny">搜索服务暂时连不上，可以直接拖地图选点。</div>'; });
}
$("ms-go").onclick = doSearch;
$("ms-q").addEventListener("keydown", function(e){ if(e.key === "Enter"){ e.preventDefault(); doSearch(); } });
$("ms-res").addEventListener("click", function(e){
var b = e.target.closest("[data-mres]");
if(!b) return;
var f = $("ms-res")._feats && $("ms-res")._feats[+b.getAttribute("data-mres")];
if(!f) return;
var c = f.geometry.coordinates, p = f.properties || {};
st.zoom = 16;
st.gcj = wgs2gcj(c[1], c[0]);
st.picked = { lat: c[1], lng: c[0], name: p.name || "", addr: addrOfProps(p) };
draw();
$("ms-res").classList.add("hidden");
$("ms-res").innerHTML = "";
});
$("mapUse").onclick = function(){
var btn = $("mapUse");
var w = st.picked ? { lat: st.picked.lat, lng: st.picked.lng } : gcj2wgs(st.gcj.lat, st.gcj.lng);
$("f-lat").value = w.lat.toFixed(6);
$("f-lng").value = w.lng.toFixed(6);
if(st.picked){
if(st.picked.addr) $("f-addr").value = st.picked.addr;
if(!$("f-name").value.trim() && st.picked.name) $("f-name").value = st.picked.name;
closeSheet();
toast("已选好位置");
return;
}
btn.disabled = true; btn.textContent = "识别地址中…";
reverseGeocode(w.lat, w.lng).then(function(g){
if(g){
if(g.addr) $("f-addr").value = g.addr;
if(!$("f-name").value.trim() && g.short) $("f-name").value = g.short;
}
closeSheet();
toast(g ? "已选好位置，地址已自动填上" : "已选好位置；地址没识别到，可以手填");
});
};
setTimeout(draw, 30);
}
