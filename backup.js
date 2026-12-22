/* 数据保险：每次保存写一份影子备份 + 每日快照（留 7 天），主数据读不出来时自动恢复 */
var BAK_KEY = "radius.v2.bak";
var SNAP_PREFIX = "radius.v2.snap.";
var SNAP_KEEP = 7;
var restoredNote = "";

function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function lsSet(k, v){ try { localStorage.setItem(k, v); return true; } catch(e){ return false; } }
function lsDel(k){ try { localStorage.removeItem(k); } catch(e){} }
function lsAllKeys(){ var out = []; try { for(var i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch(e){} return out; }

function cleanState(o){
if(!o || !Array.isArray(o.visits)) return null;
var visits = o.visits.filter(function(v){ return v && isFinite(v.lat) && isFinite(v.lng) && v.at; });
var trash = Array.isArray(o.trash) ? o.trash.filter(function(t){ return t && t.v && t.v.id; }) : [];
return { home: o.home || null, visits: visits, trash: trash, lastExport: o.lastExport || 0 };
}
function parseState(raw){
if(!raw) return null;
try { return cleanState(JSON.parse(raw)); } catch(e){ return null; }
}

function snapKeys(){
return lsAllKeys().filter(function(k){ return k.indexOf(SNAP_PREFIX) === 0; }).sort().reverse();
}
function pruneSnaps(){
var keys = snapKeys();
for(var i = SNAP_KEEP; i < keys.length; i++) lsDel(keys[i]);
}
function backupAfterSave(o){
var j = JSON.stringify(o);
lsSet(BAK_KEY, j);
lsSet(SNAP_PREFIX + dayKey(new Date()), j);
pruneSnaps();
}
function wipeBackups(){
lsDel(BAK_KEY);
snapKeys().forEach(function(k){ lsDel(k); });
lsDel("radius.v2.preSample");
}

/* 读取：主数据 → 影子备份 → 最新快照，哪份有数据用哪份，绝不轻易给空列表 */
function loadWithBackup(){
restoredNote = "";
var main = parseState(lsGet(KEY));
var bak = parseState(lsGet(BAK_KEY));
if(main && (main.visits.length > 0 || !bak || bak.visits.length === 0)) return main;
if(bak && bak.visits.length > 0){
restoredNote = "主数据读不到，已从影子备份恢复 " + bak.visits.length + " 条记录";
lsSet(KEY, JSON.stringify(bak));
return bak;
}
var keys = snapKeys();
for(var i = 0; i < keys.length; i++){
var s = parseState(lsGet(keys[i]));
if(s && s.visits.length > 0){
restoredNote = "主数据读不到，已从 " + keys[i].slice(SNAP_PREFIX.length) + " 的快照恢复 " + s.visits.length + " 条记录";
lsSet(KEY, JSON.stringify(s));
return s;
}
}
return main || null;
}

function downloadBackup(o, tag){
try {
var blob = new Blob([JSON.stringify(o, null, 2)], {type:"application/json"});
var a = document.createElement("a");
a.href = URL.createObjectURL(blob);
a.download = "半径备份-" + dayKey(new Date()) + (tag ? "-" + tag : "") + ".json";
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
return true;
} catch(e){ return false; }
}
function snapListHtml(){
var keys = snapKeys();
var rows = "";
keys.forEach(function(k){
var s = parseState(lsGet(k));
if(!s) return;
var d = k.slice(SNAP_PREFIX.length);
rows += '<div class="snaprow"><span>' + esc(d) + ' · ' + s.visits.length + ' 条</span><button type="button" class="mini" data-snap="' + esc(k) + '">恢复</button></div>';
});
if(!rows) return "";
return '<div class="snapbox"><h4>本机自动快照 · 最近 ' + SNAP_KEEP + ' 天</h4>' + rows + '</div>';
}
function restoreSnap(key){
var s = parseState(lsGet(key));
if(!s) return;
var d = key.slice(SNAP_PREFIX.length);
if(!confirm("用 " + d + " 的快照（" + s.visits.length + " 条）替换当前数据？\n当前数据会先自动下载一份备份。")) return;
downloadBackup(S, "恢复前");
S = { home: s.home, visits: s.visits, trash: s.trash || [], lastExport: S.lastExport || 0 };
save(); closeSheet(); renderAll();
toast("已恢复到 " + d + " 的快照");
}
