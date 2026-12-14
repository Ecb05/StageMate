const SHARP=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const FLAT=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"];
const PITCH:Record<string,number>={C:0,"B#":0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,Fb:4,F:5,"E#":5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11,Cb:11};
export interface TransposeOptions{preferSharps?:boolean;}
export function transposeChord(chord:string,semitones:number,options:TransposeOptions={}):string{
 if(!Number.isInteger(semitones))throw new Error("Transposition must be an integer number of semitones.");
 const match=chord.match(/^([A-G])([#b]?)(.*)$/);if(!match)throw new Error(`Unsupported chord symbol: ${chord}`);
 const [,letter,accidental,suffix]=match;const root=letter+accidental;const pitch=PITCH[root];
 if(pitch===undefined)throw new Error(`Unsupported chord root: ${root}`);
 const scale=options.preferSharps?SHARP:FLAT;const transposed=scale[((pitch+semitones)%12+12)%12];
 const slash=suffix.match(/^(.*)\/([A-G][#b]?)$/);
 if(slash){const [,quality,bass]=slash;return `${transposed}${quality}/${transposeChord(bass,semitones,options)}`;}
 return `${transposed}${suffix}`;
}
