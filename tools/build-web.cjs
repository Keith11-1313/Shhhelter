// Install three and esbuild locally with npm install before running this script.
const fs=require('node:fs'),path=require('node:path');
const esbuild=require('esbuild');
const catalog=require('./scene-catalog.cjs');
const root=path.resolve(__dirname,'..');
function writeChanged(file,content){
  if(fs.existsSync(file) && fs.readFileSync(file).equals(Buffer.from(content)))return;
  for(let attempt=0;;attempt++){
    try{fs.writeFileSync(file,content);return;}
    catch(error){
      if(attempt>=5 || !['UNKNOWN','EBUSY','EPERM'].includes(error.code))throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,150*(attempt+1));
    }
  }
}
const bundle=esbuild.buildSync({absWorkingDir:root,entryPoints:['tools/world-view.js'],nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),bundle:true,format:'iife',minify:true,outfile:'js/world-view.bundle.js',legalComments:'eof',write:false});
writeChanged(path.join(root,'js/world-view.bundle.js'),bundle.outputFiles[0].contents);
for(const name of ['town','industrial','rural','checkpoint','shelter',...catalog.files]){
  const encoded=fs.readFileSync(path.join(root,'assets/worlds',name+'.glb')).toString('base64');
  writeChanged(path.join(root,'js/world-'+name+'.js'),'window.ResurgenceWorldAssets=window.ResurgenceWorldAssets||{};window.ResurgenceWorldAssets['+JSON.stringify(name)+']='+JSON.stringify(encoded)+';\n');
}
