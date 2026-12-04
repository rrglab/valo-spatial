// Property-specific metadata remains outside renderer and kernel.
export function createPropertyConfigurator({rooms,adapter}) {
  if(!Array.isArray(rooms)||!adapter)throw Error('Rooms and adapter required');
  const index=new Map();
  for(const room of rooms){
    if(typeof room?.id!=='string'||!room.id||index.has(room.id)||!Array.isArray(room.objects))throw Error('Invalid or duplicate room');
    index.set(room.id,{id:room.id,name:room.name||room.id,objects:[...room.objects]});
  }
  let selectedRoom=null;
  return {
    rooms:[...index.values()],
    selectRoom(id){if(!index.has(id))throw Error('Unknown room');selectedRoom=id;return index.get(id);},
    selectObject(id){if(!selectedRoom||!index.get(selectedRoom).objects.includes(id))throw Error('Object is not in selected room');return adapter.select(id);},
    setMaterial(id,material){if(!selectedRoom||!index.get(selectedRoom).objects.includes(id))throw Error('Object is not in selected room');adapter.setMaterial(id,material);},
    exportState(){return {version:1,property:{selectedRoom},scene:adapter.exportState()};},
    importState(state){if(state?.version!==1||!state.property||!state.scene)throw Error('Invalid property state');const room=state.property.selectedRoom;if(room!==null&&!index.has(room))throw Error('Unknown room');adapter.importState(state.scene);selectedRoom=room;},
    get selectedRoom(){return selectedRoom;}
  };
}
