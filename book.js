"use strict";
const byId = id => document.getElementById(id);
const voice = byId("letter");
const music = byId("box");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const channels = new Map();
let context;
let opened = false;
let musicWanted = true;

function connectAudio() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (AudioEngine && !context && location.protocol !== "file:") {
    try {
      context = new AudioEngine();
      for (const track of [music, voice]) {
        const gain = context.createGain();
        const input = context.createMediaElementSource(track);
        input.connect(gain).connect(context.destination);
        channels.set(track, gain);
      }
    } catch { /* Unsupported engines use the media element volume. */ }
  }
  if (context && context.state !== "running") context.resume().catch(() => {});
  adjust();
}
function setLevel(track, value, smooth = false) {
  const gain = channels.get(track)?.gain;
  if (gain) {
    const now = context.currentTime;
    gain.cancelScheduledValues(now);
    if (smooth) gain.setTargetAtTime(value, now, 0.2);
    else gain.setValueAtTime(value, now);
  } else {
    track.volume = value;
  }
}
function adjust(smooth = false) {
  setLevel(voice, Number(byId("volume").value));
  setLevel(music, voice.paused || voice.ended ? .30 : .12, smooth);
}
function sync(){
  const active = !voice.paused && !voice.ended;
  byId("talk").setAttribute("aria-pressed", String(active));
  byId("music").setAttribute("aria-pressed", String(!music.paused));
  byId("play").textContent = active ? "暂停" : "播放";
  byId("wave").classList.toggle("playing", active);
  adjust(true);
}
function play(track) {
  connectAudio();
  byId("status").textContent = "";
  track.play().catch(error => {
    if (error.name === "AbortError") return;
    const name = track === voice ? "语音" : "音乐";
    byId("status").textContent = name+"暂未播放，请轻触右上角的「"+name+"」重试。";
    sync();
  });
}
function toggleVoice() {
  if (voice.paused) play(voice);
  else voice.pause();
}
function replay() {
  voice.currentTime = 0;
  play(voice);
}
function goToLetter(){
  byId("listen").scrollIntoView({behavior: reduced ? "auto" : "smooth"});
}
byId("open").onclick = () => {
  if (voice.paused) play(voice);
  if (!opened && musicWanted && music.paused) play(music);
  opened = true;
  goToLetter();
};
byId("music").onclick = () => {
  musicWanted = music.paused;
  if (musicWanted) play(music);
  else music.pause();
};
byId("talk").onclick = byId("play").onclick = toggleVoice;
byId("again").onclick = () => { replay(); goToLetter(); };
byId("restart").onclick = replay;
byId("volume").oninput = () => adjust();
for (const track of [voice,music]) {
  for (const event of ["play","pause","ended","playing"]) track.addEventListener(event,sync);
}
function clock(seconds) {
  return Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");
}
const seek = byId("seek");
function updateTime() {
  if (!Number.isFinite(voice.duration)) return;
  seek.max = voice.duration;
  seek.value = voice.currentTime;
  byId("now").textContent = clock(voice.currentTime);
  byId("duration").textContent = clock(voice.duration);
}
voice.ontimeupdate = voice.ondurationchange = updateTime;
seek.oninput = () => { voice.currentTime = Number(seek.value); };
updateTime();
for(let i=0;i<36;i++){
  const bar = document.createElement("i");
  bar.style.height = 4+Math.abs(16*Math.sin(i*1.38)*Math.cos(i*.25))+"px";
  bar.style.animationDelay = -i*.17+"s";
  byId("wave").append(bar);
}

const dialog = document.querySelector("dialog");
const viewer = document.querySelector(".viewer");
const full = byId("full");
function closeViewer(){
  if(dialog.close) dialog.close();
  else dialog.removeAttribute("open");
  document.body.style.overflow = "";
}
function zoom(){
  const enlarged = viewer.classList.toggle("large");
  byId("zoom").textContent = enlarged ? "适应屏幕" : "放大";
  viewer.scrollTop = 0;
  viewer.scrollLeft = 0;
}
for (const button of document.querySelectorAll("[data-file]")) {
  button.onclick = () => {
    const url = "originals/"+button.dataset.file;
    full.src = url;
    full.alt = button.querySelector("img")?.alt || "高清原图";
    byId("save").href = url;
    byId("save").download = button.dataset.file;
    viewer.classList.remove("large");
    byId("zoom").textContent = "放大";
    if(dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open","");
    document.body.style.overflow = "hidden";
    viewer.scrollTop = viewer.scrollLeft = 0;
  };
}
byId("zoom").onclick = zoom;
byId("close").onclick = closeViewer;
dialog.onclose = () => { document.body.style.overflow = ""; };
viewer.onclick = event => { if(event.target === viewer) closeViewer(); };
const progress = document.querySelector(".progress");
function readingProgress(){
  progress.style.transform = "scaleX("+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+")";
}
addEventListener("scroll",readingProgress,{passive:true});
readingProgress();

// A fine paper grain and two mirrored stems frame the gift.
function decorate(){
  const paper = document.createElement("canvas");
  paper.width = paper.height = 160;
  const grain = paper.getContext("2d");
  for(let i=0;i<4100;i++){
    grain.fillStyle = i%2 ? "rgba(113,74,34,.032)" : "rgba(255,255,255,.22)";
    grain.fillRect(Math.random()*160,Math.random()*160,1,1);
  }
  const texture = "url("+paper.toDataURL()+")";
  for (const element of document.querySelectorAll("header,main,.reading")){
    const bg = getComputedStyle(element).backgroundImage;
    element.style.backgroundImage = texture+(bg==="none"?"":","+bg);
  }
  const ctx = document.querySelector("canvas").getContext("2d");
  ctx.translate(460,390);
  for(const side of [-1,1]){
    ctx.save();
    ctx.scale(side,1);
    ctx.strokeStyle="#c7a66b";
    ctx.lineWidth=2.5;
    ctx.beginPath();
    ctx.ellipse(0,0,315,338,0,-1.20,1.33);
    ctx.stroke();
    for(let i=0;i<13;i++){
      const angle=.31+.074*i;
      const x=315*Math.cos(angle), y=338*Math.sin(angle);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle-1.64+(i%2?.56:-.64));
      ctx.fillStyle=["#89ad97","#b3c6a4","#799f94"][i%3];
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(32,-27,78,0);
      ctx.quadraticCurveTo(40,26,0,0);
      ctx.fill();
      ctx.strokeStyle="#fffcdeaa";
      ctx.lineWidth=1.7;
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.lineTo(65,0);
      ctx.stroke();
      ctx.restore();
    }
    for(const [x,y,r] of [[260,-115,21],[359,-52,11],[200,-222,10],[391,93,12],[252,24,7]]){
      ctx.fillStyle="#ca9b4c";
      ctx.beginPath();
      ctx.moveTo(x,y-r*1.5);
      ctx.quadraticCurveTo(x,y,x+r,y);
      ctx.quadraticCurveTo(x,y,x,y+r*1.5);
      ctx.quadraticCurveTo(x,y,x-r,y);
      ctx.quadraticCurveTo(x,y,x,y-r*1.5);
      ctx.fill();
    }
    for(const [x,y] of [[310,163],[242,258],[326,-132]]){
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5;
        ctx.fillStyle=i%2?"#f2c4ad":"#f6d5bd";
        ctx.beginPath();
        ctx.arc(x+15*Math.cos(a),y+15*Math.sin(a),12,0,Math.PI*2);
        ctx.fill();
      }
      ctx.fillStyle="#c99643";
      ctx.beginPath();
      ctx.arc(x,y,8,0,2*Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
}
decorate();
