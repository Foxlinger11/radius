function sampleData(){
var rnd = mulberry32(20261206);
var home = { lat: 31.2304, lng: 121.4737, label: "人民广场", at: new Date().toISOString() };
var names = {
"餐饮": ["巷口面馆","转角咖啡","楼下面包房","老张砂锅","日料小馆","湘菜馆","早餐铺","深夜粉店"],
"工作": ["公司","客户会议室","联合办公","共享空间"],
"运动": ["城市公园","健身房","河边跑道","篮球场","游泳馆"],
"社交": ["朋友家","清吧","茶馆","聚会餐厅"],
"探索": ["旧城街区","新开的书店","美术馆","江边步道","山脚小镇","周末市集","老厂房园区"],
"其他": ["超市","银行","医院","建材城","快递点"]
};
// 方向偏好：多用东/东北/南，西/西北偏少
var dirWeights = [0.13,0.23,0.25,0.14,0.15,0.07,0.03,0.00];
function pickDir(){
var r = rnd(), acc = 0;
for(var i = 0; i < 8; i++){ acc += dirWeights[i]; if(r <= acc) return i; }
return 2;
}
var pool = [];
var notes = {
"餐饮": ["一碗热汤下肚，今天才算真的开始。", "老板记得我不吃葱。这种被记得的感觉挺好。", "坐窗边看了一会儿街，什么也没想。"],
"工作": ["又是熟悉的那条路，闭着眼都能走。", "事情很多，但至少晚饭是好好吃的。", "换个地方干活，脑子好像转得快一点。"],
"运动": ["出了一身汗，天也亮了一点。", "跑起来的时候，烦恼跟不上。", "身体先醒过来，人再跟上。"],
"社交": ["和老朋友坐着，什么都不说也不尴尬。", "聊到一半才发现，大家都在硬撑。", "散场之后走了一段夜路，很安静。"],
"探索": ["原来拐过这个弯，是另一片天地。", "地图上多了一个点，心里也多了一点什么。", "出门前还犹豫，回来觉得值。", "陌生人的一句指路，让我在巷子里多绕了十分钟。"],
"其他": ["日常琐碎，也算是生活半径的一部分。", "顺手记一下，原来这就是我的日常。"]
};
function makePlace(cat, km, dir){
var src = names[cat] || names["其他"];
var nm = src[Math.floor(rnd() * src.length)];
var pos = offsetFrom(home, km, dir * 45 + (rnd() * 24 - 12));
return { name: nm, cat: cat, km: km, dir: dir, lat: +pos.lat.toFixed(6), lng: +pos.lng.toFixed(6) };
}
// 一开始就有的常去之地
pool.push(makePlace("工作", 1.9, 2));
pool.push(makePlace("工作", 2.5, 2));
pool.push(makePlace("餐饮", 0.8, 3));
pool.push(makePlace("餐饮", 1.4, 2));
pool.push(makePlace("运动", 2.1, 4));
pool.push(makePlace("其他", 0.6, 0));
pool.push(makePlace("其他", 1.1, 3));
pool.push(makePlace("社交", 2.3, 1));
var visits = [];
var now = new Date();
var id = 1;
for(var ago = 83; ago >= 0; ago--){
var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago);
var dow = day.getDay();
var weekend = (dow === 0 || dow === 6);
if(rnd() > (weekend ? 0.95 : 0.62)) continue;
var n = rnd() < 0.62 ? 2 : 1;
for(var j = 0; j < n; j++){
var place, roll = rnd();
if(ago % 21 === 3 && j === 0){
// 每月一两次远途探索：一定是新地方
place = makePlace("探索", 9 + rnd() * 12, pickDir());
pool.push(place);
} else {
var cat;
if(roll < 0.62) cat = weekend ? (rnd() < 0.5 ? "餐饮" : "社交") : "工作";
else if(roll < 0.82) cat = "运动";
else if(roll < 0.93) cat = "餐饮";
else cat = "探索";
var sameCat = pool.filter(function(p){ return p.cat === cat; });
if(cat !== "探索" && sameCat.length && rnd() < 0.72){
place = sameCat[Math.floor(rnd() * sameCat.length)];
} else {
var km = cat === "探索" ? 5 + rnd() * 6 : 0.4 + rnd() * 2.6;
place = makePlace(cat, km, pickDir());
pool.push(place);
}
}
var hour = weekend ? (13 + Math.floor(rnd() * 8)) : (19 + Math.floor(rnd() * 3));
if(hour > 23) hour = 23;
var at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, Math.floor(rnd() * 60));
visits.push({
id: "s" + (id++),
name: place.name,
lat: place.lat,
lng: place.lng,
category: place.cat,
at: at.toISOString(),
source: "estimate",
note: (notes[place.cat] && notes[place.cat][Math.abs(Math.floor(place.lng * 1000)) % notes[place.cat].length]) || ""
});
}
}
return { home: home, visits: visits };
}
/* 设置面板 */
function openSheet(html){
$("sheetBox").innerHTML = html;
$("sheet").classList.add("on");
}
function closeSheet(){ $("sheet").classList.remove("on"); }
