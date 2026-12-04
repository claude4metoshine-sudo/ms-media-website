import { isOwner } from "../lib/auth.mjs";

const APP = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>MS MEDIA | Owner dashboard</title>
<style>
:root{--bg:#07050f;--card:#14111f;--line:#2b2640;--text:#f3f0fa;--mute:#a49fb8;--gold:#ffb23e;--bad:#ff7a7a;--ok:#7ddc9c}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 Outfit,system-ui,sans-serif;padding:16px 16px 48px}
main{max-width:760px;margin:0 auto}h1{font:800 1.5rem Manrope,Outfit,sans-serif;margin:8px 0 4px}h2{font:700 1.1rem Manrope,Outfit,sans-serif;margin:0 0 12px}
p{color:var(--mute);margin:0 0 16px}section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px;margin:16px 0}
label{display:block;font-weight:600;margin:12px 0 6px}input,select{width:100%;padding:14px;border-radius:10px;border:1px solid var(--line);background:#0d0a18;color:var(--text);font:inherit}
button{font:inherit;font-weight:700;border:0;border-radius:999px;padding:14px 22px;background:var(--gold);color:#1a1200;cursor:pointer;width:100%;margin-top:16px}
button:disabled{opacity:.5}button.ghost{background:transparent;color:var(--text);border:1px solid var(--line);width:auto;margin:0;padding:8px 14px;font-size:.9rem;white-space:nowrap}
button.ghost.on{background:var(--gold);color:#1a1200;border-color:var(--gold)}button.del{background:var(--bad);color:#2a0000;width:auto;margin:0;padding:6px 12px;font-size:.85rem}
:focus-visible{outline:3px solid var(--gold);outline-offset:2px}#msg{min-height:1.5em;margin-top:12px;font-weight:600}.err{color:var(--bad)}.good{color:var(--ok)}
.tabs{display:flex;gap:8px;overflow-x:auto;margin-bottom:12px;padding-bottom:4px}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.item{background:#0d0a18;border-radius:10px;overflow:hidden;border:1px solid var(--line)}.item img,.item video{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#000}
.item div{padding:8px;display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:.85rem}.item span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.note{font-size:.9rem;color:var(--mute)}[hidden]{display:none!important}
</style></head><body><main>
<h1>MS MEDIA owner dashboard</h1><p>Upload and manage the photos and videos shown in your website gallery.</p>
<section>
  <h2>Add photos or videos</h2>
  <label for="cat">Event type</label>
  <select id="cat"><option value="communion">Holy Communion &amp; Birthdays</option><option value="festival">Festivals</option><option value="wedding">Weddings</option><option value="decoration">Decorations</option></select>
  <label for="cap">Caption (optional)</label><input id="cap" maxlength="80" placeholder="e.g. Church feast, Thrissur">
  <label for="photos">Photos (multiple allowed)</label><input id="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple>
  <button id="upPhotos" type="button">Upload photos</button>
  <label for="videos">Videos (MP4 or WebM, up to 50 MB each)</label><input id="videos" type="file" accept="video/mp4,video/webm" multiple>
  <button id="upVideos" type="button">Upload videos</button>
  <p class="note">Photos are resized before upload. Videos are sent in small parts; keep this page open until the upload finishes.</p>
  <div id="msg" role="status" aria-live="polite"></div>
</section>
<section><h2>Media on your website</h2><div class="tabs" id="tabs"></div><div class="grid" id="grid"></div><p id="empty" hidden>No media here yet. Add some above.</p></section>
<button class="ghost" id="out" type="button">Sign out</button>
</main>
<script>
(function(){
  var NAMES={all:"All",communion:"Communion & Birthdays",festival:"Festivals",wedding:"Weddings",decoration:"Decorations"};
  var $=function(i){return document.getElementById(i)},list=[],tab="all";
  function api(method,qs,body){return fetch("/api/admin"+(qs||""),{method:method,body:body}).then(function(r){if(r.status===401)location.reload();return r;});}
  function load(){fetch("/api/gallery").then(function(r){if(!r.ok)throw new Error("Could not load gallery");return r.json();}).then(function(d){list=d;draw();}).catch(function(){$("msg").className="err";$("msg").textContent="Could not load the gallery. Refresh this page to try again.";});}
  function draw(){
    $("tabs").innerHTML="";
    Object.keys(NAMES).forEach(function(k){var b=document.createElement("button");b.type="button";b.className="ghost"+(k===tab?" on":"");b.textContent=NAMES[k];b.onclick=function(){tab=k;draw();};$("tabs").appendChild(b);});
    var items=list.filter(function(p){return tab==="all"||p.category===tab;});
    $("empty").hidden=items.length>0;$("grid").innerHTML="";
    items.forEach(function(p){
      var d=document.createElement("div");d.className="item";
      var media=document.createElement(p.type==="video"?"video":"img");
      if(p.type==="video"){media.src="/api/video/"+p.id;media.muted=true;media.playsInline=true;media.preload="metadata";}
      else{media.src="/api/img/"+p.id;media.alt=p.caption||"";media.loading="lazy";}
      var row=document.createElement("div"),s=document.createElement("span");s.textContent=(p.type==="video"?"Video · ":"Photo · ")+(p.caption||NAMES[p.category]);
      var x=document.createElement("button");x.type="button";x.className="del";x.textContent="Delete";
      x.onclick=function(){if(!confirm("Delete this "+(p.type==="video"?"video":"photo")+" from the website?"))return;x.disabled=true;api("DELETE","?id="+encodeURIComponent(p.id)).then(function(r){if(!r.ok)throw new Error("Delete failed");load();}).catch(function(){x.disabled=false;alert("Could not delete this item. Please try again.");});};
      row.appendChild(s);row.appendChild(x);d.appendChild(media);d.appendChild(row);$("grid").appendChild(d);
    });
  }
  function shrink(file){return createImageBitmap(file).then(function(bmp){var sc=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement("canvas");c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);return new Promise(function(res,rej){c.toBlob(function(b){b?res(b):rej(new Error("Could not resize photo"));},"image/jpeg",.82);});});}
  function status(message,kind){$("msg").className=kind||"";$("msg").textContent=message;}
  $("upPhotos").onclick=function(){
    var files=Array.prototype.slice.call($("photos").files),done=0,fail=0;
    if(!files.length){status("Choose at least one photo.","err");return;}
    $("upPhotos").disabled=true;
    (function next(){if(!files.length){$("upPhotos").disabled=false;$("photos").value="";status(done+" photo(s) uploaded"+(fail?"; "+fail+" failed. Try those again.":". They are now in the gallery."),fail?"err":"good");load();return;}
      var f=files.shift();status("Preparing photo "+(done+fail+1)+" of "+(done+fail+files.length+1)+"…");
      shrink(f).then(function(blob){return api("POST","?category="+$("cat").value+"&caption="+encodeURIComponent($("cap").value),blob);}).then(function(r){if(!r.ok)throw new Error("Upload failed");done++;}).catch(function(){fail++;}).then(next);
    })();
  };
  $("upVideos").onclick=function(){
    var files=Array.prototype.slice.call($("videos").files),done=0,fail=0;
    if(!files.length){status("Choose at least one MP4 or WebM video.","err");return;}
    $("upVideos").disabled=true;
    (function next(){if(!files.length){$("upVideos").disabled=false;$("videos").value="";status(done+" video(s) uploaded"+(fail?"; "+fail+" failed. Try those again.":". They are now in the gallery."),fail?"err":"good");load();return;}
      var file=files.shift();
      if(!/^video\/(mp4|webm)$/.test(file.type)||file.size>50*1024*1024||file.size===0){fail++;status("Skipped "+file.name+": choose MP4 or WebM up to 50 MB.");next();return;}
      var uploadId=(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,12));
      var chunkSize=3*1024*1024,count=Math.ceil(file.size/chunkSize),part=0;
      function sendPart(){
        if(part>=count){
          var q="?action=video-finish&uploadId="+uploadId+"&count="+count+"&size="+file.size+"&contentType="+encodeURIComponent(file.type)+"&category="+$("cat").value+"&caption="+encodeURIComponent($("cap").value);
          return api("POST",q).then(function(r){if(!r.ok)return r.json().then(function(d){throw new Error(d.error||"Could not finish video upload");});done++;next();});
        }
        var start=part*chunkSize,end=Math.min(file.size,start+chunkSize),blob=file.slice(start,end),current=part+1;
        status("Uploading "+file.name+" · part "+current+" of "+count+" ("+Math.round(end/file.size*100)+"%)");
        return api("POST","?action=video-chunk&uploadId="+uploadId+"&part="+part+"&category="+$("cat").value,blob)
          .then(function(r){if(!r.ok)throw new Error("Video part upload failed");part++;return sendPart();});
      }
      sendPart().catch(function(e){fail++;status("Could not upload "+file.name+": "+e.message,"err");next();});
    })();
  };
  $("out").onclick=function(){fetch("/api/login",{method:"DELETE"}).then(function(){location.reload();});};
  load();
})();
</script></body></html>`;

const LOGIN = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><meta name=\"robots\" content=\"noindex, nofollow\"><title>Sign in</title>\n<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07050f;color:#f3f0fa;font:16px/1.5 system-ui,sans-serif;padding:16px}\nform{width:100%;max-width:340px}h1{font-size:1.3rem;margin:0 0 16px}label{display:block;font-weight:600;margin-bottom:6px}\ninput{width:100%;padding:14px;border-radius:10px;border:1px solid #2b2640;background:#0d0a18;color:#f3f0fa;font:inherit}\nbutton{width:100%;margin-top:14px;padding:14px;border:0;border-radius:999px;background:#ffb23e;color:#1a1200;font:700 1rem system-ui;cursor:pointer}\n#e{color:#ff7a7a;min-height:1.5em;margin-top:10px}:focus-visible{outline:3px solid #ffb23e;outline-offset:2px}</style></head>\n<body><form id=\"f\"><h1>Owner sign in</h1><label for=\"p\">Password</label><input id=\"p\" type=\"password\" autocomplete=\"current-password\" required>\n<button type=\"submit\">Sign in</button><div id=\"e\" role=\"alert\"></div></form>\n<script>document.getElementById(\"f\").onsubmit=function(ev){ev.preventDefault();var e=document.getElementById(\"e\");e.textContent=\"\";\nfetch(\"/api/login\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({password:document.getElementById(\"p\").value})})\n.then(function(r){if(r.ok)location.reload();else e.textContent=\"Wrong password. Try again.\"}).catch(function(){e.textContent=\"No connection. Try again.\"})}</script></body></html>";

export default async (req) =>
  new Response(isOwner(req) ? APP : LOGIN, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "x-frame-options": "DENY" }
  });

export const config = { path: "/owner" };
