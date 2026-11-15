"use client";

import {useEffect,useMemo,useRef,type JSX} from "react";
import {buildDotMeshG4Demo} from "@/lib/dotMeshG4Examples";
import {dotMeshRecipePoseProvider} from "@/lib/dotMeshG4Recipes";
import {layoutDotMeshSafeStage} from "@/lib/dotMeshSafeLayout";
import {renderDotHybridMeshScene} from "@/lib/dotHybridMeshRenderer";

/**
 * Mesh-native main-page ambient visual. Not a legacy DOT particle
 * animation: real G4 triangle geometry with G4 kinematic rotations.
 * All generation and simulation remain inside the validated engine.
 */
export default function DotMeshHomeBackdrop():JSX.Element{
  const ref=useRef<HTMLCanvasElement|null>(null);
  const mesh=useMemo(()=>buildDotMeshG4Demo("gearbox"),[]);
  useEffect(()=>{
    const canvas=ref.current;
    if(!canvas)return;
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    const pose=dotMeshRecipePoseProvider(mesh.recipe,10000);
    let width=0,height=0,raf=0,last=0,clock=0;
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      if(rect.width<160||rect.height<320)return;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      width=rect.width;height=rect.height;
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const paint=()=>{
      if(width<160||height<320)return;
      ctx.clearRect(0,0,width,height);
      // Reserve the bottom area for the prompt and example controls.
      const stage=layoutDotMeshSafeStage(
        width,height,mesh.envelope,Math.max(210,height*.68),
      );
      ctx.save();
      ctx.translate(stage.x,stage.y);
      ctx.scale(stage.scale,stage.scale);
      renderDotHybridMeshScene(ctx,mesh.scene,{
        mode:"mesh",elapsedMs:reduce.matches?0:clock,pose,
      });
      ctx.restore();
    };
    const tick=(now:number)=>{
      const elapsed=last===0?0:Math.min(50,Math.max(0,now-last));
      last=now;
      if(!document.hidden&&!reduce.matches){
        clock=(clock+elapsed)%10000;
        paint();
      }
      raf=requestAnimationFrame(tick);
    };
    const observer=new ResizeObserver(()=>{
      resize();paint();
    });
    observer.observe(canvas);
    const onMotion=()=>paint();
    reduce.addEventListener?.("change",onMotion);
    resize();paint();
    raf=requestAnimationFrame(tick);
    return ()=>{
      cancelAnimationFrame(raf);
      observer.disconnect();
      reduce.removeEventListener?.("change",onMotion);
    };
  },[mesh]);
  return <canvas ref={ref} aria-hidden="true"
    data-dot-home-mesh-only="true"
    className="pointer-events-none absolute inset-0 h-full w-full opacity-50"/>;
}
