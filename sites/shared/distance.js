// Works out how far the customer is from the shop, using the phone's own location. No map service or key needed.
// at: the shop's [latitude, longitude]. Leave it null in a sample shop and we place the shop near the visitor.
const Dist=(()=>{
const rad=d=>d*Math.PI/180;
// straight line in km, then 1.3 times that because roads bend. A shop in hilly country can set its own number, such as 1.5.
function km(a,b,road=1.3){const h=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;return Math.max(1,Math.round(2*6371*Math.asin(Math.sqrt(h))*road))}
const find=(at,road)=>new Promise((ok,no)=>{
 if(!navigator.geolocation)return no('This browser cannot share a location. Pick your area or type the distance.');
 navigator.geolocation.getCurrentPosition(p=>{if(p.coords.accuracy>2000)return no('Your phone can only guess where you are right now. Pick your area or type the distance.');const me=[p.coords.latitude,p.coords.longitude];ok({km:km(at||[me[0]+.045,me[1]+.03],me,road),map:`https://maps.google.com/?q=${me[0].toFixed(5)},${me[1].toFixed(5)}`,sample:!at})},
 e=>no(e.code===1?'Location is switched off here. Pick your area or type the distance.':'We could not find your location. Pick your area or type the distance.'),{enableHighAccuracy:true,timeout:12000,maximumAge:60000})});
// rate: base fee, price per km, and the furthest we go. Rounded to the nearest 50 cents.
const fee=(rate,k)=>k==null||k===''||!(k>0)?null:k>rate.max?-1:Math.round((rate.base+rate.perKm*k)*2)/2;
return {find,fee,km};
})();
