(function(){
  "use strict";
  var STORE_KEY = "threatintel-theme";

  function apply(theme){
    if(theme === "light"){ document.documentElement.setAttribute("data-theme", "light"); }
    else{ document.documentElement.removeAttribute("data-theme"); }
  }
  function current(){
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }
  function label(btn){
    var light = current() === "light";
    btn.innerHTML = light ? "☾" : "☀";
    btn.setAttribute("title", light ? "Switch to dark mode" : "Switch to light mode");
  }

  var saved = null;
  try{ saved = localStorage.getItem(STORE_KEY); }catch(e){}
  if(saved){ apply(saved); }

  document.querySelectorAll(".theme-toggle").forEach(function(btn){
    label(btn);
    btn.addEventListener("click", function(){
      var next = current() === "light" ? "dark" : "light";
      apply(next);
      try{ localStorage.setItem(STORE_KEY, next); }catch(e){}
      document.querySelectorAll(".theme-toggle").forEach(label);
    });
  });
})();

// THREAT//INTEL — shared behaviour v2
(function(){
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* mobile nav toggle */
  var toggle = document.querySelector(".navtoggle");
  var links = document.querySelector(".navlinks");
  if(toggle && links){
    toggle.addEventListener("click", function(){ links.classList.toggle("open"); });
    links.querySelectorAll("a").forEach(function(a){
      a.addEventListener("click", function(){ links.classList.remove("open"); });
    });
  }

  /* active nav link */
  var here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".navlinks a").forEach(function(a){
    if(a.getAttribute("href") === here){ a.classList.add("active"); }
  });

  /* duplicate ticker content for seamless marquee loop */
  var track = document.querySelector(".ticker-track");
  if(track){ track.innerHTML += track.innerHTML; }

  /* boot sequence line-by-line, then hand off to typing loop */
  var bootEl = document.querySelector("[data-boot]");
  if(bootEl){
    var bootLines = JSON.parse(bootEl.getAttribute("data-boot"));
    var bi = 0;
    function bootNext(){
      if(bi < bootLines.length){
        bootEl.textContent = bootLines[bi];
        bi++;
        setTimeout(bootNext, 520);
      }
    }
    bootNext();
  }

  /* typing / deleting loop for hero subtext */
  var typeEl = document.querySelector("[data-type]");
  if(typeEl){
    var lines = JSON.parse(typeEl.getAttribute("data-type"));
    var li = 0, ci = 0, deleting = false;
    function tick(){
      var current = lines[li];
      if(!deleting){
        ci++; typeEl.textContent = current.slice(0, ci);
        if(ci === current.length){ deleting = true; setTimeout(tick, 1700); return; }
      } else {
        ci--; typeEl.textContent = current.slice(0, ci);
        if(ci === 0){ deleting = false; li = (li+1) % lines.length; }
      }
      setTimeout(tick, deleting ? 28 : 52);
    }
    tick();
  }

  /* ---------------- 3D tilt for case cards ---------------- */
  document.querySelectorAll(".case").forEach(function(card){
    if(reduceMotion) return;
    card.addEventListener("mousemove", function(e){
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "rotateY("+(px*8)+"deg) rotateX("+(py*-8)+"deg) translateZ(4px)";
    });
    card.addEventListener("mouseleave", function(){ card.style.transform = "rotateY(0) rotateX(0) translateZ(0)"; });
  });

  /* ---------------- generic digital-rain renderer ---------------- */
  var GLYPHS = "01アイウエオカキクケコ$#%&<>/\\{}[]".split("");
  function rain(canvas, color, density){
    if(!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var w,h,cols,drops;
    function size(){
      w = canvas.width = canvas.offsetWidth * (window.devicePixelRatio||1);
      h = canvas.height = canvas.offsetHeight * (window.devicePixelRatio||1);
      cols = Math.floor(w / (14*(window.devicePixelRatio||1)));
      drops = new Array(cols).fill(0).map(function(){ return Math.random()*h; });
    }
    window.addEventListener("resize", size);
    size();
    function frame(){
      ctx.fillStyle = "rgba(3,4,5,0.16)";
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = color;
      ctx.font = (13*(window.devicePixelRatio||1))+"px monospace";
      for(var i=0;i<cols;i++){
        if(Math.random() > density) continue;
        var g = GLYPHS[Math.floor(Math.random()*GLYPHS.length)];
        var x = i*14*(window.devicePixelRatio||1);
        ctx.fillText(g, x, drops[i]);
        drops[i] += 14*(window.devicePixelRatio||1);
        if(drops[i] > h && Math.random() > 0.975) drops[i] = 0;
      }
      if(!reduceMotion) requestAnimationFrame(frame);
    }
    frame();
  }
  document.querySelectorAll("[data-rain]").forEach(function(c){
    rain(c, c.getAttribute("data-rain") || "rgba(43,255,140,.8)", parseFloat(c.getAttribute("data-density")||"0.35"));
  });

  /* ---------------- background: rotating 3D wireframe globe ---------------- */
  var canvas = document.getElementById("hero-canvas");
  if(canvas && canvas.getContext){
    var ctx = canvas.getContext("2d");
    var dpr = window.devicePixelRatio || 1;
    var w, h, cx, cy;

    function resize(){
      w = canvas.width = canvas.offsetWidth * dpr;
      h = canvas.height = canvas.offsetHeight * dpr;
      cx = w/2; cy = h/2;
    }
    window.addEventListener("resize", resize);
    resize();

    /* outer shell: irregular point cloud on a sphere, wired to its nearest neighbors */
    function makeOuterShell(n, neighbors){
      var pts = [];
      for(var i=0;i<n;i++){
        var u = Math.random()*2-1;
        var theta = Math.random()*Math.PI*2;
        var r = Math.sqrt(1-u*u);
        pts.push({ x:r*Math.cos(theta), y:r*Math.sin(theta), z:u });
      }
      var edges = [], seen = {};
      for(var i=0;i<pts.length;i++){
        var d = [];
        for(var j=0;j<pts.length;j++){
          if(i===j) continue;
          var dx=pts[i].x-pts[j].x, dy=pts[i].y-pts[j].y, dz=pts[i].z-pts[j].z;
          d.push([j, dx*dx+dy*dy+dz*dz]);
        }
        d.sort(function(a,b){ return a[1]-b[1]; });
        for(var k=0;k<neighbors;k++){
          var j = d[k][0];
          var key = i<j ? i+"_"+j : j+"_"+i;
          if(!seen[key]){ seen[key]=1; edges.push([i,j]); }
        }
      }
      return { pts:pts, edges:edges };
    }

    /* inner core: a regular icosahedron — clean faceted geometry */
    function makeIcosahedron(){
      var t = (1+Math.sqrt(5))/2;
      var raw = [
        [-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],
        [0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],
        [t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]
      ];
      var len = Math.sqrt(1+t*t);
      var pts = raw.map(function(p){ return { x:p[0]/len, y:p[1]/len, z:p[2]/len }; });
      var edges = [
        [0,1],[0,5],[0,7],[0,10],[0,11],[1,5],[1,7],[1,8],[1,9],
        [2,3],[2,4],[2,6],[2,10],[2,11],[3,4],[3,6],[3,8],[3,9],
        [4,5],[4,9],[4,11],[5,9],[5,11],[6,7],[6,8],[6,10],
        [7,8],[7,10],[8,9],[10,11]
      ];
      return { pts:pts, edges:edges };
    }

    var outer = makeOuterShell(46, 3);
    var inner = makeIcosahedron();

    function project(p, R, rotY, rotX, persp){
      var x = p.x*Math.cos(rotY) - p.z*Math.sin(rotY);
      var z = p.x*Math.sin(rotY) + p.z*Math.cos(rotY);
      var y = p.y*Math.cos(rotX) - z*Math.sin(rotX);
      z = p.y*Math.sin(rotX) + z*Math.cos(rotX);
      x *= R; y *= R; z *= R;
      var scale = persp/(persp+z);
      return { x: cx + x*scale, y: cy + y*scale, scale: scale };
    }

    /* colours are theme-aware: light mode needs darker, more opaque strokes
       to read against a white page — the dark-mode alphas are almost
       invisible once the page background flips */
    function theme(){
      return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    }
    var PALETTE = {
      dark:  { outer:"255,33,69",  outerLine:[0.06,0.20], outerDot:[0.30,0.55],
               inner:"33,224,255", innerLine:[0.15,0.32] },
      light: { outer:"194,23,67",  outerLine:[0.22,0.42], outerDot:[0.45,0.75],
               inner:"7,110,130",  innerLine:[0.30,0.50] }
    };

    var t0 = Date.now();
    function frame(){
      var pal = PALETTE[theme()];
      ctx.clearRect(0,0,w,h);
      var time = (Date.now()-t0)/1000;
      var minDim = Math.min(w,h);
      var Router = minDim*0.36, Rinner = Router*0.46;
      var persp = minDim*1.15;
      var rotX = 0.5 + Math.sin(time*0.07)*0.09;

      var op = outer.pts.map(function(p){ return project(p, Router, time*0.09, rotX, persp); });
      outer.edges.forEach(function(e){
        var a=op[e[0]], b=op[e[1]];
        var depth=(a.scale+b.scale)/2;
        ctx.strokeStyle = "rgba("+pal.outer+","+(pal.outerLine[0]+depth*pal.outerLine[1]).toFixed(3)+")";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
      });
      op.forEach(function(p){
        ctx.fillStyle = "rgba("+pal.outer+","+(pal.outerDot[0]+p.scale*pal.outerDot[1]).toFixed(3)+")";
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.3*p.scale*dpr, 0, Math.PI*2); ctx.fill();
      });

      var ip = inner.pts.map(function(p){ return project(p, Rinner, time*0.16, rotX*1.5, persp); });
      inner.edges.forEach(function(e){
        var a=ip[e[0]], b=ip[e[1]];
        var depth=(a.scale+b.scale)/2;
        ctx.strokeStyle = "rgba("+pal.inner+","+(pal.innerLine[0]+depth*pal.innerLine[1]).toFixed(3)+")";
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
      });

      if(!reduceMotion){ requestAnimationFrame(frame); }
    }
    frame();
  }

  /* ---------------- dashboard: radial gauge ---------------- */
  document.querySelectorAll("[data-gauge]").forEach(function(canvas){
    var ctx = canvas.getContext("2d");
    var dpr = window.devicePixelRatio || 1;
    var pct = parseFloat(canvas.getAttribute("data-gauge"));
    var color = canvas.getAttribute("data-gauge-color") || "#2bff8c";
    function draw(){
      var w = canvas.width = canvas.offsetWidth * dpr;
      var h = canvas.height = canvas.offsetHeight * dpr;
      var cx = w/2, cy = h*0.92, r = Math.min(w,h)*0.78;
      var start = Math.PI*0.82, end = Math.PI*2.18;
      ctx.clearRect(0,0,w,h);
      ctx.lineCap = "round";
      ctx.lineWidth = 10*dpr;
      ctx.strokeStyle = "rgba(255,255,255,.08)";
      ctx.beginPath(); ctx.arc(cx,cy,r,start,end); ctx.stroke();
      ctx.strokeStyle = color;
      ctx.shadowColor = color; ctx.shadowBlur = 10*dpr;
      ctx.beginPath(); ctx.arc(cx,cy,r,start,start+(end-start)*pct); ctx.stroke();
    }
    draw();
    window.addEventListener("resize", draw);
  });

  /* ---------------- dashboard: sparkline ---------------- */
  document.querySelectorAll("[data-spark]").forEach(function(canvas){
    var ctx = canvas.getContext("2d");
    var dpr = window.devicePixelRatio || 1;
    var values = canvas.getAttribute("data-spark").split(",").map(Number);
    var color = canvas.getAttribute("data-spark-color") || "#2bff8c";
    function draw(){
      var w = canvas.width = canvas.offsetWidth * dpr;
      var h = canvas.height = canvas.offsetHeight * dpr;
      ctx.clearRect(0,0,w,h);
      var max = Math.max.apply(null, values), min = Math.min.apply(null, values);
      var step = w/(values.length-1);
      ctx.beginPath();
      values.forEach(function(v,i){
        var x = i*step;
        var y = h - ((v-min)/(max-min || 1)) * (h*0.82) - h*0.08;
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      });
      ctx.strokeStyle = color; ctx.lineWidth = 2*dpr; ctx.lineJoin="round"; ctx.stroke();
      var last = values[values.length-1];
      var lastY = h - ((last-min)/(max-min || 1)) * (h*0.82) - h*0.08;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(w-2*dpr, lastY, 3*dpr, 0, Math.PI*2); ctx.fill();
    }
    draw();
    window.addEventListener("resize", draw);
  });
/* ---------------- video-slot : visible dès le chargement ---------------- */
document.querySelectorAll(".video-slot[data-video]").forEach(function(slot){
  var src = slot.getAttribute("data-video");
  var frame = slot.querySelector(".frame");
  var video = slot.querySelector("video");
  if(!frame || !video) return;

  // Vidéo chargée et visible immédiatement
  video.src = src;
  video.controls = true;
  frame.classList.add("has-thumb", "playing");
});
})();
