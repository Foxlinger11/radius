function radarSvg(counts){
var W = 320, H = 300, cx = W/2, cy = H/2 + 6, R = 112;
var max = Math.max.apply(null, counts.concat([1]));
function pt(i, f){
var a = toRad(i * 45 - 90);
return [cx + R * f * Math.cos(a), cy + R * f * Math.sin(a)];
}
var out = ['<svg viewBox="0 0 ' + W + ' ' + H + '">'];
[0.25, 0.5, 0.75, 1].forEach(function(f){
var p = [0,1,2,3,4,5,6,7].map(function(i){ return pt(i, f).join(","); }).join(" ");
out.push('<polygon points="' + p + '" fill="none" stroke="var(--border)" stroke-width="1"/>');
});
var vals = counts.map(function(c, i){ return pt(i, Math.max(0.045, c / max)).join(","); }).join(" ");
out.push('<polygon points="' + vals + '" fill="var(--accent)" fill-opacity="0.18" stroke="var(--accent)" stroke-width="1.6" stroke-linejoin="round"/>');
counts.forEach(function(c, i){
var p = pt(i, Math.max(0.045, c / max));
out.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.8" fill="var(--accent)"/>');
var lp = pt(i, 1.24);
out.push('<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 3.5).toFixed(1) + '" font-size="10.5" text-anchor="middle" fill="' + (c === 0 ? 'var(--warn)' : 'var(--text3)') + '">' + DIRS[i] + (c === 0 ? " 空" : " " + c) + '</text>');
});
out.push('</svg>');
return out.join("");
}
function dirComment(counts){
var blank = [];
counts.forEach(function(c, i){ if(c === 0) blank.push(DIRS[i]); });
if(blank.length === 0) return "八个方向都踩过，没有死角。";
if(blank.length >= 5) return "超过一半的方向是空的：" + blank.join("、") + "。";
return "还没去过的方向：" + blank.join("、") + "。";
}
/* 洞察引擎 */

function ringBuckets(list){
var edges = [[0,1],[1,3],[3,5],[5,10],[10,20],[20,Infinity]];
return edges.map(function(e){
return {
label: e[1] === Infinity ? "20+ km" : e[0] + "–" + e[1] + " km",
n: list.filter(function(r){ return r.d >= e[0] && r.d < e[1]; }).length
};
});
}
