import {spawnSync} from "node:child_process";

/**
 * Offline regression for G5.8 fixed-height dual-engine sample suggestions.
 * Does not call Gemini, deploy, or change environment variables.
 */
const tasks=[
  ["npm",["run","test:g58"]],
  ["npx",["tsc","--noEmit"]],
  ["npm",["run","lint"]],
  ["npm",["run","test:dual:regression"]],
  ["npm",["run","build"]],
];
for(let i=0;i<tasks.length;i++){
  const [cmd,args]=tasks[i];
  const label=[cmd,...args].join(" ");
  process.stdout.write(
    "\n[DOT Stable Home] Step "+(i+1)+"/"+tasks.length+
    ": "+label+"\n",
  );
  const windows=process.platform==="win32";
  const executable=windows?(process.env.ComSpec||"cmd.exe"):cmd;
  const argv=windows?["/d","/s","/c",label]:args;
  const result=spawnSync(executable,argv,{
    stdio:"inherit",shell:false,env:process.env,
  });
  if(result.error||result.status!==0){
    process.stderr.write(
      "\n[DOT Stable Home] FAILED "+label+
      ". Remaining checks were not run.\n",
    );
    if(result.error)process.stderr.write(String(result.error)+"\n");
    process.exit(result.status||1);
  }
}
process.stdout.write(
  "\n[DOT Stable Home] All checks passed. "+
  "Verify screen position at desktop/mobile widths before merging.\n",
);
