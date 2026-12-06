function weekdayHeat(list){
var m = [];
for(var i = 0; i < 7; i++){ m.push([0,0,0,0,0,0]); }
list.forEach(function(r){
var dow = (r.t.getDay() + 6) % 7;
m[dow][timeSlot(r.t)]++;
});
var max = 1;
m.forEach(function(row){ row.forEach(function(c){ if(c > max) max = c; }); });
var names = ["一","二","三","四","五","六","日"];
var out = '<div class="hm" style="grid-template-columns:26px repeat(6,1fr);align-items:center">';
out += '<span></span>';
TIMES.forEach(function(t){ out += '<span style="font-size:9.5px;color:var(--text3);text-align:center;line-height:1.2">' + t + '</span>'; });
m.forEach(function(row, ri){
out += '<span style="font-size:10px;color:var(--text3)">周' + names[ri] + '</span>';
row.forEach(function(c){
var op = c === 0 ? 0 : 0.18 + 0.82 * (c / max);
var st = c === 0 ? 'background:var(--track)' : 'background:var(--accent);opacity:' + op.toFixed(2);
out += '<span class="cell" style="' + st + '" title="' + c + ' 次"></span>';
});
});
out += '</div>';
return out;
}
function monthlyChart(list, now){
var months = [];
for(var i = 5; i >= 0; i--){
var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
months.push({ y: d.getFullYear(), m: d.getMonth(), label: (d.getMonth()+1) + "月", fresh: 0, repeat: 0 });
}
var seen = {};
list.slice().sort(function(a,b){ return a.t - b.t; }).forEach(function(r){
var k = (r.v.name||"") + "|" + r.v.lat.toFixed(3) + "|" + r.v.lng.toFixed(3);
var isNew = !seen[k];
seen[k] = true;
for(var i = 0; i < months.length; i++){
if(months[i].y === r.t.getFullYear() && months[i].m === r.t.getMonth()){
if(isNew) months[i].fresh++; else months[i].repeat++;
break;
}
}
});
var max = Math.max.apply(null, months.map(function(x){ return x.fresh + x.repeat; }).concat([1]));
var W = 320, H = 132, pad = 18, bw = (W - pad*2) / months.length;
var out = ['<svg viewBox="0 0 ' + W + ' ' + H + '">'];
months.forEach(function(mo, i){
var total = mo.fresh + mo.repeat;
var x = pad + i * bw + bw * 0.16;
var w = bw * 0.68;
var hR = (mo.repeat / max) * 92;
var hF = (mo.fresh / max) * 92;
var yBase = H - 26;
if(total){
out.push('<rect x="' + x.toFixed(1) + '" y="' + (yBase - hR).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hR.toFixed(1) + '" fill="var(--accent)" fill-opacity="0.32" rx="2"/>');
out.push('<rect x="' + x.toFixed(1) + '" y="' + (yBase - hR - hF).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hF.toFixed(1) + '" fill="var(--accent)" rx="2"/>');
}
out.push('<text x="' + (x + w/2).toFixed(1) + '" y="' + (H - 9) + '" font-size="9.5" text-anchor="middle" fill="var(--text3)">' + mo.label + '</text>');
});
out.push('</svg>');
out.push('<div style="display:flex;gap:16px;margin-top:10px;font-size:11.5px;color:var(--text3)">' +
'<span style="display:flex;align-items:center;gap:5px"><i style="width:9px;height:9px;border-radius:2px;background:var(--accent)"></i>新地方</span>' +
'<span style="display:flex;align-items:center;gap:5px"><i style="width:9px;height:9px;border-radius:2px;background:var(--accent);opacity:.32"></i>老地方</span></div>');
return out.join("");
}
/* 示例数据 */
function mulberry32(a){
return function(){
a |= 0; a = a + 0x6D2B79F5 | 0;
var t = Math.imul(a ^ a >>> 15, 1 | a);
t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
}
