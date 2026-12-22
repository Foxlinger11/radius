function findVisit(id){
for(var i = 0; i < S.visits.length; i++){ if(S.visits[i].id === id) return S.visits[i]; }
return null;
}
function askDeleteVisit(id){
var v = findVisit(id);
if(!v) return;
openSheet(
'<h3>删除这一条？</h3>' +
'<div class="delcard"><b>' + esc(v.name || "未命名") + '</b>' +
'<span class="tiny">' + esc(fmtDateTime(v.at) + (v.addr ? " · " + v.addr : "")) + '</span>' +
(v.note ? '<p>「' + esc(v.note) + '」</p>' : '') + '</div>' +
'<p class="tiny" style="margin:0 0 14px">这是你走过的轨迹，删掉就少了一段。确认删除后 8 秒内还能点「撤销」找回。</p>' +
'<button type="button" class="primary" id="delCancel">先不删</button>' +
'<button type="button" class="ghost danger" id="delConfirm" style="margin-top:9px">确认删除这一条</button>'
);
$("delCancel").onclick = closeSheet;
$("delConfirm").onclick = function(){
closeSheet();
deleteVisit(id);
};
}
function deleteVisit(id){
var idx = -1;
for(var i = 0; i < S.visits.length; i++){ if(S.visits[i].id === id){ idx = i; break; } }
if(idx < 0) return;
var v = S.visits[idx];
S.visits.splice(idx, 1);
if(!S.trash) S.trash = [];
S.trash.push({ v: v, index: idx, at: new Date().toISOString() });
if(S.trash.length > 30) S.trash.shift();
save();
renderAll();
toast("已删除「" + (v.name || "未命名") + "」", "撤销", undoLastDelete);
}
function undoLastDelete(){
if(!S.trash || !S.trash.length) return;
var t = S.trash.pop();
var idx = t.index;
if(typeof idx !== "number" || idx < 0 || idx > S.visits.length) idx = S.visits.length;
if(!findVisit(t.v.id)) S.visits.splice(idx, 0, t.v);
save();
renderAll();
toast("已找回「" + (t.v.name || "未命名") + "」");
}
