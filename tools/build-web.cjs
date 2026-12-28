// Install three and esbuild locally with npm install before running this script.
const fs=require('node:fs'),path=require('node:path');
const esbuild=require('esbuild');
const root=path.resolve(__dirname,'..');
esbuild.buildSync({absWorkingDir:root,entryPoints:['tools/world-view.js'],nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),bundle:true,format:'iife',minify:true,outfile:'js/world-view.bundle.js',legalComments:'eof'});
for(const name of ['town','industrial','rural','checkpoint','shelter']){
  const encoded=fs.readFileSync(path.join(root,'assets/worlds',name+'.glb')).toString('base64');
  fs.writeFileSync(path.join(root,'js/world-'+name+'.js'),'window.ResurgenceWorldAssets=window.ResurgenceWorldAssets||{};window.ResurgenceWorldAssets['+JSON.stringify(name)+']='+JSON.stringify(encoded)+';\n');
}
