import type {AmVisualPlanV1} from "@/lib/safeVisualPlanning";

/** New AM examples are hand-authored, synthetic AI-shaped data.
 * They are not actual Gemini responses and are not scientifically audited.
 */
const water:AmVisualPlanV1={
  format:"dot-ai-semantic-visual-plan",version:1,
  topic:"The water cycle",
  summary:"A simplified overview of evaporation, condensation, precipitation and collection.",
  recipe:{
    format:"dot-semantic-visual-recipe",version:1,
    id:"water-cycle",label:"Water cycle",category:"biology",
    description:"A conceptual view of water moving through four processes on Earth.",
    viewport:{width:480,height:360},
    parts:[
      {id:"evaporation",label:"Evaporation",color:"#fbbf24",
        meaning:"Sunlight supplies energy that helps liquid water evaporate into water vapor.",
        paths:[
          {id:"sun",role:"contour",geometry:{kind:"ellipse",cx:92,cy:76,rx:35,ry:35},fillHint:true},
          {id:"vapor-one",role:"structure",geometry:{kind:"bezier",
            from:{x:125,y:272},control1:{x:143,y:205},
            control2:{x:171,y:202},to:{x:170,y:155}}},
          {id:"vapor-two",role:"detail",geometry:{kind:"bezier",
            from:{x:164,y:279},control1:{x:184,y:226},
            control2:{x:210,y:194},to:{x:211,y:145}}},
        ]},
      {id:"condensation",label:"Condensation",color:"#a5b4fc",
        meaning:"Cooling water vapor can condense into tiny droplets that form clouds.",
        paths:[
          {id:"cloud-outer",role:"contour",geometry:{
            kind:"polyline",closed:true,points:[
              {x:195,y:139},{x:205,y:119},{x:221,y:112},{x:237,y:118},
              {x:248,y:98},{x:271,y:92},{x:289,y:105},{x:295,y:120},
              {x:320,y:119},{x:336,y:133},{x:334,y:149},{x:197,y:149},
            ]},fillHint:true},
          {id:"cloud-shade",role:"detail",geometry:{kind:"bezier",
            from:{x:220,y:136},control1:{x:256,y:130},
            control2:{x:290,y:143},to:{x:311,y:136}}},
        ]},
      {id:"precipitation",label:"Precipitation",color:"#38bdf8",
        meaning:"Water droplets in clouds can fall to Earth's surface as precipitation.",
        paths:[
          {id:"rain-left",role:"contour",geometry:{kind:"polyline",
            points:[{x:261,y:172},{x:247,y:221},{x:252,y:225}],closed:false}},
          {id:"rain-center",role:"structure",geometry:{kind:"polyline",
            points:[{x:287,y:169},{x:272,y:219},{x:278,y:228}],closed:false}},
          {id:"rain-right",role:"detail",geometry:{kind:"polyline",
            points:[{x:317,y:172},{x:306,y:220}],closed:false}},
        ]},
      {id:"collection",label:"Collection",color:"#5eead4",
        meaning:"Rainwater collects in lakes and streams, or moves through soil, where it can later evaporate again.",
        paths:[
          {id:"lake-rim",role:"contour",geometry:{kind:"polyline",closed:true,
            points:[{x:60,y:284},{x:416,y:284},{x:391,y:308},
              {x:330,y:325},{x:118,y:326},{x:71,y:311}]},fillHint:true},
          {id:"water-wave",role:"structure",geometry:{kind:"bezier",
            from:{x:102,y:300},control1:{x:176,y:292},
            control2:{x:280,y:315},to:{x:383,y:299}}},
        ]},
    ],
  },
  steps:[
    {partId:"evaporation",title:"Sunlight and evaporation",
      explanation:"Sunlight provides energy for some liquid water to become water vapor.",
      question:"Where does the energy for evaporation come from?"},
    {partId:"condensation",title:"Cooling and clouds",
      explanation:"Water vapor can cool and form tiny liquid droplets in clouds.",
      question:"What happens to water vapor as it cools?"},
    {partId:"precipitation",title:"Rain returns water",
      explanation:"Cloud droplets can grow and fall to the ground as precipitation.",
      question:"In which direction does the rain travel?"},
    {partId:"collection",title:"Water collects",
      explanation:"Surface water gathers and may eventually evaporate again.",
      question:"Where can rainwater collect after reaching the ground?"},
  ],
};

