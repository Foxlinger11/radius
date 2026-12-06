function injectAddControls(){
$("f-cats").innerHTML = CATS.map(function(c){
return '<button type="button" class="chip" data-cat="' + c + '">' + c + '</button>';
}).join("");
$("f-dir").innerHTML = DIRS.map(function(d, i){
return '<option value="' + (i*45) + '">' + d + '</option>';
}).join("");
}
/* 渲染：我的半径 */
function renderRadius(){
var body = $("radiusBody");
if(!S.home){
body.innerHTML = '<div class="card empty"><b>先设置基地</b>半径是从「家」量出去的。<br>右上角设置里可以设置，也可以定位。</div>';
return;
}
var list = enriched();
if(list.length < 3){
body.innerHTML = '<div class="card empty"><b>数据还不够</b>至少记 3 个地方才画得出半径。<br>设置里有示例数据可以直接看效果。</div>';
return;
}
var ds = list.map(function(r){ return r.d; });
var maxD = Math.max.apply(null, ds);
var p90 = pct(ds, 0.9);
var med = pct(ds, 0.5);
var scaleMax = Math.max(10, Math.ceil(maxD / 5) * 5);
body.innerHTML =
'<div class="bigstat" style="margin-bottom:14px">' +
statCard(maxD.toFixed(1), "最大半径", "km") +
statCard(p90.toFixed(1), "有效半径", "km · 90分位") +
statCard(med.toFixed(1), "中位距离", "km") +
'</div>' +
'<div class="card"><h2>到访分布 · 以家为圆心</h2>' + polarSvg(list, scaleMax) +
'<p class="tiny" style="text-align:center;margin:10px 0 0">同心圈 = 1 / 3 / 5 / 10 km，越靠外越远</p></div>' +
'<div class="card"><h2>环带分布</h2><div class="bars">' + ringBars(ringBuckets(list)) + '</div></div>' +
'<div class="card"><h2>方位雷达</h2>' + radarSvg(dirCounts(list)) +
'<p class="tiny" style="text-align:center;margin:10px 0 0">' + dirComment(dirCounts(list)) + '</p></div>';
}
function statCard(v, label, unit){
return '<div class="stat"><b>' + v + '<em>' + unit + '</em></b><span>' + label + '</span></div>';
}
function polarSvg(list, scaleMax){
var W = 340, H = 340, cx = W/2, cy = H/2, R = 142;
function rr(km){
var f = Math.sqrt(Math.min(km, scaleMax) / scaleMax);
return R * f;
}
var out = ['<svg viewBox="0 0 ' + W + ' ' + H + '">'];
// 同心圈
[1,3,5,10].forEach(function(km){
if(km > scaleMax) return;
var r = rr(km);
out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r.toFixed(1) + '" fill="none" stroke="var(--border)" stroke-width="1"/>');
out.push('<text x="' + (cx + 3) + '" y="' + (cy - r + 11).toFixed(1) + '" font-size="9" fill="var(--text3)">' + km + '</text>');
});
// 十字轴
out.push('<line x1="' + (cx-R) + '" y1="' + cy + '" x2="' + (cx+R) + '" y2="' + cy + '" stroke="var(--border)" stroke-width="1" stroke-dasharray="2 4"/>');
out.push('<line x1="' + cx + '" y1="' + (cy-R) + '" x2="' + cx + '" y2="' + (cy+R) + '" stroke="var(--border)" stroke-width="1" stroke-dasharray="2 4"/>');
// 罗盘
var lab = [["北",0,-1],["东",1,0],["南",0,1],["西",-1,0]];
lab.forEach(function(l){
var x = cx + l[1] * (R + 14), y = cy + l[2] * (R + 14) + 4;
out.push('<text x="' + x + '" y="' + y + '" font-size="11" text-anchor="middle" fill="var(--text3)">' + l[0] + '</text>');
});
// 点
var tmax = Math.max.apply(null, list.map(function(r){ return +r.t; }));
var tmin = Math.min.apply(null, list.map(function(r){ return +r.t; }));
var span = Math.max(1, tmax - tmin);
list.slice().sort(function(a,b){ return a.t - b.t; }).forEach(function(r){
var rec = (r.t - tmin) / span;                 // 0 旧 → 1 新
var rad = rr(r.d);
var ang = toRad(r.b - 90);
var x = cx + rad * Math.cos(ang), y = cy + rad * Math.sin(ang);
var op = (0.28 + 0.6 * rec).toFixed(2);
out.push('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.1" fill="var(--accent)" fill-opacity="' + op + '"/>');
});
// 圆心
out.push('<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="var(--text)"/>');
out.push('</svg>');
return out.join("");
}
function ringBars(buckets){
var max = Math.max.apply(null, buckets.map(function(b){ return b.n; }).concat([1]));
return buckets.map(function(b){
var w = (b.n / max) * 100;
return '<div class="barrow"><span class="lbl">' + b.label + '</span>' +
'<span class="bar"><i style="width:' + w.toFixed(1) + '%"></i></span>' +
'<span class="cnt">' + b.n + '</span></div>';
}).join("");
}
function dirCounts(list){
var c = [0,0,0,0,0,0,0,0];
list.forEach(function(r){ c[dirIndex(r.b)]++; });
return c;
}
