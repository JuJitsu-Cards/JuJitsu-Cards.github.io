// All card data. Edit the numbers here to change the stats.
// Opener:  name | Effectiveness | Style | Impact | already ends with | leaves opponent
//   "already ends with": N nothing, S Strike, L Lock, C Choke, P Pressure   "leaves opponent": S Standing, G Ground
// Ending:  name | type (S/L/C/P) | works from (S Standing, G Ground, A Any) | Effectiveness | Style | Impact
const TN={N:"nothing",S:"Strike",L:"Lock",C:"Choke",P:"Pressure"},FN={S:"Standing",G:"Ground",A:"Any"},IC={S:"👊",L:"🔒",C:"🌀",P:"📍"};
const O=`Rear Choke (Bent Arms)|.70|.10|.16|C|S
Rear Choke (Straight Arms)|.55|.10|.20|C|S
Front Choke (Straight Arms)|.50|.15|.21|C|S
Front Choke (Bent Arms)|.65|.15|.17|C|S
Low Punch Defense|.80|.05|.11|N|S
Double Punch Defense|.60|.10|.17|N|S
Side Fall and Knee Kicks|.45|.25|.22|S|S
O Goshi|.65|.15|.15|N|G
Ground Choke: Side|.65|.10|.18|C|G
Ground Choke: From Above|.50|.15|.22|C|G
Ground Choke: Between the Legs|.40|.25|.28|C|G
Ground Choke: From Behind|.60|.10|.20|C|G
Ground Kick Defense|.85|.10|.09|N|G
Standing Control: High Punch|.70|.10|.14|N|S
Standing Control: Straight Punch|.65|.15|.15|N|S
Standing Control: Double Circular|.55|.20|.18|N|S
Standing Control: Grab and Slap|.80|.25|.10|S|S
Kote Gaeshi (Yielding)|.50|.25|.21|L|G
Wall Push Arm Lock|.45|.20|.24|L|S
Knife Defense|.30|.40|.35|N|S
Straight Punch + 4 Strikes|.50|.20|.22|S|G
Hair Grab Defense (Sankio)|.55|.15|.20|L|G`.split("\n").map(l=>{const[n,e,s,i,en,po]=l.split("|");return{n,e:+e,s:+s,i:+i,en,po,belt:"Y"}});
const E=`Punch to Face|S|A|.80|.20|.05
Painful Pressure|P|A|.75|.10|.04
Armbar (Ude Hishigi Juji Gatame)|L|G|.50|.25|.09
Slap|S|S|.85|.20|.03
Kick to the Knee|S|S|.70|.15|.05`.split("\n").map(l=>{const[n,t,f,e,s,i]=l.split("|");return{n,t,f,e:+e,s:+s,i:+i}});
