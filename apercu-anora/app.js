/* ANORA : éventail des couvertures qui s'ouvre au scroll (ordinateur seulement). */
(function(){
  var deck=document.querySelector('[data-deck]');
  if(!deck) return;
  var cards=[].slice.call(deck.children), n=cards.length, mid=(n-1)/2;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide=window.matchMedia('(min-width: 761px)');
  function set(p){
    var spread=Math.min(deck.clientWidth*0.19,250);
    cards.forEach(function(c,i){
      var k=i-mid;
      c.style.setProperty('--x',(k*spread*p).toFixed(1));
      c.style.setProperty('--r',(k*7*p - k*2*(1-p)).toFixed(2));
      c.style.setProperty('--s',(1-Math.abs(k)*0.05*p).toFixed(3));
      c.style.setProperty('--z',String(10-Math.abs(Math.round(k))));
    });
  }
  function tick(){
    if(!wide.matches) return;
    if(reduce){set(1);return;}
    var r=deck.getBoundingClientRect(), vh=window.innerHeight;
    var p=(vh-r.top)/(vh*0.9); p=Math.max(0,Math.min(1,p));
    p=1-Math.pow(1-p,3);
    set(p);
  }
  var raf=0;
  function on(){ if(!raf) raf=requestAnimationFrame(function(){raf=0;tick();}); }
  window.addEventListener('scroll',on,{passive:true});
  window.addEventListener('resize',on);
  tick();
})();
