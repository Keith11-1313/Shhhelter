const locations={
  desolated_town:['convenience_store','hospital_wing','pharmacy','residential','church'],
  industrial_zone:['warehouse','factory_floor','parking_garage','fuel_depot'],
  rural_outskirts:['farmhouse','barn','roadside_store','water_tower'],
  military_checkpoint:['police_station','army_tent','supply_depot']
};
const maps={desolated_town:'town-map',industrial_zone:'industrial-map',
  rural_outskirts:'rural-map',military_checkpoint:'checkpoint-map'};
module.exports={locations,maps,files:[...Object.values(maps),
  ...Object.values(locations).flat().map(id=>'room-'+id)]};
