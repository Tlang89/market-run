/* Original vintage-inspired ink artwork. Actual rank and suit always come from the shuffled deck. */
(function(root){
const coords={
 1:[[50,70]],2:[[50,30],[50,110]],3:[[50,30],[50,70],[50,110]],
 4:[[31,30],[69,30],[31,110],[69,110]],5:[[31,30],[69,30],[50,70],[31,110],[69,110]],
 6:[[31,30],[69,30],[31,70],[69,70],[31,110],[69,110]],
 7:[[31,30],[69,30],[50,50],[31,70],[69,70],[31,110],[69,110]],
 8:[[31,30],[69,30],[50,50],[31,70],[69,70],[50,90],[31,110],[69,110]],
 9:[[31,27],[69,27],[31,54],[69,54],[50,70],[31,86],[69,86],[31,113],[69,113]],
10:[[31,27],[69,27],[50,40],[31,54],[69,54],[31,86],[69,86],[50,100],[31,113],[69,113]]};
function court(r){const x=(r-11)*512;return '<svg x="24" y="13" width="52" height="114" viewBox="'+x+' 0 512 1024" preserveAspectRatio="none" overflow="hidden"><image href="court-art.webp" width="1536" height="1024"/></svg>'}
function ink(c){const r=({11:'J',12:'Q',13:'K',14:'A'})[c.r]||String(c.r);const suit=c.s;let n=c.r===14?1:c.r;let body=c.r>=11&&c.r<=13?court(c.r):coords[n].map(([x,y])=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+(n===1?46:19)+'" fill="currentColor">'+suit+'</text>').join('');
const corner='<text x="6" y="21" font-size="25" font-weight="700" fill="currentColor">'+r+'</text><text x="8" y="38" font-size="18" fill="currentColor">'+suit+'</text>';
return '<svg class="ink" viewBox="0 0 100 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" font-family="Georgia, Times New Roman, serif">'+corner+body+'<g transform="translate(100 140) rotate(180)">'+corner+'</g></svg>'}
root.VintageFaces={ink};
})(typeof window==='undefined'?globalThis:window);
