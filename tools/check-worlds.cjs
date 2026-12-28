const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
for(const region of ['town','industrial','rural','checkpoint']){
  const data=fs.readFileSync(path.join(root,'assets/worlds',region+'.glb'));
  assert.equal(data.toString('ascii',0,4),'glTF');assert.equal(data.readUInt32LE(4),2);
  assert.equal(data.readUInt32LE(8),data.length);
  const jsonLength=data.readUInt32LE(12);assert.equal(data.toString('ascii',16,20),'JSON');
  const gltf=JSON.parse(data.toString('utf8',20,20+jsonLength));
  assert.ok(gltf.meshes.length>0 && gltf.meshes.length<=14);
  assert.ok(fs.existsSync(path.join(root,'assets/worlds',region+'-preview.webp')));
  console.log(`${region}: ${gltf.meshes.length} meshes, ${Math.round(data.length/1024)} KiB`);
}
