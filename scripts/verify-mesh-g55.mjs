import {spawnSync} from "node:child_process";

/**
 * Local zero-provider verification of the full mesh-first migration.
 * Does not start a dev server, call Gemini, deploy, merge or mutate
 * environment variables. Stops on the first failed subprocess.
 */
const jobs=[
  ["npm",["run","test:g55"]],
  ["npm",["run","test:g54"]],
  ["npx",["tsc","--noEmit"]],
  ["npm",["run","lint"]],
  ["npm",["run","test:mesh:regression"]],
  ["npm",["run","build"]],
];
for(let i=0;i<jobs.length;i++){
  const [cmd,args]=jobs[i];
  process.stdout.write(
    "\n[DOT Mesh] Verification "+(i+1)+"/"+jobs.length+
    ": "+[cmd,...args].join(" ")+"\n",
  );
  const exe=process.platform==="win32"?cmd+".cmd":cmd;
  const result=spawnSync(exe,args,{
    stdio:"inherit",
    shell:process.platform==="win32",
    env:process.env,
  });
  if(result.error||result.status!==0){
    process.stderr.write(
      "\n[DOT Mesh] Failed at "+[cmd,...args].join(" ")+
      ". Remaining checks were NOT run.\n",
    );
    if(result.error)process.stderr.write(String(result.error)+"\n");
    process.exit(result.status||1);
  }
}
process.stdout.write(
  "\n[DOT Mesh] All local automated checks passed. "+
  "Browser visual QA is still required.\n",
);
