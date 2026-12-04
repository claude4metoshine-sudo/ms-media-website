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
  "use strict";
  var $=function(id){return document.getElementById(id);};
  var names={all:"All",communion:"Communion & Birthdays",festival:"Festivals",wedding:"Weddings",decoration:"Decorations"};
  var items=[],active="all";
  function message(text,kind){var el=$("msg");el.className=kind||"";el.textContent=text;}
  window.addEventListener("error",function(e){message("Dashboard script error: "+(e.message||"Please refresh and try again."),"err");});
  window.addEventListener("unhandledrejection",function(e){message("Dashboard error: "+(e.reason&&e.reason.message||"Please try again."),"err");});
  async function request(method,query,body){
    var response=await fetch("/api/admin"+(query||""),{method:method,body:body,credentials:"same-origin",cache:"no-store"});
    var data={};try{data=await response.json();}catch(_){}
    if(response.status===401){message("Your owner sign-in expired. Please sign in again.","err");throw new Error("Sign-in expired");}
    if(!response.ok)throw new Error(data.error||("Server error "+response.status));
    return data;
  }
  function draw(){
    var tabs=$("tabs"),grid=$("grid");tabs.innerHTML="";grid.innerHTML="";
    Object.keys(names).forEach(function(key){
      var b=document.createElement("button");b.type="button";b.className="ghost"+(key===active?" on":"");b.textContent=names[key];
      b.onclick=function(){active=key;draw();};tabs.appendChild(b);
    });
    var shown=items.filter(function(x){return active==="all"||x.category===active;});
    $("empty").hidden=shown.length!==0;
    shown.forEach(function(item){
      var card=document.createElement("div");card.className="item";
      var media=document.createElement(item.type==="video"?"video":"img");
      if(item.type==="video"){media.src="/api/video/"+encodeURIComponent(item.id);media.muted=true;media.playsInline=true;media.preload="metadata";}
      else{media.src="/api/img/"+encodeURIComponent(item.id);media.alt=item.caption||"";media.loading="lazy";}
      var row=document.createElement("div"),label=document.createElement("span"),del=document.createElement("button");
      label.textContent=(item.type==="video"?"Video · ":"Photo · ")+(item.caption||names[item.category]||"Event");
      del.type="button";del.className="del";del.textContent="Delete";
      del.onclick=async function(){
        if(!window.confirm("Delete this media from the website?"))return;
        del.disabled=true;
        try{await request("DELETE","?id="+encodeURIComponent(item.id));await load();message("Media deleted from your website.","good");}
        catch(err){del.disabled=false;message("Delete failed: "+err.message,"err");}
      };
      row.appendChild(label);row.appendChild(del);card.appendChild(media);card.appendChild(row);grid.appendChild(card);
    });
  }
  async function load(){
    try{var response=await fetch("/api/gallery",{cache:"no-store",credentials:"same-origin"});if(!response.ok)throw new Error("Gallery request failed ("+response.status+")");items=await response.json();draw();}
    catch(err){message("Could not load your media list: "+err.message,"err");}
  }
  function jpegBlob(file){
    return new Promise(function(resolve,reject){
      var url=URL.createObjectURL(file),img=new Image();
      img.onload=function(){
        try{
          var scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
          var canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
          var ctx=canvas.getContext("2d");if(!ctx)throw new Error("Your browser could not prepare this photo.");
          ctx.drawImage(img,0,0,canvas.width,canvas.height);
          canvas.toBlob(function(blob){URL.revokeObjectURL(url);if(blob)resolve(blob);else reject(new Error("Photo conversion failed. Try a JPG or PNG photo."));},"image/jpeg",0.82);
        }catch(err){URL.revokeObjectURL(url);reject(err);}
      };
      img.onerror=function(){URL.revokeObjectURL(url);reject(new Error("This image could not be opened. Try saving it as JPG first."));};
      img.src=url;
    });
  }
  $("upPhotos").addEventListener("click",async function(){
    var files=Array.prototype.slice.call($("photos").files||[]),button=$("upPhotos"),success=0;
    if(!files.length){message("Please choose one or more photos first.","err");return;}
    button.disabled=true;
    try{
      for(var i=0;i<files.length;i++){
        message("Preparing photo "+(i+1)+" of "+files.length+"…");
        var blob=await jpegBlob(files[i]);
        message("Uploading photo "+(i+1)+" of "+files.length+"…");
        var query="?category="+encodeURIComponent($("cat").value)+"&caption="+encodeURIComponent($("cap").value);
        await request("POST",query,blob);success++;
      }
      $("photos").value="";
      await load();
      message(success+" photo(s) uploaded successfully. They are now listed below.","good");
    }catch(err){message("Photo upload stopped: "+err.message+(success?" ("+success+" uploaded.)":""),"err");}
    finally{button.disabled=false;}
  });
  $("upVideos").addEventListener("click",async function(){
    var files=Array.prototype.slice.call($("videos").files||[]),button=$("upVideos"),success=0;
    if(!files.length){message("Please choose an MP4 or WebM video first.","err");return;}
    button.disabled=true;
    try{
      for(var f=0;f<files.length;f++){
        var file=files[f];
        if(!/^video\/(mp4|webm)$/.test(file.type)||file.size<1||file.size>50*1024*1024)throw new Error(file.name+": use MP4 or WebM up to 50 MB.");
        var id=(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,12));
        var chunkSize=3*1024*1024,count=Math.ceil(file.size/chunkSize);
        for(var part=0;part<count;part++){
          message("Uploading "+file.name+" · part "+(part+1)+" of "+count+"…");
          await request("POST","?action=video-chunk&uploadId="+id+"&part="+part+"&category="+encodeURIComponent($("cat").value),file.slice(part*chunkSize,Math.min(file.size,(part+1)*chunkSize)));
        }
        await request("POST","?action=video-finish&uploadId="+id+"&count="+count+"&size="+file.size+"&contentType="+encodeURIComponent(file.type)+"&category="+encodeURIComponent($("cat").value)+"&caption="+encodeURIComponent($("cap").value));
        success++;
      }
      $("videos").value="";await load();message(success+" video(s) uploaded successfully.","good");
    }catch(err){message("Video upload stopped: "+err.message+(success?" ("+success+" uploaded.)":""),"err");}
    finally{button.disabled=false;}
  });
  $("out").addEventListener("click",function(){fetch("/api/login",{method:"DELETE",credentials:"same-origin"}).finally(function(){location.reload();});});
  message("Owner dashboard ready. Choose a photo and press Upload photos.","good");
  load();
})();
</script></body></html>`;

const LOGIN = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><meta name=\"robots\" content=\"noindex, nofollow\"><title>Sign in</title>\n<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07050f;color:#f3f0fa;font:16px/1.5 system-ui,sans-serif;padding:16px}\nform{width:100%;max-width:340px}h1{font-size:1.3rem;margin:0 0 16px}label{display:block;font-weight:600;margin-bottom:6px}\ninput{width:100%;padding:14px;border-radius:10px;border:1px solid #2b2640;background:#0d0a18;color:#f3f0fa;font:inherit}\nbutton{width:100%;margin-top:14px;padding:14px;border:0;border-radius:999px;background:#ffb23e;color:#1a1200;font:700 1rem system-ui;cursor:pointer}\n#e{color:#ff7a7a;min-height:1.5em;margin-top:10px}:focus-visible{outline:3px solid #ffb23e;outline-offset:2px}</style></head>\n<body><form id=\"f\"><h1>Owner sign in</h1><label for=\"p\">Password</label><input id=\"p\" type=\"password\" autocomplete=\"current-password\" required>\n<button type=\"submit\">Sign in</button><div id=\"e\" role=\"alert\"></div></form>\n<script>document.getElementById(\"f\").onsubmit=function(ev){ev.preventDefault();var e=document.getElementById(\"e\");e.textContent=\"\";\nfetch(\"/api/login\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({password:document.getElementById(\"p\").value})})\n.then(function(r){if(r.ok)location.reload();else e.textContent=\"Wrong password. Try again.\"}).catch(function(){e.textContent=\"No connection. Try again.\"})}</script></body></html>";

export default async (req) =>
  new Response(isOwner(req) ? APP : LOGIN, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "x-frame-options": "DENY" }
  });

export const config = { path: "/owner" };
