// Společné chování klaos.cz: štítek oslovení, videa, prohlížení fotek, poptávka
(function(){
  var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))},id=function(i){return document.getElementById(i)};

  // Štítek oslovení z odkazu, např. klaos.cz/?ref=carla; přenáší se mezi stránkami webu
  var ref=(new URLSearchParams(location.search).get('ref')||'').toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,40);
  if(ref)$$('a[href^="index.html"],a[href^="prace.html"],a[href="jim-jerky.html"],a[href^="./"]').forEach(function(a){
    var p=a.getAttribute('href').split('#');a.setAttribute('href',p[0]+'?ref='+ref+(p[1]?'#'+p[1]:''));
  });

  // Videa běží, jen když jsou vidět
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)e.target.play().catch(function(){});else e.target.pause()})},{threshold:.3});
    $$('main video').forEach(function(v){io.observe(v)});
  }

  // Prohlížení fotek a videí
  var lb=id('lb'),img=id('lb-img'),vid=id('lb-vid'),gal=[],at=0;
  function show(i){
    at=(i+gal.length)%gal.length;
    var b=gal[at],t=b.querySelector('img'),v=b.dataset.video,d=b.dataset.alt||(t?t.alt:b.querySelector('video').getAttribute('aria-label'));
    vid.pause();img.hidden=!!v;vid.hidden=!v;
    if(v){vid.src=v;vid.poster=b.dataset.full;vid.setAttribute('aria-label',d);vid.play().catch(function(){})}else{img.src=b.dataset.full;img.alt=d}
    id('lb-cap').textContent=d+(gal.length>1?'  ·  '+(at+1)+' / '+gal.length:'');
  }
  $$('[data-full]').forEach(function(b){b.addEventListener('click',function(){
    var g=b.closest('[data-gal]');gal=g?$$('[data-full]',g):[b];
    show(gal.indexOf(b));lb.classList.toggle('gal-on',gal.length>1);lb.showModal();
  })});
  id('lb-prev').addEventListener('click',function(){show(at-1)});
  id('lb-next').addEventListener('click',function(){show(at+1)});
  lb.addEventListener('keydown',function(e){if(gal.length>1&&e.target!==vid){if(e.key==='ArrowLeft')show(at-1);if(e.key==='ArrowRight')show(at+1)}});
  id('lb-close').addEventListener('click',function(){lb.close()});
  lb.addEventListener('click',function(e){if(e.target===lb)lb.close()});
  lb.addEventListener('close',function(){vid.pause()});

  // Poptávka
  var f=id('poptavka-form'),s=id('form-status'),busy=false;
  if(!f)return;
  f.noValidate=true;
  $$('[data-sluzba]').forEach(function(a){a.addEventListener('click',function(){
    $$('[name=sluzba]',f).forEach(function(i){if(i.value===a.dataset.sluzba)i.checked=true});
  })});
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var miss=$$('[required]',f).filter(function(i){return !i.value.trim()||(i.type==='email'&&!/^\S+@\S+\.\S+$/.test(i.value))});
    if(miss.length){s.textContent='Vyplňte prosím jméno, platný e-mail a popis projektu.';miss[0].focus();return;}
    if(busy)return;
    var v=function(i){return id(i).value.trim()},btn=f.querySelector('[type=submit]'),data={stranka:location.pathname};
    new FormData(f).forEach(function(val,key){data[key]=key==='sluzba'&&data[key]?data[key]+', '+val:val});
    data.subject='Poptávka z webu: '+v('f-jmeno');
    if(ref)data.osloveni=ref;
    busy=btn.disabled=true;s.textContent='Odesíláme…';
    fetch(f.action,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.ok?r.json():{}})
      .then(function(r){
        if(!r.success)throw 0;
        f.reset();s.textContent='Díky, poptávka dorazila. Brzy se ozveme.';
        try{umami.track('poptavka',{osloveni:ref||'bez štítku',sluzba:data.sluzba||'nevybráno'})}catch(e){}
      })
      .catch(function(){
        // Text zůstává ve formuláři, náhradní cesta je předvyplněný e-mail
        var a=document.createElement('a');a.textContent='kamil@klaos.cz';
        a.href='mailto:kamil@klaos.cz?subject='+encodeURIComponent(data.subject)+'&body='+encodeURIComponent('Jméno: '+v('f-jmeno')+'\nE-mail: '+v('f-email')+(data.sluzba?'\nSlužba: '+data.sluzba:'')+'\n\n'+v('f-popis'));
        s.textContent='Odeslat se to nepodařilo. Pošlete nám prosím poptávku na ';s.append(a,'.');
      })
      .then(function(){busy=btn.disabled=false});
  });
})();
