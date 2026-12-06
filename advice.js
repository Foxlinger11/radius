function buildAdvice(now){
var list = enriched();
var out = [];
if(!list.length) return out;
var counts = dirCounts(list);
var blank = [];
counts.forEach(function(c, i){ if(c === 0) blank.push(i); });
var ds = list.map(function(r){ return r.d; });
var p90 = pct(ds, 0.9);
var band = p90 < 3 ? "5–8" : p90 < 6 ? "8–12" : "12–20";
if(blank.length){
out.push('「' + DIRS[blank[0]] + '」方向是空的。这周挑一个下午，往那边走 ' + band + ' 公里，找个能坐两小时的地方（咖啡馆、书店、公园都行），不用有目的。');
}
if(blank.length > 1){
out.push('另一个空方向是「' + DIRS[blank[1]] + '」。比起第一次，第二次更容易——用同样的方式，' + band + ' 公里、一个下午。');
}
var seen = {}, fresh = [];
list.slice().sort(function(a,b){ return a.t - b.t; }).forEach(function(r){
var k = (r.v.name||"") + "|" + r.v.lat.toFixed(3);
if(!seen[k]){ seen[k] = r.t; fresh.push(r); }
});
var lastNew = fresh.length ? fresh[fresh.length - 1].t : now;
var gap = daysAgo(lastNew, now);
if(gap >= 14){
out.push('已经 ' + gap + ' 天没去过一个从没到过的地方了。把「新地方」当成一件要排进日程的事，不然它永远排在后面。');
}
var slots = [0,0,0,0,0,0];
list.forEach(function(r){ slots[timeSlot(r.t)]++; });
var best = 0;
for(var i = 0; i < 6; i++) if(slots[i] > slots[best]) best = i;
if(slots.filter(function(c){ return c === 0; }).length){
out.push('你的记录集中在「' + TIMES[best] + '」。换个时段出门——同一个地方，早上和晚上会是两个世界，成本几乎为零。');
}
var filler = [
'下次去 ' + (p90 + 2).toFixed(0) + ' 公里外的地方试试。半径每往外扩一次，你能碰到的人和事就换了一批。',
'把常去的那家店换掉一次——同一个时间段、同样的预算，只是换个街区。这是最省力的「变大」。',
'给自己定一个下不为例：这个月至少两次，去一个完全没去过的地方，哪怕只坐二十分钟。'
];
var fi = 0;
while(out.length < 3 && fi < filler.length){ out.push(filler[fi++]); }
return out.slice(0, 3);
}
/* 渲染：规律 */
function renderPattern(){
var body = $("patternBody");
var now = new Date();
if(!S.home || S.visits.length < 3){
body.innerHTML = '<div class="card empty"><b>还看不出规律</b>记录满 3 个地方之后，这里会长出结论。<br>先去打卡，或者在设置里载入示例数据。</div>';
return;
}
var list = enriched();
var ins = buildInsights(now);
var adv = buildAdvice(now);
var html = '';
// 结论卡
if(ins.length){
html += '<div class="card"><h2>这一个月你是什么样</h2>';
html += '<p class="lede">' + ins[0].text + '</p>';
ins.slice(1, 3).forEach(function(it){
html += '<p class="muted" style="margin:0 0 8px;line-height:1.75">' + it.text + '</p>';
});
html += '</div>';
}
html += '<div class="card"><h2>12 周 · 每天出门次数</h2>' + calendarHeat(list, now) +
legend() + '</div>';
html += '<div class="card"><h2>星期 × 时段</h2>' + weekdayHeat(list) + legend() + '</div>';
html += '<div class="card"><h2>月度趋势 · 新地方 vs 老地方</h2>' + monthlyChart(list, now) + '</div>';
html += '<div class="card"><h2>走出去的具体建议</h2>' +
adv.map(function(t, i){
return '<div class="advice"><span class="num">' + (i+1) + '</span><p>' + t + '</p></div>';
}).join("") + '</div>';
body.innerHTML = html;
}
function legend(){
return '<div class="heatlegend"><span>少</span>' + [0.12,0.3,0.5,0.72,1].map(function(f){
return '<i style="background:var(--accent);opacity:' + f + '"></i>';
}).join("") + '<span>多</span></div>';
}
function calendarHeat(list, now){
var counts = {};
list.forEach(function(r){ counts[dayKey(r.t)] = (counts[dayKey(r.t)] || 0) + 1; });
var max = Math.max.apply(null, Object.keys(counts).map(function(k){ return counts[k]; }).concat([1]));
var today = new Date(now); today.setHours(0,0,0,0);
var dow = (today.getDay() + 6) % 7;                       // 周一 = 0
var endOfWeek = new Date(today); endOfWeek.setDate(today.getDate() + (6 - dow));
var start = new Date(endOfWeek); start.setDate(endOfWeek.getDate() - 83);
var cells = [];
for(var i = 0; i < 84; i++){
var d = new Date(start); d.setDate(start.getDate() + i);
var c = counts[dayKey(d)] || 0;
cells.push({ d: d, c: c, future: d > today });
}
var grid = '<div class="hm" style="grid-template-columns:repeat(12,1fr);grid-auto-flow:column;grid-template-rows:repeat(7,1fr)">';
// 按列填充：每周一列
for(var w = 0; w < 12; w++){
for(var k = 0; k < 7; k++){
var cell = cells[w*7 + k];
var op = cell.c === 0 ? 0 : 0.18 + 0.82 * (cell.c / max);
var st = cell.c === 0
? 'background:var(--track)'
: 'background:var(--accent);opacity:' + op.toFixed(2);
if(cell.future) st = 'background:transparent';
grid += '<span class="cell" style="' + st + '" title="' + dayKey(cell.d) + ' · ' + cell.c + ' 次"></span>';
}
}
grid += '</div>';
return grid;
}
