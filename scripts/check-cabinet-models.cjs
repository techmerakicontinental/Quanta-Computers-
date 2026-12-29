// Geometry smoke test for all photo-based cabinets, without database access.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const ts=require("typescript");
const THREE=require("three");
const profiles=require("../lib/cabinet-profiles.json");
require.extensions[".ts"]=(mod,file)=>{
  const source=fs.readFileSync(file,"utf8").replace("@/lib/cabinet-profiles.json","../lib/cabinet-profiles.json");
  mod._compile(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,file);
};
const {assemble,disposeObject}=require("../components/pc-mesh.ts");
const {cadFiles}=require("../lib/cabinet-cad.ts");
const slots=["Motherboard","CPU","RAM","Storage","PSU","Cooler","GPU","Fans"];
const parts=Object.fromEntries(slots.map(category=>[category,{category,name:category==="Storage"?"M.2":category,specs:[]}]));
let count=0;
for(const [id,p] of Object.entries(profiles)){
  if(cadFiles[id])continue;
  assert.ok(p.design,id);
  for(const filled of [false,true]){
    const build=assemble({...(filled?parts:{}),Case:{id,category:"Case",name:"Case",specs:[]}});
    const shell=build.mount.get("Case");
    const bounds=new THREE.Box3().setFromObject(shell);
    const size=bounds.getSize(new THREE.Vector3());
    assert.ok(size.toArray().every(x=>Number.isFinite(x)&&x>100&&x<650),id+" dimensions "+size.toArray());
    assert.ok(shell.children.length>18,id);
    if(filled)for(const slot of slots){
      const item=build.mount.get(slot);
      assert.ok(item&&bounds.containsPoint(new THREE.Box3().setFromObject(item).getCenter(new THREE.Vector3())),id+" "+slot);
    }
    disposeObject(build.root);
  }
  count++;
}
console.log(count+" cabinet assemblies passed, empty and populated");
