import {spawnSync} from "node:child_process";

/** No Gemini calls. Automated build/test verification only. */
const checks=[
  ["npm",["run","test:g57"]],
  ["npx",["tsc","--noEmit"]],
  ["npm",["run","lint"]],
  ["npm",["run","test:dual:regression"]],
  ["npm",["run","build"]],
];
for(let i=0;i<checks.length;i++){
  const [command,args]=checks[i];
  const line=[command,...args].join(" ");
  process.stdout.write(
    "\n[DOT Mesh compact player] "+(i+1)+"/"+checks.length+": "+line+"\n",
  );
  const windows=process.platform==="win32";
  const exe=windows?(process.env.ComSpec||"cmd.exe"):command;
  const params=windows?["/d","/s","/c",line]:args;
  const result=spawnSync(exe,params,{stdio:"inherit",shell:false,env:process.env});
  if(result.error||result.status!==0){
    process.stderr.write(
      "\n[DOT Mesh compact player] FAILED "+line+
      "; remaining checks were not run.\n",
    );
    if(result.error)process.stderr.write(String(result.error)+"\n");
    process.exit(result.status||1);
  }
}
process.stdout.write(
  "\n[DOT Mesh compact player] All automated checks passed. "+
  "Browser visual QA is still required before merge/deploy.\n",
);
