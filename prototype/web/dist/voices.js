// Original house settings, written for this study. Other readings are labeled separately.
(function(J){
'use strict';
J.scenes=[
 {key:'chair',scene:'A guitarist lays a palm across the strings. An empty chair stands by the door.',
  u:['One loose screw.','The chair sings back.','hold'],
  l:['And I lay my palm across all six to quiet them,','And the chair by the door is singing through the floorboards.','turn']},
 {key:'stone',scene:'A flat stone above a winter stream. Someone has left a gap just big enough for snow.',
  u:['One stone spans it.','Snow takes the room.','fall'],
  l:['And I bend for the water and come up listening,','And under the stone a second river runs in light.','rise']},
 {key:'glass',scene:'Two fingertips meet on opposite sides of a window as rain begins.',
  u:['Glass between us.','One print in rain.','turn'],
  l:['And I draw a staff across the misted glass with four fingers,','And you supply the fifth line from the other side.','hold']},
 {key:'pick',scene:'A guitar pick has fallen into the sound hole. The player tips the instrument.',
  u:['The pick falls in.','A smaller guitar.','rise'],
  l:['And we turn the hollow body over on our knees,','And the pick goes skating down the grain from town to town.','fall']}
];
for(const x of J.scenes)for(const [side,key]of [['upper','u'],['lower','l']]){
  x[side]=[{lines:x[key].slice(0,2),gesture:x[key][2],by:'Codex',note:'Original setting for this study.'}];
}
})(globalThis.OpenJam);
