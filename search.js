/* 地点搜索：Photon（OpenStreetMap），免 key。按当前地图中心做就近加权，返回带完整地址的候选 */
function photonParts(p){
var street = ((p.street || "") + (p.housenumber || "")).trim();
return [p.state, p.city, p.county, p.district, p.locality, street];
}
function joinParts(parts){
var out = [];
parts.forEach(function(x){
x = (x || "").trim();
if(x && out.indexOf(x) < 0) out.push(x);
});
return out.join(" ");
}
function normalizePlace(f, i){
var p = (f && f.properties) || {};
var c = (f && f.geometry && f.geometry.coordinates) || [0, 0];
var prec = p.housenumber ? 5 : (p.street ? 4 : (p.name ? 3 : (p.district || p.county ? 2 : 1)));
var admin = joinParts(photonParts(p));
return {
name: p.name || p.street || p.city || "",
addr: joinParts([admin, p.name]),
admin: admin,
lat: c[1], lng: c[0],
precision: prec,
order: i
};
}
function searchPlaces(q, bias){
var url = "https://photon.komoot.io/api/?limit=10&q=" + encodeURIComponent(q);
var hasBias = bias && isFinite(bias.lat) && isFinite(bias.lng);
if(hasBias) url += "&lat=" + encodeURIComponent(bias.lat) + "&lon=" + encodeURIComponent(bias.lng);
return fetch(url).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
var feats = (j && j.features) || [];
if(!feats.length && hasBias) return searchPlaces(q, null);
return feats.map(normalizePlace).filter(function(x){ return isFinite(x.lat) && isFinite(x.lng); });
}).catch(function(){ return []; });
}
function placeDistText(r, bias){
if(!bias || !isFinite(bias.lat) || !isFinite(bias.lng)) return "";
var d = distKm(bias, { lat: r.lat, lng: r.lng });
return (d < 0.005 ? " · 就在附近" : " · 距此 " + (d < 1 ? Math.round(d * 1000) + " 米" : d.toFixed(1) + " 公里"));
}
function renderPlaceResults(box, list, bias, onPick){
box._list = list;
box._onPick = onPick;
if(!list.length){
box.innerHTML = '<div class="tiny">没搜到。换个更具体的写法试试（比如只写地名「湖光岩」），或者直接拖动地图选点。</div>';
box.classList.remove("hidden");
return;
}
box.innerHTML = list.map(function(r, i){
return '<button type="button" data-pick="' + i + '"><span class="rname">' + esc(r.name || "未命名地点") + '</span><small>' + esc(r.admin || r.addr || "") + placeDistText(r, bias) + '</small></button>';
}).join("");
box.classList.remove("hidden");
if(!box._bound){
box._bound = true;
box.addEventListener("click", function(e){
var b = e.target.closest("[data-pick]");
if(!b) return;
var r = box._list && box._list[+b.getAttribute("data-pick")];
if(r && box._onPick) box._onPick(r);
});
}
}
function addrBias(){
var la = parseFloat($("f-lat").value), ln = parseFloat($("f-lng").value);
if(isFinite(la) && isFinite(ln)) return { lat: la, lng: ln };
if(S.home) return { lat: S.home.lat, lng: S.home.lng };
return null;
}
function pickAddrResult(r){
var inp = $("f-addr"), box = $("f-addr-res");
var label = r.addr || r.name || "";
inp.value = label;
$("f-lat").value = r.lat.toFixed(6);
$("f-lng").value = r.lng.toFixed(6);
pendingSource = "manual";
if(!$("f-name").value.trim() && r.name) $("f-name").value = r.name;
box.classList.add("hidden"); box.innerHTML = "";
inp.blur();
toast("已填入选中的地址");
var latKey = $("f-lat").value;
resolveAddress(r.lat, r.lng, r.name, r.addr).then(function(x){
if(!x || !x.addr) return;
if($("addForm").classList.contains("hidden") || $("f-lat").value !== latKey) return;
if(inp.value === label || !inp.value.trim()) inp.value = x.addr;
});
}
function bindAddrSuggest(){
var inp = $("f-addr"), box = $("f-addr-res");
if(!inp || !box) return;
var timer = null, seq = 0;
inp.addEventListener("input", function(){
clearTimeout(timer);
var q = inp.value.trim();
if(q.length < 2){ box.classList.add("hidden"); box.innerHTML = ""; return; }
timer = setTimeout(function(){
var my = ++seq;
box.classList.remove("hidden");
box.innerHTML = '<div class="tiny">正在搜索这个地址…</div>';
var bias = addrBias();
searchPlaces(q, bias).then(function(list){
if(my !== seq) return;
renderPlaceResults(box, list, bias, pickAddrResult);
});
}, 420);
});
inp.addEventListener("keydown", function(e){ if(e.key === "Escape") box.classList.add("hidden"); });
}
