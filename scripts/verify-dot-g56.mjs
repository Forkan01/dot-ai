import {spawnSync} from "node:child_process";

/**
 * G5.6 single-command local QA for both DOT generation engines.
 * Static commands only; makes NO paid model calls or deployments.
 * On Windows, invoke cmd.exe directly instead of shell:true
 * (avoids Node DEP0190 argument-concatenation warning).
 */
const tasks=[
  ["npm",["run","test:g56"]],
  ["npx",["tsc","--noEmit"]],
  ["npm",["run","lint"]],
  ["npm",["run","test:dual:regression"]],
  ["npm",["run","build"]],
];
for(let i=0;i<tasks.length;i++){
  const [command,args]=tasks[i];
  const printable=[command,...args].join(" ");
  process.stdout.write(
    "\n[DOT Dual Engine] Step "+(i+1)+"/"+tasks.length+
    ": "+printable+"\n",
  );
  const windows=process.platform==="win32";
  const executable=windows?(process.env.ComSpec||"cmd.exe"):command;
  const argv=windows?["/d","/s","/c",printable]:args;
  const run=spawnSync(executable,argv,{
    stdio:"inherit",shell:false,env:process.env,
  });
  if(run.error||run.status!==0){
    process.stderr.write(
      "\n[DOT Dual Engine] FAILED: "+printable+
      ". Remaining checks were not run.\n",
    );
    if(run.error)process.stderr.write(String(run.error)+"\n");
    process.exit(run.status||1);
  }
}
process.stdout.write(
  "\n[DOT Dual Engine] All automated QA passed. "+
  "Browser visual review and explicit paid API tests remain separate.\n",
);
