/* 个人空间 / 聊天室共用横幅背景图：自定义导入 + 裁剪。
   裁剪结果只存这台手机的 IndexedDB（不上传、不进仓库），
   Chat 页与名片个人空间顶部共用同一张。 */
(function () {
  'use strict';
  var DB = 'maomao-assets', STORE = 'kv', KEY = 'profile-banner';
  var LS_KEY = 'maomao.profileBanner.v1';
  var current = null; /* dataURL or null=默认图 */

  /* ---------- 存储：IndexedDB 优先，localStorage 兜底 ---------- */
  function idb(mode, fn) {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error('no idb'));
      var req = indexedDB.open(DB, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onerror = function () { reject(req.error); };
      req.onsuccess = function () {
        var db = req.result;
        var tx = db.transaction(STORE, mode);
        var out;
        try { out = fn(tx.objectStore(STORE)); } catch (e) { db.close(); return reject(e); }
        tx.oncomplete = function () { db.close(); resolve(out && out.result); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      };
    });
  }
  function loadSaved() {
    return idb('readonly', function (s) { return s.get(KEY); })
      .then(function (v) { return v || null; })
      .catch(function () {
        try { return localStorage.getItem(LS_KEY); } catch (e) { return null; }
      });
  }
  function save(dataUrl) {
    return idb('readwrite', function (s) { s.put(dataUrl, KEY); })
      .catch(function () { localStorage.setItem(LS_KEY, dataUrl); });
  }
  function clearSaved() {
    return idb('readwrite', function (s) { s.delete(KEY); })
      .catch(function () {})
      .then(function () { try { localStorage.removeItem(LS_KEY); } catch (e) {} });
  }

  /* ---------- 应用到页面横幅 ---------- */
  function banners() {
    return document.querySelectorAll('.he-card-banner, .banner');
  }
  function apply() {
    banners().forEach(function (el) {
      if (current) {
        el.style.backgroundImage = 'url("' + current + '")';
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        el.style.backgroundRepeat = 'no-repeat';
        el.style.opacity = '1';
        el.style.webkitMaskImage = 'none';
        el.style.maskImage = 'none';
      } else {
        el.style.backgroundImage = '';
        el.style.backgroundSize = '';
        el.style.backgroundPosition = '';
        el.style.backgroundRepeat = '';
        el.style.opacity = '';
        el.style.webkitMaskImage = '';
        el.style.maskImage = '';
      }
    });
  }

  /* ---------- 样式 ---------- */
  var css = ''
    + '.pb-edit{position:absolute;top:10px;right:12px;z-index:5;border:0;cursor:pointer;'
    + 'display:inline-flex;align-items:center;justify-content:center;gap:0;'
    + 'width:30px;height:30px;padding:0;border-radius:999px;overflow:hidden;white-space:nowrap;'
    + 'background:rgba(15,20,25,.55);color:#fff;font:600 12.5px/1 -apple-system,"PingFang SC",sans-serif;'
    + 'backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);'
    + 'transition:width .32s cubic-bezier(.34,1.4,.5,1),padding .32s ease,gap .32s ease}'
    + '.pb-edit svg{width:13px;height:13px;flex:none}'
    + '.pb-edit .pb-label{max-width:0;opacity:0;overflow:hidden;transition:max-width .32s ease,opacity .22s ease}'
    + '.pb-edit.pb-open{width:96px;padding:0 12px;gap:5px}'
    + '.pb-edit.pb-open .pb-label{max-width:60px;opacity:1}'
    + '.pb-edit:active{opacity:.75}'
    + '.pb-mask{position:fixed;inset:0;z-index:999;background:rgba(15,20,25,.55);'
    + 'display:flex;align-items:flex-end;justify-content:center}'
    + '.pb-sheet{width:100%;max-width:480px;background:#fff;border-radius:22px 22px 0 0;'
    + 'padding:10px 16px calc(18px + env(safe-area-inset-bottom,0px));box-sizing:border-box;'
    + 'font-family:-apple-system,"PingFang SC",sans-serif;color:#0f1419}'
    + '.pb-grab{width:38px;height:4.5px;border-radius:99px;background:#d8dde1;margin:2px auto 14px}'
    + '.pb-sheet h3{margin:0 2px 4px;font-size:17px;font-weight:800}'
    + '.pb-sheet p{margin:0 2px 14px;font-size:12.5px;color:#536471;line-height:1.6}'
    + '.pb-btn{display:block;width:100%;height:50px;border:0;border-radius:14px;margin-top:9px;'
    + 'font:600 15px/1 -apple-system,"PingFang SC",sans-serif;cursor:pointer;background:#f2f4f6;color:#0f1419}'
    + '.pb-btn.main{background:#0f1419;color:#fff}'
    + '.pb-btn:active{opacity:.8}'
    + '.pb-crop-mask{align-items:center;background:rgba(10,12,14,.92)}'
    + '.pb-crop{width:100%;max-width:520px;padding:18px 16px calc(16px + env(safe-area-inset-bottom,0px));'
    + 'box-sizing:border-box;font-family:-apple-system,"PingFang SC",sans-serif;color:#fff}'
    + '.pb-crop h3{margin:0 2px 4px;font-size:17px;font-weight:800}'
    + '.pb-crop p{margin:0 2px 14px;font-size:12.5px;color:rgba(255,255,255,.65);line-height:1.6}'
    + '.pb-frame{position:relative;width:100%;aspect-ratio:3/1;overflow:hidden;border-radius:14px;'
    + 'background:#222;touch-action:none;cursor:grab}'
    + '.pb-frame:active{cursor:grabbing}'
    + '.pb-frame img{position:absolute;left:0;top:0;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none}'
    + '.pb-frame::after{content:"";position:absolute;inset:0;border:1.5px solid rgba(255,255,255,.85);'
    + 'border-radius:14px;box-sizing:border-box;pointer-events:none}'
    + '.pb-zoom{display:flex;align-items:center;gap:12px;margin:16px 2px 4px;font-size:12.5px;color:rgba(255,255,255,.75)}'
    + '.pb-zoom input{flex:1;accent-color:#fff}'
    + '.pb-row{display:flex;gap:10px;margin-top:14px}'
    + '.pb-row .pb-btn{margin-top:0}'
    + '.pb-row .pb-btn.main{background:#fff;color:#0f1419}'
    + '.pb-row .pb-btn.ghost{background:rgba(255,255,255,.16);color:#fff}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- 选图 ---------- */
  var fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.style.display = 'none';
  document.body.appendChild(fileInput);
  fileInput.addEventListener('change', function () {
    var f = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!f) return;
    var url = URL.createObjectURL(f);
    var img = new Image();
    img.onload = function () { openCrop(img, url); };
    img.onerror = function () { URL.revokeObjectURL(url); alert('这张图打不开，换一张试试。'); };
    img.src = url;
  });

  /* ---------- 操作单 ---------- */
  function openSheet() {
    closeSheet();
    var mask = document.createElement('div');
    mask.className = 'pb-mask'; mask.id = 'pbSheet';
    mask.innerHTML = '<div class="pb-sheet"><div class="pb-grab"></div>'
      + '<h3>背景图</h3><p>选一张自己的图，裁好以后聊天室和名片个人空间顶部一起换。图片只存在这台手机里。</p>'
      + '<button class="pb-btn main" data-pb="pick">从相册选一张</button>'
      + (current ? '<button class="pb-btn" data-pb="reset">恢复默认背景图</button>' : '')
      + '<button class="pb-btn" data-pb="cancel">取消</button></div>';
    document.body.appendChild(mask);
    mask.addEventListener('click', function (e) {
      if (e.target === mask) return closeSheet();
      var b = e.target.closest('[data-pb]');
      if (!b) return;
      var act = b.getAttribute('data-pb');
      closeSheet();
      if (act === 'pick') fileInput.click();
      if (act === 'reset') {
        clearSaved().then(function () { current = null; apply(); });
      }
    });
  }
  function closeSheet() {
    var el = document.getElementById('pbSheet');
    if (el) el.remove();
  }

  /* ---------- 裁剪 ---------- */
  function openCrop(img, objectUrl) {
    var mask = document.createElement('div');
    mask.className = 'pb-mask pb-crop-mask'; mask.id = 'pbCrop';
    mask.innerHTML = '<div class="pb-crop"><h3>裁剪背景图</h3>'
      + '<p>拖动图片挪位置，滑杆或双指捏合缩放，框里看到的就是横幅的样子。</p>'
      + '<div class="pb-frame" id="pbFrame"><img alt=""></div>'
      + '<label class="pb-zoom">缩放<input type="range" id="pbZoom" min="1" max="3" step="0.01" value="1"></label>'
      + '<div class="pb-row"><button class="pb-btn ghost" data-pb="cancel">取消</button>'
      + '<button class="pb-btn main" data-pb="ok">就用这张</button></div></div>';
    document.body.appendChild(mask);

    var frame = mask.querySelector('#pbFrame');
    var view = frame.querySelector('img');
    var zoomInput = mask.querySelector('#pbZoom');
    view.src = objectUrl;

    var W = 0, H = 0, base = 1, zoom = 1, x = 0, y = 0;
    function clamp() {
      var w = img.naturalWidth * base * zoom, h = img.naturalHeight * base * zoom;
      x = Math.min(0, Math.max(W - w, x));
      y = Math.min(0, Math.max(H - h, y));
    }
    function paint() {
      clamp();
      var s = base * zoom;
      view.style.width = (img.naturalWidth * s) + 'px';
      view.style.height = (img.naturalHeight * s) + 'px';
      view.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    }
    function layout() {
      W = frame.clientWidth; H = frame.clientHeight;
      base = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      x = (W - img.naturalWidth * base * zoom) / 2;
      y = (H - img.naturalHeight * base * zoom) / 2;
      paint();
    }
    requestAnimationFrame(layout);

    zoomInput.addEventListener('input', function () {
      var nz = parseFloat(zoomInput.value) || 1;
      /* 以框中心为锚缩放 */
      var cx = (W / 2 - x) / (base * zoom), cy = (H / 2 - y) / (base * zoom);
      zoom = nz;
      x = W / 2 - cx * base * zoom;
      y = H / 2 - cy * base * zoom;
      paint();
    });

    var pointers = new Map(), pinchDist = 0, pinchZoom = 1;
    frame.addEventListener('pointerdown', function (e) {
      frame.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        var p = Array.from(pointers.values());
        pinchDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        pinchZoom = zoom;
      }
    });
    frame.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      var prev = pointers.get(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        x += e.clientX - prev.x; y += e.clientY - prev.y; paint();
      } else if (pointers.size === 2 && pinchDist > 0) {
        var p = Array.from(pointers.values());
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        zoom = Math.min(3, Math.max(1, pinchZoom * d / pinchDist));
        zoomInput.value = zoom;
        paint();
      }
    });
    function up(e) { pointers.delete(e.pointerId); pinchDist = 0; }
    frame.addEventListener('pointerup', up);
    frame.addEventListener('pointercancel', up);

    function close() { mask.remove(); URL.revokeObjectURL(objectUrl); }
    mask.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pb]');
      if (!b) return;
      if (b.getAttribute('data-pb') === 'cancel') return close();
      /* 确认：按框内区域裁出 1200×400 */
      var s = base * zoom;
      var canvas = document.createElement('canvas');
      canvas.width = 1200; canvas.height = 400;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1200, 400);
      ctx.drawImage(img, -x / s, -y / s, W / s, H / s, 0, 0, 1200, 400);
      var dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      save(dataUrl).then(function () {
        current = dataUrl; apply(); close();
      }).catch(function () {
        alert('保存失败，手机存储可能满了。');
      });
    });
  }

  /* ---------- 入口：横幅右上小编辑钮 + 点横幅 ---------- */
  function mount() {
    banners().forEach(function (el) {
      if (el.dataset.pbMounted) return;
      el.dataset.pbMounted = '1';
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pb-edit';
      btn.setAttribute('aria-label', '编辑背景图');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg><span class="pb-label">编辑背景</span>';
      var collapseTimer = null;
      function collapse() {
        btn.classList.remove('pb-open');
        if (collapseTimer) { clearTimeout(collapseTimer); collapseTimer = null; }
      }
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!btn.classList.contains('pb-open')) {
          /* 第一拍：小圆圈拉长成长条，露出「编辑背景」 */
          btn.classList.add('pb-open');
          collapseTimer = setTimeout(collapse, 3500);
        } else {
          /* 第二拍：进选图操作单，并收回小圆圈 */
          collapse();
          openSheet();
        }
      });
      el.appendChild(btn);
      el.addEventListener('click', function (e) {
        if (e.target === el) openSheet();
      });
    });
    apply();
  }

  /* 名片页横幅是 JS 渲染的，渲染后补挂 */
  var mo = new MutationObserver(function () { mount(); });
  mo.observe(document.body, { childList: true, subtree: true });

  loadSaved().then(function (v) { current = v; mount(); });
  mount();

  window.MaomaoBanner = { open: openSheet, apply: apply };
})();
