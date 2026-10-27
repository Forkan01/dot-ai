import type { Plan, Point, Segment } from "./visualQualityDiagnostics";

/**
 * C3D hand-authored OFFLINE 2D illustration:
 * an illustrative side-view bicycle front-wheel context, NOT a dimensionally
 * accurate mechanical projection. Caliper contact is inspected separately in
 * the accepted C3C frontal section; never infer rim-pad contact from this view.
 */
const pt = (x:number,y:number):Point => ({x,y});
const path = (id:string, points:readonly Point[]):Segment => ({id,points});
const line = (id:string,...coords:number[]):Segment => {
  if(coords.length<4||coords.length%2!==0)throw new Error("Invalid authored line");
  const pts:Point[]=[];
  for(let i=0;i<coords.length;i+=2)pts.push(pt(coords[i],coords[i+1]));
  return path(id,pts);
};
const cubic = (id:string,a:Point,b:Point,c:Point,d:Point,count=40):Segment =>
  path(id,Array.from({length:count+1},(_,i)=>{
    const t=i/count, u=1-t;
    return pt(
      u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,
      u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y,
    );
  }));
const ring = (id:string,x:number,y:number,r:number,n=144):Segment =>
  path(id,Array.from({length:n+1},(_,i)=>{
    const a=2*Math.PI*i/n;
    return pt(x+r*Math.cos(a),y+r*Math.sin(a));
  }));

const WHEEL={x:488,y:286,r:164} as const;
const SPOKES=20;

/** Visible part IDs and path topology are deterministic, stable and inspectable. */
export const c3dWheelContext:Plan={
  bounds:{width:720,height:480},
  dotBudget:2400,
  parts:[
    {id:"wheel-tire",paths:[
      ring("tire-outer",WHEEL.x,WHEEL.y,WHEEL.r),
      ring("tire-inner",WHEEL.x,WHEEL.y,156),
      ...Array.from({length:14},(_,i)=>{
        const a=(i+.5)*2*Math.PI/14;
        return line("tread-"+i,
          WHEEL.x+159*Math.cos(a), WHEEL.y+159*Math.sin(a),
          WHEEL.x+163*Math.cos(a+.032), WHEEL.y+163*Math.sin(a+.032));
      }),
    ]},
    {id:"wheel-rim",paths:[
      ring("outer-bead",WHEEL.x,WHEEL.y,151),
      ring("braking-track",WHEEL.x,WHEEL.y,144),
    ]},
    {id:"spokes",paths:Array.from({length:SPOKES},(_,i)=>{
      const a=i*2*Math.PI/SPOKES, offset=i%2===0?0.07:-0.07;
      return line("spoke-"+i,
        WHEEL.x+13*Math.cos(a+offset),WHEEL.y+13*Math.sin(a+offset),
        WHEEL.x+143*Math.cos(a),WHEEL.y+143*Math.sin(a));
    })},
    {id:"hub",paths:[
      ring("axle-outer",WHEEL.x,WHEEL.y,14,44),
      ring("axle-inner",WHEEL.x,WHEEL.y,6,28),
      line("axle-axis",WHEEL.x-23,WHEEL.y,WHEEL.x+23,WHEEL.y),
    ]},
    {id:"fork",paths:[
      // Stylized near/far fork legs and crown, anchored to the axle.
      cubic("near-fork-leg",pt(510,54),pt(528,111),pt(532,217),pt(490,280),55),
      cubic("far-fork-leg",pt(487,59),pt(505,137),pt(502,232),pt(483,282),55),
      cubic("fork-crown",pt(487,93),pt(503,75),pt(518,77),pt(528,101)),
      line("fork-steerer",494,22,502,55,512,79),
    ]},
    {id:"caliper",paths:[
      ring("mount-bolt",505,101,6,28),
      cubic("arch-left",pt(505,106),pt(472,112),pt(451,124),pt(448,171)),
      cubic("arch-right",pt(505,106),pt(529,111),pt(549,132),pt(547,171)),
      cubic("caliper-bridge",pt(469,127),pt(483,113),pt(531,116),pt(541,130)),
      ring("left-pivot",469,129,5.4,24),
      ring("right-pivot",537,131,5.4,24),
      line("left-shoe",439,168,455,168,455,174,439,174,439,168),
      line("right-shoe",540,168,555,168,555,174,540,174,540,168),
      line("cable-clamp",497,94,504,103),
    ]},
    {id:"cable",paths:[
      cubic("inner-wire",pt(201,137),pt(297,48),pt(443,49),pt(501,95),56),
      cubic("outer-housing",pt(200,132),pt(290,42),pt(439,41),pt(493,87),56),
    ]},
    {id:"lever",paths:[
      line("handlebar",35,78,179,78),
      line("lever-hood",157,75,184,84,192,103),
      cubic("lever-blade",pt(184,98),pt(201,111),pt(216,144),pt(202,150)),
      ring("lever-pivot",183,98,5,24),
      line("grip-band",42,72,42,84),
    ]},
  ],
  relations:[
    {from:"lever",to:"cable",kind:"connected_to",fromAnchor:pt(201,137),toAnchor:pt(201,137),maxGap:1},
    {from:"cable",to:"caliper",kind:"connected_to",fromAnchor:pt(501,95),toAnchor:pt(501,95),maxGap:1},
    {from:"caliper",to:"fork",kind:"connected_to",fromAnchor:pt(505,101),toAnchor:pt(505,101),maxGap:1},
    {from:"fork",to:"hub",kind:"connected_to",fromAnchor:pt(490,280),toAnchor:pt(490,280),maxGap:1},
    {from:"hub",to:"spokes",kind:"adjacent_to"},
    {from:"spokes",to:"wheel-rim",kind:"adjacent_to"},
    {from:"wheel-rim",to:"wheel-tire",kind:"adjacent_to"},
  ],
  steps:[{partId:"lever"},{partId:"cable"},{partId:"caliper"},{partId:"wheel-rim"}],
};

/** Explicitly informational: does not assert contact, dynamics, or approved realism. */
export const C3D_WHEEL_VIEW_DESCRIPTION =
  "Illustrative side-view context: wheel, spokes, hub, fork, cable and caliper; not a scale mechanical projection.";