const circuit:AmVisualPlanV1={
  format:"dot-ai-semantic-visual-plan",version:1,
  topic:"A simple electric circuit",
  summary:"Four symbolic parts of an electric circuit: power source, switch, lamp and wires.",
  recipe:{
    format:"dot-semantic-visual-recipe",version:1,
    id:"basic-circuit",label:"Simple electric circuit",category:"computing",
    description:"An illustrative battery, open switch, lamp and connecting wires.",
    viewport:{width:480,height:360},
    parts:[
      {id:"battery",label:"Battery",color:"#fbbf24",
        meaning:"A battery supplies a potential difference to drive current around a complete circuit.",
        paths:[
          {id:"battery-long",role:"contour",geometry:{kind:"polyline",closed:false,
            points:[{x:105,y:164},{x:105,y:240}]}},
          {id:"battery-short",role:"contour",geometry:{kind:"polyline",closed:false,
            points:[{x:120,y:183},{x:120,y:222}]}},
          {id:"battery-mark",role:"detail",geometry:{kind:"polyline",closed:false,
            points:[{x:98,y:174},{x:112,y:174}]}},
        ]},
      {id:"switch",label:"Open switch",color:"#f472b6",
        meaning:"The pictured switch is open, so this diagram does not show a complete conducting path.",
        paths:[
          {id:"switch-lever",role:"contour",geometry:{kind:"polyline",closed:false,
            points:[{x:195,y:91},{x:259,y:57}]}},
          {id:"switch-left",role:"detail",geometry:{kind:"ellipse",
            cx:195,cy:91,rx:5,ry:5}},
          {id:"switch-right",role:"detail",geometry:{kind:"ellipse",
            cx:276,cy:91,rx:5,ry:5}},
        ]},
      {id:"lamp",label:"Lamp",color:"#a5b4fc",
        meaning:"A lamp can convert electrical energy into light when current flows through it.",
        paths:[
          {id:"bulb-globe",role:"contour",geometry:{kind:"ellipse",
            cx:354,cy:175,rx:39,ry:39},fillHint:true},
          {id:"filament",role:"structure",geometry:{kind:"polyline",closed:false,
            points:[{x:332,y:155},{x:375,y:198},{x:339,y:198},{x:374,y:154}]}},
        ]},
      {id:"wires",label:"Connecting wires",color:"#5eead4",
        meaning:"Conducting wires link circuit components, but this switch is currently open.",
        paths:[
          {id:"upper-left",role:"structure",geometry:{kind:"polyline",closed:false,
            points:[{x:105,y:164},{x:105,y:91},{x:195,y:91}]}},
          {id:"upper-right",role:"structure",geometry:{kind:"polyline",closed:false,
            points:[{x:276,y:91},{x:354,y:91},{x:354,y:136}]}},
          {id:"lower-right",role:"structure",geometry:{kind:"polyline",closed:false,
            points:[{x:354,y:214},{x:354,y:280},{x:120,y:280},{x:120,y:222}]}},
        ]},
    ],
  },
  steps:[
    {partId:"battery",title:"Identify the power source",
      explanation:"The battery provides electrical potential difference for the circuit.",
      question:"Which symbol represents the energy source?"},
    {partId:"switch",title:"Examine the open switch",
      explanation:"The open switch interrupts the path, so the lamp is not powered in this diagram.",
      question:"Is the conducting path complete or interrupted?"},
    {partId:"lamp",title:"Find the lamp",
      explanation:"When supplied with current, a lamp can transform electrical energy into light.",
      question:"What does the circular lamp symbol stand for?"},
    {partId:"wires",title:"Trace the wires",
      explanation:"The wires connect the components but stop short of forming a closed path at the switch.",
      question:"What must change before current can flow through the lamp?"},
  ],
};

export const AM_SAMPLE_IDS=["water-cycle","basic-circuit"] as const;
export type AmSampleId=typeof AM_SAMPLE_IDS[number];

export function amSyntheticPlan(id:AmSampleId):AmVisualPlanV1{
  if(!AM_SAMPLE_IDS.includes(id))throw new RangeError("Unknown synthetic AM plan");
  // New independent JSON data on every read to avoid accidental fixture writes.
  return JSON.parse(JSON.stringify(
    id==="water-cycle"?water:circuit
  )) as AmVisualPlanV1;
}
