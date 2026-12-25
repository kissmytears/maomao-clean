/* 小猫屋地基：一套主题包（学 Float 一套主题里上传 CSS/JS，自己写的）
   - 一套主题 = 一个条目，里面装多份 CSS 和 JS，应用整套生效、停用整套撤下
   - 主题包 CSS 只罩聊天室（.phone：列表五页+对话页），桌面/设置/美化工坊不受影响
   - 黑白仿X / Kakao 骨架仍在 PREFS；零件方案和旧 CSS 三层保留为次级/高级，不再引导贴全局
   数据：清单存 localStorage，CSS/JS/图片本体存 IndexedDB，只在这台手机。 */
(function(){
  'use strict';
  var KEY='maomaoChat:foundation-v1';
  var PARTS=['bubble','wallpaper','icons','dock','avatarframe','font'];
  var LAYERS=['global','home','session'];
  var SCOPES={global:'body',home:'.pages',session:'.conv'};
  var CHAT_SCOPE='.phone';
  function blank(){var d={parts:{},active:{},css:{},cssActive:{},themes:[],activeTheme:'',activeBuiltin:[],migratedPack:false,defaultReset20261225:false};PARTS.forEach(function(p){d.parts[p]=[];d.active[p]='';});LAYERS.forEach(function(l){d.css[l]=[];d.cssActive[l]='';});return d;}
  function load(){try{var v=JSON.parse(localStorage.getItem(KEY)||'null');if(!v||typeof v!=='object')return blank();var d=blank();
    PARTS.forEach(function(p){if(Array.isArray(v.parts&&v.parts[p]))d.parts[p]=v.parts[p].filter(function(s){return s&&s.id&&s.name;});if(v.active)d.active[p]=v.active[p]||'';});
    LAYERS.forEach(function(l){if(Array.isArray(v.css&&v.css[l]))d.css[l]=v.css[l].filter(function(s){return s&&s.id&&typeof s.css==='string';});if(v.cssActive)d.cssActive[l]=v.cssActive[l]||'';});
    if(Array.isArray(v.themes))d.themes=v.themes.filter(function(t){return t&&t.id&&t.name;}).map(function(t){t.files=Array.isArray(t.files)?t.files.filter(function(f){return f&&f.id&&f.name&&(f.kind==='css'||f.kind==='js');}):[];return t;});
    d.activeTheme=v.activeTheme||'';d.activeBuiltin=Array.isArray(v.activeBuiltin)?v.activeBuiltin.filter(function(x){return typeof x==='string';}):[];d.migratedPack=!!v.migratedPack;d.defaultReset20261225=!!v.defaultReset20261225;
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
    /* 先剥注释（尊重字符串），注释里的撇号/花括号不能弄坏解析；许可证注释随原文件保留在方案数据里 */
    css=(function(str){var out='',q=null;for(var i=0;i<str.length;i++){var c=str[i];
      if(q){out+=c;if(c==='\\')out+=str[++i]||'';else if(c===q)q=null;continue;}
      if(c==='"'||c==="'"){q=c;out+=c;continue;}
      if(c==='/'&&str[i+1]==='*'){var e=str.indexOf('*/',i+2);i=e<0?str.length:e+1;continue;}
      out+=c;}return out;})(css);
    function splitTop(str,sep){
      var out=[],depth=0,q=null,cur='';
      for(var i=0;i<str.length;i++){var c=str[i];
        if(q){cur+=c;if(c==='\\')cur+=str[++i]||'';else if(c===q)q=null;continue;}
        if(c==='"'||c==="'"){q=c;cur+=c;continue;}
        if(c==='('||c==='[')depth++;if(c===')'||c===']')depth--;
        if(c===sep&&depth===0){out.push(cur);cur='';}else cur+=c;}
      if(cur)out.push(cur);return out;
    }
    function scopeSel(sel){
      sel=sel.trim();if(!sel)return sel;
      var out;
      if(/^(body|html|:root)([\s.#:\[]|$)/.test(sel))out=sel.replace(/^(body|html|:root)/,scope);
      else if(sel.indexOf(scope)===0)out=sel;
      else out=scope+' '+sel;
      /* Float 的 .chat-app 在咱家就是聊天室框 .phone 本身，不能写成后代 */
      if(scope==='.phone')out=out.replace(/(\.phone(?::[a-z-]+\((?:[^()]|\([^()]*\))*\))*)\s+\.chat-app(?=[\s.#:\[>+~]|$)/g,'$1.chat-app');
      return out;
    }
    function walk(str){
      var out='',i=0;
      while(i<str.length){
        var start=i,depth=0,q=null;
        while(i<str.length){var c=str[i];
          if(q){if(c==='\\')i++;else if(c===q)q=null;i++;continue;}
          if(c==='"'||c==="'"){q=c;i++;continue;}
          if(c==='/'&&str[i+1]==='*'){var e=str.indexOf('*/',i+2);i=e<0?str.length:e+2;continue;}
          if(c==='('||c==='[')depth++;if(c===')'||c===']')depth--;
          if(depth===0&&(c==='{'||c===';'))break;
          i++;}
        var prelude=str.slice(start,i).trim();
        if(i>=str.length){out+=prelude;break;}
        if(str[i]===';'){out+=prelude+';';i++;continue;}
        var bstart=++i,bdepth=1;q=null;
        while(i<str.length&&bdepth>0){var c2=str[i];
          if(q){if(c2==='\\')i++;else if(c2===q)q=null;i++;continue;}
          if(c2==='"'||c2==="'"){q=c2;i++;continue;}
          if(c2==='/'&&str[i+1]==='*'){var e2=str.indexOf('*/',i+2);i=e2<0?str.length:e2+2;continue;}
          if(c2==='{')bdepth++;if(c2==='}'){bdepth--;if(!bdepth)break;}
          i++;}
        var body=str.slice(bstart,i);i++;
        if(/^@(media|supports|layer|container)/i.test(prelude))out+=prelude+'{'+walk(body)+'}';
        else if(/^@/.test(prelude))out+=prelude+'{'+body+'}';
        else if(prelude)out+=splitTop(prelude,',').map(scopeSel).join(',')+'{'+body+'}';
      }
      return out;
    }
    return walk(css);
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
    applyThemePack(d);
    applyBuiltin(d);
    /* 壁纸/图标图片零件：图在 IndexedDB，取到再铺 */
    var w=(d.parts.wallpaper||[]).filter(function(s){return s.id===d.active.wallpaper;})[0];
    if(w&&w.data&&w.data.img)imgUrl(w.data.img,function(u){if(u)styleEl('maomao-wallpaper-img').textContent='body,.pages,.conv,.msgs{background-image:url("'+u+'")!important;background-size:cover!important;background-position:center!important}';});
    else styleEl('maomao-wallpaper-img').textContent='';
    var ft=(d.parts.font||[]).filter(function(s){return s.id===d.active.font;})[0];
    if(ft&&ft.data&&ft.data.img&&ft.data.family)getImg(ft.data.img,function(b){if(!b)return;b.arrayBuffer().then(function(buf){return new FontFace(ft.data.family,buf).load();}).then(function(face){document.fonts.add(face);}).catch(function(){});});
  }

  /* 一套主题包：CSS 本体在 IndexedDB（themefile:<id>），JS 走插件库并标 themeId */
  var packCache={},packSeq=0;
  function themeById(d,id){return (d.themes||[]).filter(function(t){return t.id===id;})[0]||null;}

  /* 内置皮肤已撤下入口、默认不穿（用户令撤掉）：文件和数据保留在仓库/手机里，以后她要再放出来。
     Strawberry Guestbook / Soft Blank 注册表留着供恢复，applyBuiltin 不再穿、插件停用。 */
  var BUILTIN=[
    {id:'strawberry-guestbook',name:'Strawberry Guestbook',sub:'内置 · 聊天室列表',tile:'莓',scope:'.pages',
     css:['assets/builtin/strawberry-list.css'],js:[]},
    {id:'soft-blank',name:'Soft Blank',sub:'内置 · 对话页 · 含插件',tile:'软',scope:'.conv',
     css:['assets/builtin/soft-blank.css'],
     js:[{id:'softblank-bubble-suite',name:'Soft Blank · 聊天室气泡板块',author:'山羊',src:'assets/builtin/soft-blank-bubble.js'},
         {id:'a2-header-card',name:'Soft Blank・标题栏',author:'山羊',src:'assets/builtin/soft-blank-header.js'},
         {id:'softblank-input-suite',name:'Soft Blank · 聊天室输入栏板块',author:'山羊',src:'assets/builtin/soft-blank-input.js'}]}
  ];
  function assetBase(){
    var sc=document.querySelector('script[src*="assets/foundation.js"]');
    if(sc){var src=sc.getAttribute('src')||'';return src.replace(/assets\/foundation\.js.*$/,'');}
    return '';
  }
  var builtinCache={};
  function applyBuiltin(d){
    BUILTIN.forEach(function(b){
      var el=styleEl('maomao-builtin-'+b.id);
      var on=false; /* 皮肤已撤：永不穿 */
      if(!on||!document.querySelector(b.scope)){el.textContent='';return;}
      var texts=new Array(b.css.length),left=b.css.length;
      b.css.forEach(function(path,i){
        if(builtinCache[path]!=null){texts[i]=builtinCache[path];if(--left===0)el.textContent=texts.map(function(c){return scopeCss(c,b.scope);}).join('\n');return;}
        fetch(assetBase()+path).then(function(r){return r.text();}).then(function(txt){
          builtinCache[path]=txt;texts[i]=txt;
          if(--left===0&&(load().activeBuiltin||[]).indexOf(b.id)>=0)
            el.textContent=texts.map(function(c){return scopeCss(c,b.scope);}).join('\n');
        }).catch(function(){texts[i]='';if(--left===0)el.textContent='';});
      });
    });
  }
  function syncBuiltinPlugins(d){
    try{
      var list=JSON.parse(localStorage.getItem('maomaoChat:plugins-v1')||'[]');
      BUILTIN.forEach(function(b){
        var on=false; /* 皮肤已撤：插件停用 */
        (b.js||[]).forEach(function(j){
          var ex=list.filter(function(p){return p.id===j.id;})[0];
          if(ex){ex.builtinSrc=j.src;ex.themeId='builtin:'+b.id;ex.enabled=on;}
          else list.push({id:j.id,name:j.name,author:j.author||'',version:'',description:'',settings:[],enabled:on,themeId:'builtin:'+b.id,builtinSrc:j.src});
        });
      });
      localStorage.setItem('maomaoChat:plugins-v1',JSON.stringify(list));
      /* 标题栏插件默认勾上主聊天室，穿上就出现，不用她再去设置里勾 */
      var tk='maomaoChat:plugin:a2-header-card:a2_hdr_targets';
      if((d.activeBuiltin||[]).indexOf('soft-blank')>=0&&!localStorage.getItem(tk))
        localStorage.setItem(tk,JSON.stringify(['main']));
    }catch(e){}
  }
  function applyThemePack(d){
    var seq=++packSeq;
    var t=themeById(d,d.activeTheme);
    var el=styleEl('maomao-theme-pack');
    if(!document.querySelector('.phone')){el.textContent='';return;}
    if(!t){el.textContent='';return;}
    var cssFiles=t.files.filter(function(f){return f.kind==='css';});
    if(!cssFiles.length){el.textContent='';return;}
    var texts=new Array(cssFiles.length),left=cssFiles.length;
    cssFiles.forEach(function(f,i){
      if(packCache[f.id]!=null){texts[i]=packCache[f.id];if(--left===0&&seq===packSeq)el.textContent=texts.map(function(c){return scopeCss(c,CHAT_SCOPE);}).join('\n');return;}
      getImg('themefile:'+f.id,function(b){
        if(!b){texts[i]='';}
        else if(typeof b==='string'){texts[i]=b;packCache[f.id]=b;}
        else{b.text().then(function(txt){texts[i]=txt;packCache[f.id]=txt;if(--left===0&&seq===packSeq)el.textContent=texts.map(function(c){return scopeCss(c,CHAT_SCOPE);}).join('\n');});return;}
        if(--left===0&&seq===packSeq)el.textContent=texts.map(function(c){return scopeCss(c,CHAT_SCOPE);}).join('\n');
      });
    });
  }
  function syncThemePlugins(activeId){
    /* 插件库在下方运行时里；这里只改启用标记，运行时读标记决定跑不跑 */
    try{
      var list=JSON.parse(localStorage.getItem('maomaoChat:plugins-v1')||'[]'),changed=false;
      list.forEach(function(pl){if(pl.themeId){var on=pl.themeId===activeId;if(pl.enabled!==on){pl.enabled=on;changed=true;}}});
      if(changed)localStorage.setItem('maomaoChat:plugins-v1',JSON.stringify(list));
    }catch(e){}
  }
  var DEST={
    whole:{label:'整套主题',hint:'聊天室整套换（Kakao 作者文件）',ext:['apk','ktheme','zip']},
    bubble:{label:'气泡',hint:'只换对话气泡',ext:['css','txt','png','jpg','jpeg','webp']},
    wallpaper:{label:'壁纸',hint:'只换背景壁纸',ext:['png','jpg','jpeg','webp','css','txt']},
    icons:{label:'图标',hint:'只换底栏图标样子',ext:['png','jpg','jpeg','webp','css','txt']},
    dock:{label:'底栏',hint:'只换底栏',ext:['css','txt','png','jpg','jpeg','webp']},
    avatarframe:{label:'头像框',hint:'只换头像外面的框',ext:['css','txt','png','jpg','jpeg','webp']},
    font:{label:'字体',hint:'只换字体',ext:['ttf','otf','woff','woff2','zip']},
    'css-global':{label:'高级 · 整个 app',hint:'整个 app 都生效，一般不要贴这里',ext:['css','txt']},
    'css-home':{label:'高级 · 聊天主页',hint:'只在聊天主页五页生效',ext:['css','txt']},
    'css-session':{label:'高级 · 对话页',hint:'只在对话页生效',ext:['css','txt']}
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

    builtinThemes:function(){return [];}, /* 皮肤入口已撤，注册表保留供以后恢复 */
    activeBuiltin:function(){return load().activeBuiltin||[];},
    toggleBuiltin:function(){return [];}, /* 皮肤已撤，不能再穿 */
    themes:function(){return load().themes;},
    activeTheme:function(){return load().activeTheme;},
    createTheme:function(name){var d=load();var t={id:uid('theme'),name:name||'我的主题',author:'',files:[],createdAt:Date.now()};d.themes.push(t);save(d);return t;},
    renameTheme:function(id,name){var d=load();var t=themeById(d,id);if(t&&name)t.name=name;save(d);},
    applyTheme:function(id){var d=load();d.activeTheme=id||'';syncThemePlugins(d.activeTheme);save(d);
      if(window.MaomaoFoundation.plugins&&window.MaomaoFoundation.plugins.runEnabled)window.MaomaoFoundation.plugins.runEnabled();},
    deleteTheme:function(id){var d=load();var t=themeById(d,id);
      if(t)t.files.forEach(function(f){if(f.kind==='css'){delImg('themefile:'+f.id);delete packCache[f.id];}
        if(f.kind==='js'&&f.pluginId&&window.MaomaoFoundation.plugins)window.MaomaoFoundation.plugins.remove(f.pluginId);});
      d.themes=d.themes.filter(function(x){return x.id!==id;});
      if(d.activeTheme===id){d.activeTheme='';syncThemePlugins('');}
      save(d);},
    addThemeFiles:function(themeId,files,done){
      var d=load(),t=themeById(d,themeId);if(!t){done&&done('找不到这套主题');return;}
      var list=Array.prototype.slice.call(files||[]),errs=[],left=list.length;
      if(!left){done&&done('没选文件');return;}
      function fin(){if(--left>0)return;var d2=load(),t2=themeById(d2,themeId);
        if(t2){var have={};t2.files.forEach(function(f){have[f.id]=1;});
          t.files.forEach(function(f){if(!have[f.id])t2.files.push(f);});
          save(d2);}
        done&&done(errs.length?errs.join('；'):'');}
      list.forEach(function(file){
        var ext=(file.name.split('.').pop()||'').toLowerCase();
        if(ext==='css'||ext==='txt'){
          file.text().then(function(txt){
            var fid=uid('tfile');packCache[fid]=txt;
            putImg('themefile:'+fid,new Blob([txt],{type:'text/css'}),function(){
              t.files.push({id:fid,name:file.name,kind:'css'});fin();});
          }).catch(function(){errs.push(file.name+' 读不了');fin();});
        }else if(ext==='js'){
          if(!window.MaomaoFoundation.plugins){errs.push(file.name+' 插件运行时没就绪');fin();return;}
          window.MaomaoFoundation.plugins.install(file,function(man,err){
            if(man){t.files.push({id:uid('tfile'),name:file.name,kind:'js',pluginId:man.id,pluginName:man.name||file.name});
              if(man.author&&!t.author)t.author=man.author;
              syncThemePlugins(load().activeTheme);}
            else errs.push(file.name+' 装不上，文件可能不对');
            fin();
          },themeId);
        }else{errs.push(file.name+' 不是 CSS/JS，一套主题里只装这两样');fin();}
      });
    },
    removeThemeFile:function(themeId,fileId){var d=load(),t=themeById(d,themeId);if(!t)return;
      var f=t.files.filter(function(x){return x.id===fileId;})[0];
      if(f&&f.kind==='css'){delImg('themefile:'+f.id);delete packCache[f.id];}
      if(f&&f.kind==='js'&&f.pluginId&&window.MaomaoFoundation.plugins)window.MaomaoFoundation.plugins.remove(f.pluginId);
      t.files=t.files.filter(function(x){return x.id!==fileId;});save(d);},
    resetAll:function(){var d=load();PARTS.forEach(function(p){d.active[p]='';});LAYERS.forEach(function(l){d.cssActive[l]='';});d.activeTheme='';d.activeBuiltin=[];syncThemePlugins('');syncBuiltinPlugins(d);save(d);}
  };
  function migratePack(){
    var d=load();if(d.migratedPack)return;
    var cssSchemes=[];LAYERS.forEach(function(l){(d.css[l]||[]).forEach(function(s){cssSchemes.push({layer:l,scheme:s,wasActive:d.cssActive[l]===s.id&&s.enabled!==false});});});
    var plugins=[];try{plugins=JSON.parse(localStorage.getItem('maomaoChat:plugins-v1')||'[]');}catch(e){}
    d.migratedPack=true;
    if(!cssSchemes.length&&!plugins.length){save(d);return;}
    var t={id:uid('theme'),name:'我之前贴的主题',author:'',files:[],createdAt:Date.now()};
    var anyActive=false,left=cssSchemes.length;
    cssSchemes.forEach(function(item){
      if(item.wasActive)anyActive=true;
      var fid=uid('tfile');packCache[fid]=item.scheme.css;
      t.files.push({id:fid,name:(item.scheme.name||'主题')+'.css',kind:'css'});
      putImg('themefile:'+fid,new Blob([item.scheme.css],{type:'text/css'}),function(){if(--left===0)apply();});
    });
    plugins.forEach(function(pl){pl.themeId=t.id;if(pl.enabled!==false)anyActive=true;
      t.files.push({id:uid('tfile'),name:(pl.name||pl.id)+'.js',kind:'js',pluginId:pl.id,pluginName:pl.name||pl.id});
      if(pl.author&&!t.author)t.author=pl.author;});
    try{localStorage.setItem('maomaoChat:plugins-v1',JSON.stringify(plugins));}catch(e){}
    d.themes.push(t);
    if(anyActive)d.activeTheme=t.id;
    LAYERS.forEach(function(l){d.cssActive[l]='';}); /* 旧三层数据保留在高级里，不再双份生效 */
    syncThemePlugins(d.activeTheme);
    save(d);
  }
  /* 换回默认皮肤黑白仿X（用户 2026-12-25 令）：一次性清掉全部已穿状态——
     内置皮肤、自定义主题包、三层 CSS、零件、Kakao 穿着、插件启用，全部脱下回默认；
     数据文件全保留不删，只是都不穿。标记后不再清她以后新穿的。 */
  (function(){
    var d=load();
    if(!d.defaultReset20261225){
      PARTS.forEach(function(p){d.active[p]='';});
      LAYERS.forEach(function(l){d.cssActive[l]='';});
      d.activeTheme='';d.activeBuiltin=[];d.migratedPack=true;d.defaultReset20261225=true;
      try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){}
      try{var pl=JSON.parse(localStorage.getItem('maomaoChat:plugins-v1')||'[]');
        pl.forEach(function(x){x.enabled=false;});
        localStorage.setItem('maomaoChat:plugins-v1',JSON.stringify(pl));}catch(e){}
      try{var pr=JSON.parse(localStorage.getItem('maomaoChat:prefs')||'{}');
        pr.convTheme='bwx';pr.onlineTheme='white';pr.momentsTheme='white';pr.contactTheme='white';
        pr.meTheme='white';pr.dockTheme='white';pr.chatBg='white';
        pr.bubble='#f4f4f5';pr.meBubble='#f4f4f5';pr.bubbleBorder='transparent';
        localStorage.setItem('maomaoChat:prefs',JSON.stringify(pr));}catch(e){}
    }
    syncBuiltinPlugins(d);
  })();
  migratePack();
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
    document.querySelectorAll('.chat-search-bar').forEach(function(b){var i=b.querySelector('input');if(i){if(!i.dataset.floatPh)i.dataset.floatPh=i.placeholder;i.placeholder=(document.body&&document.body.dataset.skin==='default')?'搜索':'Search chats...';}});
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
        var b=m.querySelector('.bubble');var me=m.classList.contains('me');add(b,me?'chat-bubble-role-user':'chat-bubble-role-assistant');if(b)b.setAttribute('data-ui',me?'bubble-user':'bubble-bot');m.setAttribute('data-role',me?'user':'assistant');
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

/* Float 插件运行时：ctx API（storage/settings/timers/hooks/ui/data），
   插件文件存 IndexedDB，启用后以 ES module 加载。许可证声明随文件保留。 */
(function(){
  'use strict';
  var F=window.MaomaoFoundation;if(!F)return;
  var PKEY='maomaoChat:plugins-v1';
  function loadP(){try{return JSON.parse(localStorage.getItem(PKEY)||'[]');}catch(e){return[];}}
  function saveP(v){try{localStorage.setItem(PKEY,JSON.stringify(v));}catch(e){}}
  var hooks={},slots={};
  function emit(ev){(hooks[ev]||[]).forEach(function(cb){try{cb();}catch(e){}});}
  function makeCtx(plugin){
    var sid=plugin.id;
    function skey(k){return 'maomaoChat:plugin:'+sid+':'+k;}
    var settings={};
    (plugin.manifest.settings||[]).forEach(function(s){settings[s.key]=s.default;});
    try{Object.assign(settings,JSON.parse(localStorage.getItem(skey('__settings'))||'{}'));}catch(e){}
    var changeCbs=[];
    return {
      manifest:plugin.manifest,
      system:{
        storage:{
          get:function(k){try{var v=localStorage.getItem(skey(k));return v?JSON.parse(v):undefined;}catch(e){return undefined;}},
          set:function(k,v){try{localStorage.setItem(skey(k),JSON.stringify(v));}catch(e){}},
          remove:function(k){try{localStorage.removeItem(skey(k));}catch(e){}}
        },
        settings:{
          get:function(k){return settings[k];},
          set:function(k,v){settings[k]=v;try{localStorage.setItem(skey('__settings'),JSON.stringify(settings));}catch(e){}changeCbs.forEach(function(cb){try{cb(k,v);}catch(e){}});},
          onChange:function(cb){changeCbs.push(cb);}
        },
        timers:{setTimeout:function(fn,ms){return setTimeout(fn,ms);},clearTimeout:function(id){clearTimeout(id);},setInterval:function(fn,ms){return setInterval(fn,ms);},clearInterval:function(id){clearInterval(id);}}
      },
      hooks:{on:function(ev,cb){(hooks[ev]=hooks[ev]||[]).push(cb);}},
      ui:{
        slot:function(name,render){(slots[name]=slots[name]||[]).push({plugin:plugin,render:render});},
        toast:function(msg){var t=document.getElementById('toast');if(t){t.textContent=msg;t.classList.add('on');setTimeout(function(){t.classList.remove('on');},1800);}}
      },
      data:{
        sessions:{list:function(){return [{id:'main',contactId:'he',characterId:'he',title:'哥哥',name:'哥哥'}];}},
        characters:{get:function(id){return {id:id||'he',name:'哥哥',avatar:'../avatars/he-avatar.svg'};}},
        messages:{list:function(){return Array.prototype.map.call(document.querySelectorAll('.conv .msg'),function(m,i){
          var t=m.querySelector('.msg-time,.k-time');var b=m.querySelector('.bubble');
          return {id:'m'+i,role:m.classList.contains('me')?'user':'assistant',content:b?b.textContent:'',createdAt:Date.now(),time:t?t.textContent:''};
        });}}
      }
    };
  }
  var running={};
  function runPlugin(plugin){
    if(running[plugin.id])return;running[plugin.id]=true;
    if(plugin.builtinSrc){
      var sc=document.querySelector('script[src*="assets/foundation.js"]');
      var base=sc?(sc.getAttribute('src')||'').replace(/assets\/foundation\.js.*$/,''):'';
      import(new URL(base+plugin.builtinSrc,location.href).href).then(function(mod){
        var def=mod.default||mod;
        if(def&&typeof def.setup==='function')def.setup(makeCtx(plugin));
        emit('app.ready');emit('session.opened');
      }).catch(function(e){running[plugin.id]=false;console.warn('builtin plugin load failed',plugin.id,e);});
      return;
    }
    F.imgUrl('plugin:'+plugin.id,function(u){
      if(!u){running[plugin.id]=false;return;}
      import(u).then(function(mod){
        var def=mod.default||mod;
        if(def&&typeof def.setup==='function')def.setup(makeCtx(plugin));
        emit('app.ready');emit('session.opened');
      }).catch(function(e){console.warn('plugin load failed',plugin.id,e);});
    });
  }
  function runEnabled(){loadP().filter(function(p){return p.enabled!==false;}).forEach(runPlugin);}
  F.plugins={
    list:loadP,
    install:function(file,done,themeId){
      file.text().then(function(txt){
        var blob=new Blob([txt],{type:'text/javascript'});var url=URL.createObjectURL(blob);
        import(url).then(function(mod){
          var def=mod.default||mod;var man=def.manifest||{id:F.uid('plugin'),name:file.name};
          F.putImg('plugin:'+man.id,blob,function(){
            var list=loadP().filter(function(p){return p.id!==man.id;});
            list.push({id:man.id,name:man.name||file.name,author:man.author||'',version:man.version||'',description:man.description||'',settings:man.settings||[],enabled:themeId?(window.MaomaoFoundation.activeTheme()===themeId):true,themeId:themeId||''});
            saveP(list);emit('plugins.changed');done&&done(man);
          });
        }).catch(function(e){done&&done(null,e);});
      });
    },
    setEnabled:function(id,on){var list=loadP();list.forEach(function(p){if(p.id===id)p.enabled=!!on;});saveP(list);if(on)runEnabled();emit('plugins.changed');},
    remove:function(id){saveP(loadP().filter(function(p){return p.id!==id;}));F.delImg('plugin:'+id);emit('plugins.changed');},
    slots:slots,emit:emit,runEnabled:runEnabled
  };
  /* session / header 钩子：conv 挂 session-main，phone 挂 chat-room-layer，
     对话顶栏进 conv 成 :scope > .page-header，列表时回原位 */
  function hookDom(){
    var phone=document.querySelector('.phone');if(phone)phone.classList.add('chat-room-layer');
    var conv=document.querySelector('.conv');var top=document.getElementById('topbar');
    if(conv){conv.classList.add('session-main');
      if(top&&conv.classList.contains('on')&&top.parentNode!==conv){top.classList.add('page-header');conv.insertBefore(top,conv.firstChild);}
      if(top&&!conv.classList.contains('on')&&top.parentNode===conv){var main=document.querySelector('main.pages,main');if(main)main.parentNode.insertBefore(top,main);}
    }
  }
  var pend=false;
  new MutationObserver(function(){if(pend)return;pend=true;requestAnimationFrame(function(){pend=false;hookDom();});})
    .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  function maybeRun(){hookDom();
    /* 插件只在聊天室和美化工坊设置页跑，桌面/设置不受主题影响 */
    if(document.querySelector('.conv')||document.getElementById('app'))runEnabled();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',maybeRun);
  else maybeRun();
})();
