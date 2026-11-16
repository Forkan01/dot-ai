import {
  locateStudioTime, studioPose, studioOutputScale,
  STUDIO_STAGE_WIDTH, STUDIO_STAGE_HEIGHT, type StudioObject,
  type StudioProject, type StudioScene,
} from "@/lib/sceneStudioModel";

/** A pure Canvas2D frame renderer: no rAF, random values, network or timers. */
function paintObject(ctx: CanvasRenderingContext2D, item: StudioObject) {
  const o = item;
  ctx.save();
  ctx.translate(o.x,o.y);
  ctx.rotate(o.rotation*Math.PI/180);
  ctx.scale(o.scale,o.scale);
  ctx.globalAlpha *= o.opacity;
  ctx.fillStyle=o.fill;
  const w=o.width,h=o.height;
  switch(o.shape){
    case "rect":ctx.fillRect(-w/2,-h/2,w,h);break;
    case "roundRect":
      ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,Math.min(32,w/5,h/5));
      ctx.fill();break;
    case "circle":case "ellipse":
      ctx.beginPath();ctx.ellipse(0,0,w/2,o.shape==="circle"?w/2:h/2,0,0,Math.PI*2);ctx.fill();break;
    case "triangle":
      ctx.beginPath();ctx.moveTo(0,-h/2);ctx.lineTo(w/2,h/2);
      ctx.lineTo(-w/2,h/2);ctx.closePath();ctx.fill();break;
    case "star":{
      const outer=Math.min(w,h)/2;
      ctx.beginPath();
      for(let i=0;i<10;i++){
        const a=-Math.PI/2+i*Math.PI/5,r=i%2?outer*.45:outer;
        const x=Math.cos(a)*r,y=Math.sin(a)*r;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();ctx.fill();break;
    }
    case "line":
      ctx.lineWidth=Math.max(2,h/8);ctx.lineCap="round";ctx.strokeStyle=o.fill;
      ctx.beginPath();ctx.moveTo(-w/2,0);ctx.lineTo(w/2,0);ctx.stroke();break;
    case "text":{
      const fontPx=Math.max(12,Math.min(h*.68,84));
      ctx.font=`800 ${fontPx}px Arial, sans-serif`;
      ctx.textAlign="center";ctx.textBaseline="middle";
      const words=o.text.split(/\s+/).filter(Boolean);
      const lines:string[]=[];let current="";
      for(const word of words){
        const trial=current?current+" "+word:word;
        if(current&&ctx.measureText(trial).width>w&&lines.length<4){lines.push(current);current=word;}
        else current=trial;
      }
      if(current)lines.push(current);
      const lineHeight=fontPx*1.15,start=-(lines.length-1)*lineHeight/2;
      lines.slice(0,5).forEach((line,i)=>ctx.fillText(line,0,start+i*lineHeight,w));
      break;
    }
    case "fish":{
      // Original geometric DOT character: tail, body, dorsal fin, gill and eye.
      ctx.beginPath();ctx.moveTo(-w*.28,0);ctx.lineTo(-w*.52,-h*.40);
      ctx.lineTo(-w*.52,h*.40);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.moveTo(-w*.04,-h*.22);ctx.lineTo(w*.03,-h*.62);
      ctx.lineTo(w*.23,-h*.22);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.ellipse(0,0,w*.37,h*.37,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="rgba(255,255,255,0.23)";
      ctx.beginPath();ctx.ellipse(w*.12,-h*.12,w*.19,h*.085,-.25,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="rgba(10,35,53,.25)";ctx.lineWidth=Math.max(1,w*.012);
      ctx.beginPath();ctx.arc(w*.19,0,h*.18,-Math.PI/2,Math.PI/2);ctx.stroke();
      ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(w*.24,-h*.10,Math.max(3,w*.045),0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#0a233b";ctx.beginPath();ctx.arc(w*.25,-h*.10,Math.max(1.8,w*.023),0,Math.PI*2);ctx.fill();
      break;
    }
    case "seaweed":{
      // Stem origin at bottom edge; sway by rotating the parent shape.
      ctx.strokeStyle=o.fill;ctx.lineWidth=Math.max(4,w*.18);ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(0,h/2);ctx.bezierCurveTo(-w*.55,h*.05,w*.5,-h*.1,0,-h/2);ctx.stroke();
      ctx.lineWidth=Math.max(2,w*.11);
      ctx.beginPath();ctx.moveTo(0,h*.16);ctx.quadraticCurveTo(-w*.65,h*.10,-w*.72,-h*.04);
      ctx.moveTo(0,-h*.1);ctx.quadraticCurveTo(w*.6,-h*.12,w*.65,-h*.3);ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
function paintScene(ctx:CanvasRenderingContext2D,project:StudioProject,scene:StudioScene,localTime:number,alpha:number){
  ctx.save();
  ctx.globalAlpha=alpha;
  const gradient=ctx.createLinearGradient(0,0,0,STUDIO_STAGE_HEIGHT);
  gradient.addColorStop(0,scene.background);
  gradient.addColorStop(1,scene.background2);
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,STUDIO_STAGE_WIDTH,STUDIO_STAGE_HEIGHT);
  for(const o of scene.objects)paintObject(ctx,studioPose(o,localTime));
  ctx.restore();
}
export function renderStudioFrame(
  ctx:CanvasRenderingContext2D,project:StudioProject,seconds:number,
  selectedId?:string,
){
  const {scene,index,localTime}=locateStudioTime(project,seconds);
  const outputWidth=ctx.canvas.width;
  const outputHeight=ctx.canvas.height;
  const scale=studioOutputScale(outputWidth,outputHeight);
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,outputWidth,outputHeight);
  ctx.scale(scale.x,scale.y);
  if(scene.transition==="fade"&&index>0&&localTime<.5){
    const previous=project.scenes[index-1];
    paintScene(ctx,project,previous,previous.duration,1);
    paintScene(ctx,project,scene,localTime,localTime/.5);
  }else paintScene(ctx,project,scene,localTime,1);
  if(selectedId){
    const o=scene.objects.find(item=>item.id===selectedId);
    if(o){
      const pose=studioPose(o,localTime);
      ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.rotation*Math.PI/180);
      ctx.scale(pose.scale,pose.scale);
      ctx.strokeStyle="#fff";ctx.lineWidth=2/pose.scale;ctx.setLineDash([8,5]);
      ctx.strokeRect(-pose.width/2-5,-pose.height/2-5,pose.width+10,pose.height+10);
      ctx.restore();
    }
  }
  ctx.restore();
}
/** Hit-test topmost layer, including transform and timeline pose. */
export function studioHitTest(scene:StudioScene,time:number,x:number,y:number):string|null{
  for(let i=scene.objects.length-1;i>=0;i--){
    const o=studioPose(scene.objects[i],time);
    const dx=x-o.x,dy=y-o.y,a=-o.rotation*Math.PI/180;
    const lx=(dx*Math.cos(a)-dy*Math.sin(a))/o.scale;
    const ly=(dx*Math.sin(a)+dy*Math.cos(a))/o.scale;
    if(Math.abs(lx)<=o.width/2+8&&Math.abs(ly)<=o.height/2+8)return o.id;
  }
  return null;
}
