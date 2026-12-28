// What a borehole driller can change, the starting values, and the sums. Used by the site and by the owner's page, so both always agree.
(window.Forms=window.Forms||{})['bore-drill']=(()=>{
const $=(k,t,s,min,max)=>({k,t,s,type:'money',min,max}),num=(k,t,u,min,max,s)=>({k,t,s,u,type:'num',min,max}),txt=(k,t,max,s)=>({k,t,s,max,type:'text'});
const m=n=>'$'+(Math.round(n*100)/100).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
return {
title:'Borehole drilling',page:'bore-drill',
// the sample shop
d:{short:'First Water',phone:'',address:'Yard on Quarry Road, Riverbend',hours:'Open from six in the morning, Monday to Saturday',at:null,notice:'',
 drill:30,hard:8,hardFrom:60,farm:9,plastic:9,steel:22,screen:14,test:150,test2:60,finish:95,survey:120,
 pumps:[{n:'Hand pump',p:640},{n:'Electric pump',p:760},{n:'Solar pump',p:1480}],
 areas:[{n:'Riverbend',dep:46,fee:90},{n:'Market Square',dep:58,fee:105},{n:'Oakfield',dep:70,fee:130},{n:'Hillcrest',dep:92,fee:170}],base:80,perKm:2,far:250,
 holes:[['Riverbend','a house',44,22,2400,'Riverbend'],['Mill Lane','six flats',51,28,3100,'Riverbend'],['Market Square','a clinic',62,30,1900,'Market Square'],['Oakfield','a school',68,41,2600,'Oakfield'],['Oakfield','tomatoes, 2 ha',74,38,5200,'Oakfield'],['Stonebridge','cattle',57,19,4100,'Oakfield'],['Hillcrest','a house',96,63,1200,'Hillcrest'],['Hillcrest','a lodge',118,70,1700,'Hillcrest']].map(([n,f,d,w,l,a])=>({n,f,d,w,l,a})),
 top:'',find:'',chips:''},
// a new shop starts without anything that would be untrue: no address, no holes it never drilled
start:{short:'',phone:'',address:'',hours:'',holes:[]},
rooms:[
 {id:'prices',t:'Prices',s:'Drilling, casing, tests',icon:'tag',f:[
  {h:'Drilling'},$('drill','Each metre','',1,500),$('hard','Extra for each metre in hard rock','',0,500),num('hardFrom','Hard rock starts after','metres',10,150),$('farm','Extra a metre for a wide farm hole','',0,500),
  {h:'Pipes'},$('plastic','Plastic casing, a metre','',1,500),$('steel','Steel casing, a metre','',1,500),$('screen','Screen, a metre','',1,500),
  {h:'Around the job'},$('survey','Survey to find the water','You take this off when they drill with you',0,5000),$('test','Four hour pump test','',0,5000),$('test2','Second test for schools and clinics','Added to the first test',0,5000),$('finish','Lab test, slab and lock','',0,5000)]},
 {id:'pumps',t:'Pumps',s:'What you fit, and the price',icon:'pump',list:'pumps',one:'pump',max:8,f:[txt('n','Name',30),$('p','Price, fitted','',1,20000)],say:r=>[r.n,m(r.p)]},
 {id:'areas',t:'Areas',s:'Where you drill, and bringing the rig',icon:'map',list:'areas',one:'area',max:30,min:1,f:[txt('n','Area',30),$('fee','Bringing the rig','',0,5000),num('dep','Usual depth','metres',20,150)],say:r=>[r.n,`${m(r.fee)}, about ${r.dep} m`],
  more:[{h:'Places not on your list'},$('base','Starting fee','',0,5000),$('perKm','Then for each km','',0,100),num('far','Furthest you go','km',1,2000)]},
 {id:'holes',t:'Holes you have drilled',s:'Customers trust real ones near them',icon:'drill',list:'holes',one:'hole',max:20,f:[txt('n','Place',30),txt('f','Drilled for',30,'Such as a house, a school, cattle'),num('d','Depth','metres',20,150),num('w','Water starts at','metres',1,149),num('l','It gives','litres an hour',50,100000),{k:'a',t:'Uses the price of',type:'area'}],say:r=>[`${r.n}, ${r.f}`,`${r.d} m, ${r.l.toLocaleString('en-US')} litres an hour`],
  check:r=>r.w>=r.d?'Water must start higher up than the bottom of the hole.':''},
 {id:'photos',t:'Photos',s:'Your own work, taken on your phone',icon:'photo',f:[
  {k:'top',t:'Big picture at the top',s:'Your rig working. Hold the phone sideways.',type:'photo',was:'bore-drill/img/gush-s.webp'},{k:'find',t:'Finding the water',s:'Your team doing a survey',type:'photo',was:'bore-drill/img/survey.webp',sec:'find'},{k:'chips',t:'Rock from the hole',s:'Piles of chips, or the drill close up',type:'photo',was:'bore-drill/img/chips.webp',sec:'chips'}]},
 {id:'contact',t:'Contact and hours',s:'Your WhatsApp number and yard',icon:'phone',f:[{k:'phone',t:'WhatsApp number for orders',s:'With the country code and no plus, such as 263771234567',type:'phone'},txt('address','Where your yard is',80),txt('hours','When you are open',80),{k:'at',t:'Your yard on the map',s:'Press this while you are at the yard. It works out the distance for customers.',type:'place'}]},
 {id:'notice',t:'Notice',s:'One line at the top of your site',icon:'bell',f:[txt('notice','Notice',90,'Such as: Closed on Friday, back on Saturday. Leave it empty for no notice.')]}],
// what Hileon can switch off, and the colours that suit this site
sections:[['find','Finding the water, with the survey price'],['chips','We hit the first water'],['day','One day of noise'],['dry','And if it’s dry? Half price for a dry hole'],['holes','Holes we have drilled'],['papers','Flow, lab test, slab and papers']],
themes:{earth:['Red earth',{so:'#4a180b',md:'#2c0f07',dk:'#1c0b06',s2:'#b4491f',s3:'#5b4a3c',ye:'#ffcb3d'}],green:['Deep green',{so:'#14402f',md:'#0c2a1f',dk:'#071a13',s2:'#1f6a4c',s3:'#4a4a35',ye:'#ffcb3d'}],blue:['Night blue',{so:'#123a5e',md:'#0b2743',dk:'#071a2d',s2:'#1b5c8f',s3:'#44515e',ye:'#ffb938'}],coal:['Charcoal',{so:'#33302d',md:'#211f1d',dk:'#151312',s2:'#5a4a3c',s3:'#47423c',ye:'#ff9f43'}]},
// ---- the sums. v: depth, use (0 home, 1 farm, 2 school), casing (0 plastic, 1 steel), pump (0 none)
lines(d,v){const soft=Math.round(12+v.d*.16),scr=Math.max(6,Math.round(v.d*.12)),a=Math.min(d.hardFrom,v.d),b=v.d-a,rt=d.drill+(v.use===1?d.farm:0),p=v.pm&&d.pumps[v.pm-1];
 return [[`Drilling the first ${a} m`,a*rt,`${m(rt)} a metre`],b&&[`Drilling ${b} m more`,b*(rt+d.hard),`${m(rt+d.hard)} a metre in hard rock`],[`${v.cs?'Steel':'Plastic'} casing, ${soft} m`,soft*(v.cs?d.steel:d.plastic)],[`Screen, ${scr} m`,scr*d.screen],['Four hour pump test',v.use===2?d.test+d.test2:d.test,v.use===2?'and a second one after a month':''],['Lab test, concrete slab and lock',d.finish],p&&[p.n,p.p,'fitted']].filter(Boolean)},
// shown to the owner while he changes prices
example(d){const a=d.areas[0],pm=Math.min(2,d.pumps.length),v={d:a.dep,use:0,cs:0,pm};return {t:`A ${a.dep} m hole for a home in ${a.n}${pm?`, with ${d.pumps[pm-1].n.toLowerCase()}`:''}`,n:this.lines(d,v).reduce((s,x)=>s+x[1],0)+a.fee}}
}})();
