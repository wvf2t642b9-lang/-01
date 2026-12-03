"use strict";
const frames=[
  {line:"《滕王阁序》 唐 · 王勃",page:0,src:"final-art/000.webp"},
  ...prefaceFrames,
];
const elements=Object.fromEntries(["art","main","caption","position","previous","play","next","pace","start","seek","strip"].map(id=>[id,document.getElementById(id)]));
let index=0, playing=false, timer=null, group=-1, runTime=0, countdown=0;
const pages=new Map();
frames.forEach((frame,i)=>{
  if(!pages.has(frame.page)) pages.set(frame.page,[]);
  pages.get(frame.page).push(i);
});
elements.seek.max=prefaceFrames.length;
const waitTime=()=>Number(elements.pace.value)+Math.max(0,frames[index].line.length-8)*80;
const asset=frame=>frame.src;
function drawThumbnails() {
  const newGroup=frames[index].page;
  if(newGroup!==group){
    group=newGroup;
    const cells=pages.get(group).map((frameIndex)=>{
      const frame=frames[frameIndex];
      const button=document.createElement("button");
      button.type="button";
      button.className="thumb";
      const image=new Image();
      image.loading="lazy";
      image.fetchPriority="low";
      image.src=asset(frame);
      image.alt="";
      const text=document.createElement("span");
      text.textContent=frame.line;
      button.append(image,text);
      button.addEventListener("click",()=>go(frameIndex));
      return button;
    });
    elements.strip.replaceChildren(...cells);
  }
  [...elements.strip.children].forEach((child,j)=>child.setAttribute("aria-current",pages.get(group)[j]===index));
}
function schedule(ms){
  clearTimeout(timer);
  timer=null;
  runTime=performance.now();
  countdown=ms;
  if(playing && elements.main.complete) timer=setTimeout(advance,ms);
}
function restartMotion(){
  elements.art.classList.remove("moving","hold");
  if(playing){
    void elements.art.offsetWidth;
    elements.art.classList.add("moving");
  }
}
function display(){
  const f=frames[index];
  if(elements.main.getAttribute("src")!==asset(f)) elements.main.src=asset(f);
  elements.main.alt=index===0 ? f.line : "";
  elements.caption.hidden=index===0;
  elements.caption.textContent=f.line;
  elements.position.textContent=index===0 ? "片头" : index+" / "+prefaceFrames.length;
  elements.seek.value=index;
  elements.seek.setAttribute("aria-valuetext",index===0 ? "片头 · "+f.line : index+" · "+f.line);
  elements.previous.disabled=index===0;
  elements.next.disabled=index===frames.length-1;
  drawThumbnails();
  elements.art.classList.remove("moving","hold");
  schedule(waitTime());
  if(playing && elements.main.complete) restartMotion();
}
function go(n){index=Math.max(0,Math.min(frames.length-1,n));display();}
function buttonLabel(){elements.play.textContent=playing?"暂停":"播放";elements.play.setAttribute("aria-pressed",playing);}
function advance(){
  if(index<frames.length-1){go(index+1);return;}
  playing=false;countdown=0;clearTimeout(timer);elements.art.classList.add("hold");buttonLabel();
}
function toggle(){
  if(playing){
    if(timer!==null && elements.main.complete) countdown=Math.max(0,countdown-(performance.now()-runTime));
    clearTimeout(timer);playing=false;elements.art.classList.add("hold");
  } else {
    playing=true;
    if(index===frames.length-1 && countdown===0) go(0);
    else if(elements.art.classList.contains("moving")){
      elements.art.classList.remove("hold");schedule(countdown||waitTime());
    } else {if(elements.main.complete) restartMotion();schedule(waitTime());}
  }
  buttonLabel();
}
function onImageSettled(){
  if(playing && elements.main.complete){
    restartMotion();
    schedule(waitTime());
  }
}
elements.main.addEventListener("load",onImageSettled);
elements.main.addEventListener("error",onImageSettled);
elements.play.addEventListener("click",toggle);
elements.start.addEventListener("click",()=>go(0));
elements.previous.addEventListener("click",()=>go(index-1));
elements.next.addEventListener("click",()=>go(index+1));
elements.seek.addEventListener("input",()=>go(Number(elements.seek.value)));
elements.pace.addEventListener("change",display);
document.addEventListener("keydown",event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.target.closest("button,input,select"))return;
  if(event.key==="ArrowRight"){event.preventDefault();go(index+1);}
  if(event.key==="ArrowLeft"){event.preventDefault();go(index-1);}
  if(event.code==="Space"){event.preventDefault();toggle();}
});
display();buttonLabel();
