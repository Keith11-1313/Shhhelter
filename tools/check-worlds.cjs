const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const catalog=require('./scene-catalog.cjs');
const plans=JSON.parse(fs.readFileSync(path.join(__dirname,'room-plans.json'),'utf8'));
const outlines=new Set();
for(const [id,plan] of Object.entries(plans)){
  assert.ok(catalog.files.includes('room-'+id),'Unknown room plan '+id);
  assert.ok(plan.outline.length>=6,'Insufficient outline '+id);
  const signature=JSON.stringify(plan.outline);
  assert.ok(!outlines.has(signature),'Duplicate room outline '+id);
  outlines.add(signature);
  const area=plan.outline.reduce((sum,a,i)=>{
    const b=plan.outline[(i+1)%plan.outline.length];
    return sum+a[0]*b[1]-b[0]*a[1];
  },0);
  assert.ok(area>0,'Room outline must be counterclockwise '+id);
}
assert.equal(Object.keys(plans).length,catalog.files.filter(f=>f.startsWith('room-')).length);

for(const region of ['town','industrial','rural','checkpoint','shelter',...catalog.files]){
  const data=fs.readFileSync(path.join(root,'assets/worlds',region+'.glb'));
  assert.equal(data.toString('ascii',0,4),'glTF');assert.equal(data.readUInt32LE(4),2);
  assert.equal(data.readUInt32LE(8),data.length);
  const jsonLength=data.readUInt32LE(12);assert.equal(data.toString('ascii',16,20),'JSON');
  const gltf=JSON.parse(data.toString('utf8',20,20+jsonLength));
  const triangles=gltf.meshes.reduce((total,mesh)=>total+mesh.primitives.reduce((sum,p)=>{
    if(p.mode!==undefined && p.mode!==4)return sum;
    const count=gltf.accessors[p.indices ?? p.attributes.POSITION].count;
    return sum+Math.floor(count/3);
  },0),0);
  assert.ok(gltf.meshes.length>0 && triangles<=60000,`${region}: ${triangles} triangles`);
  assert.ok(data.length<=3*1024*1024,`${region}: file exceeds 3 MiB`);
  if(['town','industrial','rural','checkpoint'].includes(region))assert.ok(fs.existsSync(path.join(root,'assets/worlds',region+'-preview.webp')));
  if(Object.values(catalog.maps).includes(region)){
    const names=new Set(gltf.nodes.map(n=>n.name));
    const key=Object.keys(catalog.maps).find(k=>catalog.maps[k]===region);
    for(const id of catalog.locations[key])
      assert.ok(names.has('Place_'+id),'Missing town location '+id);
  } else if(region.startsWith('room-')){
    const names=new Set(gltf.nodes.map(n=>n.name));
    for(const name of ['Floor','Wall_North','Wall_South','Wall_East','Wall_West','Furnishings'])
      assert.ok(names.has(name),region+': missing '+name);
  } else if(region==='shelter') {
    const names=new Set(gltf.nodes.map(n=>n.name));
    for(const name of ['Floor','Wall_North','Wall_South','Wall_East','Wall_West','Bed','Workbench','Shelves','Table',
      'Window_Boards_1','Window_Boards_2','Window_Boards_3','Fallen_Masonry',
      ...['improvised_bench','alcohol_stove','rain_collector','barricade','bed_roll','water_filter','herb_garden','lookout_post']
        .map(id=>'Upgrade_'+id)])
      assert.ok(names.has(name),`Missing shelter object ${name}`);
  }
  console.log(`${region}: ${gltf.meshes.length} meshes, ${triangles} triangles, ${Math.round(data.length/1024)} KiB`);
}
