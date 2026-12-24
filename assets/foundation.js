/* 小猫屋地基：整套与零件分开（学 Float 思路，自己写的）
   - 整套方案管骨架（黑白仿X / Kakao 导入列表，仍在 PREFS）
   - 零件方案各存各的：气泡/壁纸/图标/底栏/头像框/字体，可多套、点选、编辑、删除
   - CSS 三层：全局 / 聊天主页 / 聊天室会话，粘贴保存、启用停用，注入时加作用域不串
   数据：方案清单存 localStorage，图片/字体本体存 IndexedDB，只在这台手机。 */
(function(){
  'use strict';
  var KEY='maomaoChat:foundation-v1';
  var PARTS=['bubble','wallpaper','icons','dock','avatarframe','font'];
  var LAYERS=['global','home','session'];
  var SCOPES={global:'body',home:'.pages',session:'.conv'};
  function blank(){var d={parts:{},active:{},css:{},cssActive:{}};PARTS.forEach(function(p){d.parts[p]=[];d.active[p]='';});LAYERS.forEach(function(l){d.css[l]=[];d.cssActive[l]='';});return d;}
  function load(){try{var v=JSON.parse(localStorage.getItem(KEY)||'null');if(!v||typeof v!=='object')return blank();var d=blank();
    PARTS.forEach(function(p){if(Array.isArray(v.parts&&v.parts[p]))d.parts[p]=v.parts[p].filter(function(s){return s&&s.id&&s.name;});if(v.active)d.active[p]=v.active[p]||'';});
    LAYERS.forEach(function(l){if(Array.isArray(v.css&&v.css[l]))d.css[l]=v.css[l].filter(function(s){return s&&s.id&&typeof s.css==='string';});if(v.cssActive)d.cssActive[l]=v.cssActive[l]||'';});
    return d;}catch(e){return blank();}}
  function save(d){try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){}apply(d);try{window.dispatchEvent(new CustomEvent('maomao-foundation'));}catch(e){}}
  function uid(p){return p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
  function db(cb){try{var r=indexedDB.open('maomaoParts',1);r.onupgradeneeded=function(){r.result.createObjectStore('imgs');};r.onsuccess=function(){cb(r.result);};r.onerror=function(){};}catch(e){}}
  function putImg(key,blob,done){db(function(d){var tx=d.transaction('imgs','readwrite');tx.objectStore('imgs').put(blob,key);tx.oncomplete=function(){done&&done();};});}
  function delImg(key){db(function(d){try{d.transaction('imgs','readwrite').objectStore('imgs').delete(key);}catch(e){}});}
  function getImg(key,cb){db(function(d){var g=d.transaction('imgs').objectStore('imgs').get(key);g.onsuccess=function(){cb(g.result||null);};g.onerror=function(){cb(null);};});}
  var urls={};
  function imgUrl(key,cb){if(!key)return cb('');if(urls[key])return cb(urls[key]);getImg(key,function(b){if(!b)return cb('');urls[key]=URL.createObjectURL(b);cb(urls[key]);});}

  /* CSS 作用域：每条选择器加层前缀，body/html/:root 改写到层根，@media 内层同样处理 */
  function scopeCss(css,scope){
    css=String(css||'').replace(/@import[^;]+;/gi,'');
    function scopeBlock(text){
      var out='',i=0;
      while(i<text.length){
        var open=text.indexOf('{',i);if(open<0){out+=text.slice(i);break;}
        var head=text.slice(i,open).trim();
        var depth=1,j=open+1;
        while(j<text.length&&depth>0){if(text[j]==='{')depth++;else if(text[j]==='}')depth--;j++;}
        var body=text.slice(open+1,j-1);
        if(/^@(media|supports)/i.test(head))out+=head+'{'+scopeBlock(body)+'}';
        else if(/^@/.test(head))out+=head+'{'+body+'}';
        else if(head){
          var sels=head.split(',').map(function(s){s=s.trim();if(!s)return s;
            if(/^(body|html|:root)([\s.#:\[]|$)/.test(s))return s.replace(/^(body|html|:root)/,scope);
            if(s.indexOf(scope)===0)return s;
            return scope+' '+s;}).filter(Boolean);
          out+=sels.join(',')+'{'+body+'}';
        }
        i=j;
      }
      return out;
    }
    return scopeBlock(css);
  }
  function styleEl(id){var el=document.getElementById(id);if(!el){el=document.createElement('style');el.id=id;(document.head||document.documentElement).appendChild(el);}return el;}
  function esc(v){return String(v||'').replace(/[<>"']/g,'');}
  function partCss(d){
    var css='',a=d.active;
    function find(p){return (d.parts[p]||[]).filter(function(s){return s.id===a[p];})[0];}
    var b=find('bubble');if(b&&b.data){var x=b.data;
      css+='body{--him-bubble:'+esc(x.him||'#f4f4f5')+';--me-bubble-color:'+esc(x.me||'#f4f4f5')+';--bubble-border:'+esc(x.border||'transparent')+'}';
      css+='.msg .bubble{border-radius:'+(+x.radius||18)+'px!important;background:'+esc(x.him||'#f4f4f5')+'!important;color:'+esc(x.text||'#222')+'}';
      css+='.msg.me .bubble{background:'+esc(x.me||'#f4f4f5')+'!important}';
      if(x.css)css+=scopeCss(x.css,'.conv');
    }
    var w=find('wallpaper');if(w&&w.data){var y=w.data;
      if(y.color)css+='body,.pages,.conv,.msgs{background-color:'+esc(y.color)+'!important}';
      if(y.css)css+=scopeCss(y.css,'body');
    }
    var dk=find('dock');if(dk&&dk.data){var z=dk.data;
      css+='.tabbar{background:'+esc(z.bg||'rgba(255,255,255,.85)')+'!important;color:'+esc(z.color||'#161616')+'!important;border-radius:'+(+z.radius||999)+'px}';
      css+='.tabbar .tab{color:'+esc(z.color||'#161616')+'}';
      if(z.css)css+=scopeCss(z.css,'body');
    }
    var ic=find('icons');if(ic&&ic.data){var q=ic.data;
      css+='.tabbar .tab svg{color:'+esc(q.color||'#161616')+';width:'+(+q.size||24)+'px;height:'+(+q.size||24)+'px}';
      if(q.css)css+=scopeCss(q.css,'body');
    }
    var af=find('avatarframe');if(af&&af.data){var f=af.data;
      css+='.ava,.he-card-ava,.chat-row .ava{border:'+(+f.width||2)+'px solid '+esc(f.color||'#ffb9d2')+'!important;border-radius:'+(+f.radius||50)+'%!important;box-shadow:0 0 0 2px '+esc(f.ring||'#fff')+'}';
      if(f.css)css+=scopeCss(f.css,'body');
    }
    var ft=find('font');if(ft&&ft.data&&ft.data.family){
      css+='body,.bubble,.composer input{font-family:"'+esc(ft.data.family)+'",-apple-system,"PingFang SC",sans-serif!important}';
    }
    return css;
  }
  function apply(d){
    d=d||load();
    styleEl('maomao-parts').textContent=partCss(d);
    LAYERS.forEach(function(l){
      var s=(d.css[l]||[]).filter(function(x){return x.id===d.cssActive[l]&&x.enabled!==false;})[0];
      styleEl('maomao-css-'+l).textContent=s?scopeCss(s.css,SCOPES[l]):'';
    });
    /* 壁纸/图标图片零件：图在 IndexedDB，取到再铺 */
    var w=(d.parts.wallpaper||[]).filter(function(s){return s.id===d.active.wallpaper;})[0];
    if(w&&w.data&&w.data.img)imgUrl(w.data.img,function(u){if(u)styleEl('maomao-wallpaper-img').textContent='body,.pages,.conv,.msgs{background-image:url("'+u+'")!important;background-size:cover!important;background-position:center!important}';});
    else styleEl('maomao-wallpaper-img').textContent='';
    var ft=(d.parts.font||[]).filter(function(s){return s.id===d.active.font;})[0];
    if(ft&&ft.data&&ft.data.img&&ft.data.family)getImg(ft.data.img,function(b){if(!b)return;b.arrayBuffer().then(function(buf){return new FontFace(ft.data.family,buf).load();}).then(function(face){document.fonts.add(face);}).catch(function(){});});
  }
  var DEST={
    whole:{label:'整套主题',hint:'聊天室整套换（Kakao 作者文件）',ext:['apk','ktheme','zip']},
    bubble:{label:'气泡',hint:'只换对话气泡',ext:['css','txt','png','jpg','jpeg','webp']},
    wallpaper:{label:'壁纸',hint:'只换背景壁纸',ext:['png','jpg','jpeg','webp','css','txt']},
    icons:{label:'图标',hint:'只换底栏图标样子',ext:['png','jpg','jpeg','webp','css','txt']},
    dock:{label:'底栏',hint:'只换底栏',ext:['css','txt','png','jpg','jpeg','webp']},
    avatarframe:{label:'头像框',hint:'只换头像外面的框',ext:['css','txt','png','jpg','jpeg','webp']},
    font:{label:'字体',hint:'只换字体',ext:['ttf','otf','woff','woff2','zip']},
    'css-global':{label:'全局 CSS',hint:'整台小手机都生效',ext:['css','txt']},
    'css-home':{label:'聊天主页 CSS',hint:'只在聊天主页五页生效',ext:['css','txt']},
    'css-session':{label:'聊天室 CSS',hint:'只在对话页生效',ext:['css','txt']}
  };
  function checkFile(dest,file){
    var d=DEST[dest];if(!d)return '不知道要装到哪里';
    var ext=(file.name.split('.').pop()||'').toLowerCase();
    if(d.ext.indexOf(ext)<0)return '这个文件装不到「'+d.label+'」，它只收 '+d.ext.map(function(e){return '.'+e;}).join(' / ');
    return '';
  }
  window.MaomaoFoundation={
    PARTS:PARTS,LAYERS:LAYERS,DEST:DEST,load:load,save:save,apply:apply,scopeCss:scopeCss,checkFile:checkFile,
    putImg:putImg,delImg:delImg,imgUrl:imgUrl,uid:uid,
    addPart:function(kind,name,data){var d=load();var s={id:uid(kind),name:name||'未命名',kind:kind,data:data||{},createdAt:Date.now()};d.parts[kind].push(s);d.active[kind]=s.id;save(d);return s;},
    applyPart:function(kind,id){var d=load();d.active[kind]=id||'';save(d);},
    renamePart:function(kind,id,name){var d=load();d.parts[kind].forEach(function(s){if(s.id===id)s.name=name;});save(d);},
    deletePart:function(kind,id){var d=load();var s=d.parts[kind].filter(function(x){return x.id===id;})[0];if(s&&s.data&&s.data.img)delImg(s.data.img);d.parts[kind]=d.parts[kind].filter(function(x){return x.id!==id;});if(d.active[kind]===id)d.active[kind]='';save(d);},
    addCss:function(layer,name,css){var d=load();var s={id:uid('css'),name:name||'未命名 CSS',css:css||'',enabled:true,createdAt:Date.now()};d.css[layer].push(s);d.cssActive[layer]=s.id;save(d);return s;},
    applyCss:function(layer,id){var d=load();d.cssActive[layer]=id||'';save(d);},
    toggleCss:function(layer,id){var d=load();d.css[layer].forEach(function(s){if(s.id===id)s.enabled=s.enabled===false?true:false;});save(d);},
    deleteCss:function(layer,id){var d=load();d.css[layer]=d.css[layer].filter(function(x){return x.id!==id;});if(d.cssActive[layer]===id)d.cssActive[layer]='';save(d);},
    resetAll:function(){var d=load();PARTS.forEach(function(p){d.active[p]='';});LAYERS.forEach(function(l){d.cssActive[l]='';});save(d);}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){apply();});else apply();
  window.addEventListener('storage',function(e){if(e.key===KEY)apply();});
})();

/* Float 默认地基别名层：咱家 DOM 挂上 Float 默认结构类名/变量，
   Float 的 CSS 主题贴上直接生效，不逐套映射。功能数据不动。 */
(function(){
  'use strict';
  var vars=':root{--c-accent:#161616;--c-border:#e8e8ea;--c-border-sub:#f0f0f0;--c-bubble-other:#f4f4f5;--c-bubble-self:#f4f4f5;--c-card:#ffffff;--c-card-border:#eeeeee;--c-danger:#d33;--c-fill:#f2f2f4;--c-glass:rgba(255,255,255,.72);--c-glass-border:rgba(0,0,0,.12);--c-glass-elevated:rgba(255,255,255,.9);--c-header-bg:#ffffff;--c-icon:#8a8a8a;--c-icon-active:#161616;--c-input:#f7f7f8;--c-input-border:#e8e8ea;--c-link:#1d9bf0;--c-page-body-bg:#ffffff;--c-panel:#ffffff;--c-panel-border:#eeeeee;--c-success:#00ba7c;--c-text:#161616;--c-text-hint:#a9a9a9;--c-text-sub:#8e8e93;--c-text-title:#161616;--app-text-scale:1}'
    +'.ts-10{font-size:10px}.ts-11{font-size:11px}.ts-12{font-size:12px}.ts-13{font-size:13px}.ts-14{font-size:14px}.ts-15{font-size:15px}.ts-16{font-size:16px}.ts-18{font-size:18px}.ts-20{font-size:20px}.ts-24{font-size:24px}.ts-28{font-size:28px}.ts-32{font-size:32px}.ts-36{font-size:36px}.ts-48{font-size:48px}.px-5{padding-left:20px;padding-right:20px}.flex-1{flex:1;min-width:0}';
  var st=document.createElement('style');st.id='maomao-float-base';st.textContent=vars;(document.head||document.documentElement).appendChild(st);
  function add(el,cls){if(el&&el.classList)cls.split(' ').forEach(function(c){el.classList.add(c);});}
  function decorate(root){
    root=root||document;
    var phone=document.querySelector('.phone')||document.body;
    add(phone,'chat-app');
    var conv=document.querySelector('.conv');
    if(conv&&conv.classList.contains('on'))phone.setAttribute('data-room-active','');else phone.removeAttribute('data-room-active');
    document.querySelectorAll('.pages').forEach(function(p){add(p,'page-shell page-body');});
    document.querySelectorAll('.topbar.plain').forEach(function(h){add(h,'page-header');
      var t=h.querySelector('.title');add(t,'page-title');
      var side=h.querySelector('.side');add(side,'page-header-right');
    });
    document.querySelectorAll('.chat-search-bar').forEach(function(b){var i=b.querySelector('input');if(i&&!i.dataset.floatPh){i.dataset.floatPh=i.placeholder;i.placeholder='Search chats...';}});
    document.querySelectorAll('.chat-groups').forEach(function(g){add(g,'chat-list-tabs');g.querySelectorAll('button').forEach(function(b){add(b,'chat-list-tab');if(b.classList.contains('on'))add(b,'active');else b.classList.remove('active');});});
    document.querySelectorAll('.chat-row').forEach(function(r){add(r,'minimal-list-item');
      add(r.querySelector('.ava'),'minimal-avatar-wrapper chat-contact-avatar');
      add(r.querySelector('.name'),'ts-16');add(r.querySelector('.prev'),'ts-13');add(r.querySelector('.time'),'ts-12');
      var main=r.querySelector('.row-main')||r.children[1];add(main,'flex-1');
    });
    document.querySelectorAll('.list-card').forEach(function(c){add(c,'px-5');});
    var tabbar=document.querySelector('.tabbar');add(tabbar,'chat-tab-bar chat-bottom-glass-bar');
    document.querySelectorAll('.tabbar .tab').forEach(function(t){add(t,'chat-tab');if(t.classList.contains('on'))add(t,'chat-tab-active');else t.classList.remove('chat-tab-active');});
    if(conv){add(conv,'chat-room-wrapper');
      add(conv.querySelector('.msgs'),'chat-scroll-anchored page-body');
      conv.querySelectorAll('.msg').forEach(function(m){add(m,'chat-msg-wrapper');
        add(m.querySelector('.ava'),'chat-msg-avatar');
        var b=m.querySelector('.bubble');add(b,m.classList.contains('me')?'chat-bubble-role-user':'chat-bubble-role-assistant');
        var main=m.querySelector('.msg-main');add(main,'chat-msg-content-wrap');
      });
      add(conv.querySelector('.inputbar'),'chat-input-bar');
      var inp=conv.querySelector('.composer input');add(inp,'chat-input-textarea');
      var comp=conv.querySelector('.composer');add(comp,'chat-input-actions');
      var send=conv.querySelector('.send-btn');if(send)send.setAttribute('aria-label','发送');
    }
  }
  function run(){decorate();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;decorate();});})
    .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
})();
