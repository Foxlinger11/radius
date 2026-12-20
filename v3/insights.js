function localInputValue(d){
d = d || new Date();
function p(x){ return String(x).padStart(2, "0"); }
return d.getFullYear() + "-" + p(d.getMonth()+1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes());
}
function placeKeyOf(v){
var n = ((v && v.name) || "").trim().toLowerCase();
return n ? "n:" + n : "c:" + v.lat.toFixed(3) + "," + v.lng.toFixed(3);
}
function topPlaces(n){
var map = {}, keys = [];
S.visits.forEach(function(v){
var k = placeKeyOf(v);
if(!map[k]){ map[k] = { v: v, count: 0, last: 0 }; keys.push(k); }
var e = map[k]; e.count++;
var t = new Date(v.at).getTime();
if(!(t < e.last)){ e.last = t; e.v = v; }
});
keys.sort(function(a, b){ return map[b].count - map[a].count || map[b].last - map[a].last; });
return keys.slice(0, n || 4).map(function(k){ return map[k]; });
}
function buildInsights(now){
var list = enriched();
var out = [];
if(!list.length) return out;
var recent90 = list.filter(function(r){ return daysAgo(r.t, now) <= 90; });
var base = recent90.length >= 5 ? recent90 : list;
// 1. 集中度
if(base.length >= 5){
var within3 = base.filter(function(r){ return r.d <= 3; }).length;
var p = Math.round(within3 / base.length * 100);
out.push({
score: 80 + (p >= 80 ? 20 : 0),
text: '过去 90 天你 <span class="n">' + p + '%</span> 的到访都在 3 公里以内——' +
(p >= 80 ? '生活半径基本被压缩在一个街区内。' : p >= 60 ? '活动范围不算小，但重心仍在家附近。' : '你其实一直在往远处走。')
});
}
// 2. 新鲜度
var last30 = list.filter(function(r){ return daysAgo(r.t, now) <= 30; });
var prev30 = list.filter(function(r){ var a = daysAgo(r.t, now); return a > 30 && a <= 60; });
if(last30.length >= 3 && prev30.length >= 3){
var placeKeyAll = function(r){ return placeKeyOf(r.v); };
var firstSeen = {};
list.slice().sort(function(a,b){ return a.t - b.t; }).forEach(function(r){ if(!firstSeen[placeKeyAll(r)]) firstSeen[placeKeyAll(r)] = r.t; });
var freshNow = last30.filter(function(r){ return daysAgo(firstSeen[placeKeyAll(r)], now) <= 30; }).length;
var freshPrev = prev30.filter(function(r){ var a = daysAgo(firstSeen[placeKeyAll(r)], now); return a > 30 && a <= 60; }).length;
var rn = Math.round(freshNow / last30.length * 100);
var rp = Math.round(freshPrev / prev30.length * 100);
out.push({
score: 90 + Math.abs(rn - rp),
text: '最近 30 天新地方占 <span class="n">' + rn + '%</span>，上一个 30 天是 <span class="n">' + rp + '%</span>——' +
(rn < rp - 8 ? '新鲜度在往下掉，你在重复已知的路线。' : rn > rp + 8 ? '明显在往外探，新地方变多了。' : '节奏很稳，没什么变化。')
});
}
// 3. 方位空白
var counts = dirCounts(list);
var blank = [];
counts.forEach(function(c, i){ if(c === 0) blank.push(DIRS[i]); });
if(blank.length){
out.push({
score: 95 + blank.length * 3,
text: blank.length === 1
? '「' + blank[0] + '」方向一个点都没有——它可能是你从没考虑过的那半张地图。'
: blank.length + ' 个方向从没去过：' + blank.join('、') + '。'
});
}
// 4. 周末/工作日不对称
var wkEnd = 0, wkDay = 0;
list.forEach(function(r){ var d = r.t.getDay(); if(d === 0 || d === 6) wkEnd++; else wkDay++; });
if(list.length >= 20){
var perDayWeekend = wkEnd / 2, perDayWeekday = wkDay / 5;
if(perDayWeekday > 0){
var ratio = perDayWeekend / perDayWeekday;
if(ratio < 0.45){
out.push({ score: 70, text: '工作日每天出门 <span class="n">' + perDayWeekday.toFixed(1) + '</span> 次，周末只有 <span class="n">' + perDayWeekend.toFixed(1) + '</span> 次——休息日你反而宅住了。' });
} else if(ratio > 2.2){
out.push({ score: 70, text: '你的出行几乎都集中在周末（工作日 ' + perDayWeekday.toFixed(1) + ' 次/天 vs 周末 ' + perDayWeekend.toFixed(1) + ' 次/天）。' });
}
}
}
// 5. 时段空白
var slots = [0,0,0,0,0,0];
list.forEach(function(r){ slots[timeSlot(r.t)]++; });
var emptySlots = [];
slots.forEach(function(c, i){ if(c === 0) emptySlots.push(TIMES[i]); });
if(emptySlots.length && emptySlots.length <= 3){
out.push({ score: 60, text: '「' + emptySlots.join('」「') + '」从没有过记录。你的活动时间其实很固定。' });
}
// 6. 扩张还是收缩
if(last30.length >= 4 && prev30.length >= 4){
var rNow = pct(last30.map(function(r){ return r.d; }), 0.9);
var rPrev = pct(prev30.map(function(r){ return r.d; }), 0.9);
var delta = rNow - rPrev;
if(Math.abs(delta) >= 0.4){
out.push({
score: 100,
text: delta > 0
? '有效半径从 <span class="n">' + rPrev.toFixed(1) + '</span> km 扩到 <span class="n">' + rNow.toFixed(1) + '</span> km——正在往外走。'
: '有效半径从 <span class="n">' + rPrev.toFixed(1) + '</span> km 收到 <span class="n">' + rNow.toFixed(1) + '</span> km——在收窄。'
});
}
}
// 7. 连续没出门
var days = {};
list.forEach(function(r){ days[dayKey(r.t)] = (days[dayKey(r.t)] || 0) + 1; });
var streak = 0;
for(var i = 1; i <= 60; i++){
var d = new Date(now); d.setDate(d.getDate() - i);
if(days[dayKey(d)]) break;
streak++;
}
if(streak >= 3){
out.push({ score: 88, text: '已经连续 <span class="n">' + streak + '</span> 天没有任何出门记录。' });
}
out.sort(function(a, b){ return b.score - a.score; });
return out;
}
/* 建议 */
function editVisit(id){
var v = null;
S.visits.forEach(function(x){ if(x.id === id) v = x; });
if(!v) return;
var dt = new Date(v.at);
var when = isNaN(dt.getTime()) ? "" : localInputValue(dt);
openSheet(
'<h3>修改这条记录</h3>' +
'<div class="field"><label for="e-name">地点名</label><input id="e-name" maxlength="40" value="' + esc(v.name || "") + '"></div>' +
'<div class="field"><label>类别</label><div class="chips" id="e-cats">' + CATS.map(function(c){
return '<button type="button" class="chip' + (c === (v.category || "其他") ? " on" : "") + '" data-ecat="' + c + '">' + c + '</button>';
}).join("") + '</div></div>' +
'<div class="field"><label for="e-when">什么时候去的</label><input id="e-when" type="datetime-local" value="' + when + '"></div>' +
'<button class="primary" id="e-save" type="button">保存修改</button>' +
'<button class="ghost" id="e-cancel" type="button" style="margin-top:9px">取消</button>'
);
var ecat = v.category || "其他";
$("e-cats").addEventListener("click", function(ev){
var b = ev.target.closest("[data-ecat]");
if(!b) return;
ecat = b.getAttribute("data-ecat");
document.querySelectorAll("#e-cats .chip").forEach(function(c){ c.classList.toggle("on", c.getAttribute("data-ecat") === ecat); });
});
$("e-cancel").onclick = closeSheet;
$("e-save").onclick = function(){
var nm = $("e-name").value.trim();
if(!nm){ toast("给这个地方起个名字"); return; }
var t = new Date($("e-when").value);
if(isNaN(t.getTime())) t = new Date(v.at);
if(t.getTime() > Date.now() + 60000) t = new Date();
v.name = nm; v.category = ecat; v.at = t.toISOString();
save(); closeSheet(); renderAll();
toast("已更新");
};
}
