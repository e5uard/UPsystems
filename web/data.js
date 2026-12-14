const hour=3600000, day=24*hour, uid=()=>crypto.randomUUID?.()||'id'+Date.now()+Math.random().toString(36).slice(2);
const blank=()=>({version:1,items:{},channels:{},roots:{},pins:[]});
function examples(){
 const db=blank(), now=Date.now();
 let n=0;
 function add(id,name,kind,folder,ext,body){
   let root=folder.split('/')[0];
   db.roots[root]={id:root,name:root};
   const file=name+(ext?'.'+ext:'')
   db.items[id]={id,name:file,kind,folder,root,body,src:ext?'media/'+id+'.'+ext:'',example:true,added:now-(++n*day)}
 }
 const products={radio:'Portable radio',dial:'Volume dial',chair:'Cantilever chair',tape:'Cassette player',lamp:'Dome lamp',speaker:'Monitor 01'};
 const spaces={oculus:'Concrete oculus',room:'Listening room',steps:'Courtyard',ribs:'Ribbed facade',bluff:'Pacific house',cedar:'Cedar forest'};
 const print={forma:'Forma Vol. 12',rotor:'Rotor',grain:'Still, Life',signal:'Signal',path:'Interval',type:'Type study'};
 for(const [id,name] of Object.entries(products))add(id,name,'Image',id==='chair'||id==='lamp'?'Objects/Furniture':'Objects/Audio','jpg');
 for(const [id,name] of Object.entries(spaces))add(id,name,'Image',id==='cedar'||id==='bluff'?'Photography/Outdoors':'Photography/Buildings','jpg');
 for(const [id,name] of Object.entries(print))add(id,name,'Image','Studio/Print','svg');
 add('phase','Phase shift','Video','Studio/Tests','mp4');
 add('index','Tuning wheel','Audio','Studio/Tests','wav');
 add('clasp','Magnetic clasp','Audio','Studio/Tests','wav');
 add('spring','detent.js','Code','Studio/Code','',`// Settle on the nearest mark
export function detent(x, width) {
  const stop = Math.round(x / width)
  return stop * width
}

export const release = {
  stiffness: 280,
  damping: 32,
  mass: 0.8
}`);
 add('brief','What can I do by feel?','Note','Studio/Notes','',`Can the hand find the volume control before the eye does?\n\nTry a recessed wheel and a single raised mark. Test it in the dark with the sound off. Then add one dry tick per stop.`);
 add('colors','An orange that means touch','Note','Studio/Notes','',`Reserve orange for the one part that moves.\n\nTry it against the cream case. Check that the shape still tells you where to press in grayscale.`);
 add('test','Listening test','Note','Studio/Notes','',`A fast spin sounded like a zip. Keep the first tick, thin out the middle and leave the last click intact.`);
 for(const [id,title,url] of [
 ['family','Family Values','https://benji.org/family-values'],['luce','What They Copied','https://www.prndlcars.com/p/what-they-copied-ferrari-luce-jony-ive'],['palit','Palit by Noah Oh','https://noaoh.com/work/palette'],['arena','About Are.na','https://www.are.na/about']]){
   add(id,title,'Link','Reading','',url)
 }
 function channel(id,name,icon,age,desc,notes){
   const updated=now-age*hour,edges={};let j=0;
   for(const [item,note] of Object.entries(notes)) edges[item]={note,when:updated-j++*day};
   db.channels[id]={id,name,icon,description:desc,updated,edges};
 }
 channel('objects','Industrial Design',0,2,'What makes an everyday object feel obvious on the first try?',{
  radio:'The handle tells you to take it with you. Try folding the grip into the case so the silhouette still reads as one piece.',
  chair:'One continuous surface carries the load. Look at where the curve gets thicker.',
  dial:'The knurling tells your fingers where to land. Test a smooth top with a textured rim.',
  lamp:'The dome hides the source even at eye level. Keep the glow below the seam.',
  tape:'A clear shell makes the mechanism part of the interface. What needs to stay visible?',
  speaker:'One circle is enough to explain which way this faces.',brief:'A test for the first foam prototype.',touch:'Try these controls before cutting the enclosure.'
 });
 channel('space','Architecture',1,5,'How light changes the way a space reads.',{oculus:'The ceiling gives the sky an edge. Try framing the empty part of the composition first.',room:'Put the reading chair on the boundary between the two kinds of light.',ribs:'Each rib is the same. The shadow changes as you walk past.',steps:'Follow the shadow. It makes the turn legible before you reach the landing.',bluff:'The roof makes a second horizon.',cedar:'A reference for the spacing of the columns.'});
 channel('print','Graphic Design',2,24,'Printed matter, kinetic type and experiments in rhythm.',{forma:'The cover has a beat even before you read the title.',rotor:'A sequence of rotations held still. Try exposing every fourth frame.',grain:'Keep the grain when reducing to two inks.',signal:'Use one scale for the circles and let the overlap do the rest.',path:'One angle changes per column.',type:'Where can the counters touch?',phase:'Try this as a series of still frames for the foldout.'});
 channel('motion','Motion & Sound',3,45,'Timing studies for a physical interface.',{phase:'Check the instant when the two loops cross.',index:'A quiet tick for each detent. Thin them out as speed builds.',spring:'Make the distance between marks a single parameter.',clasp:'The second click gives the latch its weight.',test:'Notes after the first playback.',dial:'Match one click to one engraved division.'});
 channel('touch','Eyes-free controls',4,80,'A study for a bedside radio you can use in the dark.',{brief:'Start here before testing.',radio:'Two controls, two sizes. Can I tune it with my eyes closed and still tell which one is volume?',index:'Try a softer stop at night.',luce:'Keep the common actions in fixed positions.',motion:'Sound prototypes for the tuning wheel.',family:'Let the detail unfold without taking the dial away.'});
 channel('color','Color Studies',5,104,'When is a color an instruction?',{steps:'The orange marks the turn at the top.',colors:'A rule to try, then break.',radio:'Sample the orange case against the warm ivory dial. Try reversing the colors so only the moving part stands out.',type:'Test a smaller interval between the two inks.',palit:'Keep the source next to the sample.',lamp:'The shade gets warmer near its lower edge.'});
 channel('light','Light & Atmosphere',6,152,'What makes a room feel quiet?',{cedar:'Separate the planes with mist.',bluff:'This is the light I want for the last shot.',lamp:'A pool of warm light can make a room within a room.',room:'Let the lamp stay off until the last frame.',grain:'Print tests for the shadows.'});
 channel('read','Tools for Thinking',7,206,'Ways to keep a thought across tools and time.',{palit:'Capture the origin while it is still known.',family:'Small actions should preserve the last view.',arena:'An object can be a route to another collection.',luce:'Which actions should stay predictable by touch?',touch:'A small project for testing these ideas.'});
 db.channels.objects.purpose='observation'
 db.channels.objects.description='A handle tells you how to carry a radio before you touch it. What else can a shape explain?'
 db.channels.touch.purpose='proposal'
 db.channels.motion.purpose='intention'
 db.channels.motion.description='Give each physical stop a sound you can distinguish with your eyes closed.'
 Object.assign(db.channels.objects.edges.radio,{label:'The handle is the instruction',point:{x:.47,y:.161}})
 Object.assign(db.channels.touch.edges.radio,{label:'Tuning by touch',point:{x:.75,y:.59}})
 Object.assign(db.channels.color.edges.radio,{label:'Where orange meets ivory',point:{x:.615,y:.47}})
 for(const channel of Object.values(db.channels))for(const edge of Object.values(channel.edges)){
  edge.purpose=channel.description;edge.by='Example library'
 }
 return db
}
