import {readCue} from './baton.mjs';
// No holder, chair IDs, location, times, guests, account data or invitation.
const mood=['entry','dance','ending','busy'];
function fieldsOnly(q,keys){
 if(!q||Array.isArray(q)||typeof q!=='object'||!Object.keys(q).every(k=>keys.includes(k)))throw Error('Unrecognized lesson fields.')
}
export function musicalCopy(lesson){
 const {context,cue}=lesson;
 fieldsOnly(context,mood);
 fieldsOnly(cue,['scope','tempo','style','parts','level','attack','release','tone','cents']);
 if(!mood.every(k=>typeof context[k]==='boolean'))throw Error('This gesture needs a complete musical setting.');
 return {format:'maestro-lesson-1',context:Object.fromEntries(mood.map(k=>[k,context[k]])),cue:readCue(cue)}
}
export function readLesson(data){
 if(typeof data!=='string'||data.length>4000)throw Error('Choose a small Maestro lesson.');
 let value;
 try{value=JSON.parse(data)}catch{throw Error('This file could not be read as a Maestro lesson.')}
 fieldsOnly(value,['format','cue','context']);
 if(value.format!=='maestro-lesson-1')throw Error('Choose a Maestro lesson file.');
 return musicalCopy(value)
}
