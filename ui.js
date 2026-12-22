function toast(msg, actionLabel, actionFn){
var t = $("toast");
clearTimeout(t._tm);
t.innerHTML = esc(msg) + (actionLabel ? ' <button type="button" class="toast-act" id="toastAct">' + esc(actionLabel) + '</button>' : '');
t.classList.add("on");
t._tm = setTimeout(function(){ t.classList.remove("on"); }, actionLabel ? 8000 : 2000);
if(actionLabel && actionFn){
var b = $("toastAct");
if(b) b.onclick = function(){ clearTimeout(t._tm); t.classList.remove("on"); actionFn(); };
}
}
function fitViewport(){
var vv = window.visualViewport;
if(!vv) return;
var h = Math.round(vv.height), t = Math.round(vv.offsetTop);
var root = document.documentElement;
if(root._vvh !== h){ root._vvh = h; root.style.setProperty("--vvh", h + "px"); }
if(root._vvt !== t){ root._vvt = t; root.style.setProperty("--vvtop", t + "px"); }
var full = Math.max(window.innerHeight, h);
if(full - h > 120) root.classList.add("kb-open");
else if(!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "")) root.classList.remove("kb-open");
}
function initViewport(){
var root = document.documentElement;
if(window.visualViewport){
window.addEventListener("resize", fitViewport);
window.visualViewport.addEventListener("resize", fitViewport);
window.visualViewport.addEventListener("scroll", fitViewport);
fitViewport();
}
document.addEventListener("focusin", function(e){
if(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) root.classList.add("kb-open");
});
document.addEventListener("focusout", function(){
setTimeout(function(){
if(!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "")) root.classList.remove("kb-open");
}, 200);
});
}

function hintForGeoError(err){
if(!err) return "定位失败，用下面的表单手动添加。";
if(err.code === 1) return "浏览器拒绝了定位权限。用下面的表单手动添加，或点「地图选点」。";
if(err.code === 2) return "暂时拿不到坐标。用下面的表单手动添加。";
if(err.code === 3) return "定位超时。用下面的表单手动添加。";
return "定位失败，用下面的表单手动添加。";
}
