// ==UserScript==
// @name         Reddit 中译英 一键翻译
// @namespace    https://github.com/yourname/reddit-zh2en
// @version      1.4.0
// @description  在 Reddit 评论 / 发帖输入框工具栏加一个翻译按钮，一键把框里的中文翻译成英文并回填（标题+正文，分别调用接口）。支持任意 OpenAI 兼容接口。
// @author       you
// @match        https://www.reddit.com/*
// @match        https://reddit.com/*
// @match        https://old.reddit.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      *
// @run-at       document-idle
// ==/UserScript==
(function () {
  'use strict';
  /* ----------------------------- 配置 ----------------------------- */
  const DEFAULTS = {
    apiUrl: 'https://api.openai.com/v1/chat/completions',
    apiKey: '',
    model: 'gpt-4o-mini',
    prompt:
      'You are a translation engine. Translate the user\'s text into casual, natural English the way a native speaker would actually type it on Reddit or in a text message. Use contractions, slang, and informal grammar where it sounds more natural. Avoid stiff or textbook phrasing. Match the original vibe — if it\'s funny keep it funny, if it\'s deadpan keep it deadpan. Don\'t over-translate idioms; find the closest English equivalent that hits the same way. Preserve line breaks. Output ONLY the translation, nothing else.',
  };
  const cfg = {
    get apiUrl() { return GM_getValue('apiUrl', DEFAULTS.apiUrl); },
    get apiKey() { return GM_getValue('apiKey', DEFAULTS.apiKey); },
    get model() { return GM_getValue('model', DEFAULTS.model); },
    get prompt() { return GM_getValue('prompt', DEFAULTS.prompt); },
  };
  const ICON_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M9 6.371C9 10.789 6.761 13 4 13m0-6.629h7"/><path d="M5 9c0 2.144 2.252 3.908 6 4m1 7l4-9l4 9m-.9-2h-6.2M6.694 3l.793.582"/></g></svg>';
  const BTN_CSS = `
    .gm-trans-btn{display:inline-flex;align-items:center;justify-content:center;min-width:2rem;height:2rem;
      border:none;background:transparent;color:var(--rte-toolbar-button-color,var(--color-secondary-weak,#7c8082));
      cursor:pointer;border-radius:9999px;padding:0 6px;line-height:0;
      transition:background-color 180ms cubic-bezier(.25,1,.5,1),opacity 220ms ease,transform 180ms cubic-bezier(.25,1,.5,1);}
    .gm-trans-btn:hover{background:var(--color-neutral-background-hover,rgba(127,127,127,.18));}
    .gm-trans-btn:active:not(:disabled){transform:scale(.96);}
    .gm-trans-btn.gm-loading{cursor:default;opacity:.82;}
    .gm-trans-btn.gm-loading svg{animation:gm-soft-breathe 1.8s ease-in-out infinite;transform-origin:center;will-change:opacity,transform;}
    @keyframes gm-soft-breathe{0%,100%{opacity:.62;transform:scale(.97);}50%{opacity:.96;transform:scale(1.02);}}
    @media (prefers-reduced-motion:reduce){
      .gm-trans-btn{transition:none;}
      .gm-trans-btn:active:not(:disabled){transform:none;}
      .gm-trans-btn.gm-loading svg{animation:none;opacity:.8;transform:none;}
    }
  `;

  /* -------------------- 记录最后聚焦的编辑器 -------------------- */
  let lastEditor = null;
  document.addEventListener(
    'focusin',
    (e) => {
      const path = e.composedPath ? e.composedPath() : [e.target];
      for (const n of path) {
        if (n && n.nodeType === 1 && n.matches && n.matches('[contenteditable][data-lexical-editor]')) {
          lastEditor = n;
          break;
        }
      }
    },
    true
  );

  /* ----------------------- DOM 工具函数 ----------------------- */
  // 深度查询（穿透 shadow root）
  function deepQueryAll(selector, root, out) {
    out = out || [];
    root = root || document;
    root.querySelectorAll(selector).forEach((el) => out.push(el));
    root.querySelectorAll('*').forEach((el) => {
      if (el.shadowRoot) deepQueryAll(selector, el.shadowRoot, out);
    });
    return out;
  }

  // 从工具栏沿 shadow host 向上，找到同一棵 shadow 树里的正文编辑器（最可靠）
  function findComposerEditor(start) {
    let node = start;
    while (node) {
      const root = node.getRootNode();
      if (!(root instanceof ShadowRoot)) break;
      const host = root.host;
      if (host && host.querySelector) {
        const ed = host.querySelector('[contenteditable][data-lexical-editor]');
        if (ed) return ed;
      }
      node = host;
    }
    return null;
  }

  // 从工具栏向上找所属表单（穿透 shadow 边界）。评论框可能没有，返回 null
  function findComposerScope(start) {
    let node = start;
    for (let i = 0; i < 40 && node; i++) {
      // 在当前层用 closest 找 faceplate-form / shreddit-composer 容器
      let el = node.nodeType === 1 ? node : null;
      while (el) {
        if (el.matches && (el.matches('faceplate-form') || el.matches('shreddit-composer'))) {
          return el;
        }
        el = el.parentElement;
      }
      // 跨 shadow 边界继续向上
      const root = node.getRootNode();
      node = root instanceof ShadowRoot ? root.host : null;
    }
    return null;
  }

  // 找当前发帖框的标题输入框（post-composer-title 影子根里的原生 textarea）
  function getTitleField(scope) {
    if (!scope || !scope.querySelectorAll) return null;
    for (const h of scope.querySelectorAll('post-composer-title')) {
      const ta = h.shadowRoot && h.shadowRoot.querySelector('textarea[name="title"]');
      if (ta && ta.offsetParent !== null) return ta;
    }
    return null;
  }

  function getText(editor) {
    return (editor.innerText || '').replace(/\u00a0/g, ' ').trim();
  }

  // 选中编辑器内的全部内容
  function selectAllContents(editor) {
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // 模拟粘贴：Lexical 的 paste 处理会用文本替换整个选区
  function pasteText(editor, text) {
    selectAllContents(editor);
    const dt = new DataTransfer();
    dt.setData('text/plain', text);
    const evt = new ClipboardEvent('paste', {
      clipboardData: dt,
      bubbles: true,
      cancelable: true,
    });
    editor.dispatchEvent(evt);
  }

  // 写回 Lexical 编辑器（发帖正文 / 评论正文通用）
  function setBody(editor, text) {
    editor.focus();
    selectAllContents(editor);
    const before = (editor.innerText || '').trim();
    let ok = false;
    try {
      ok = document.execCommand('insertText', false, text);
    } catch (_) {}
    const after = (editor.innerText || '').trim();
    // execCommand 没生效（无焦点 / 被 Lexical 拦截）就走模拟粘贴
    if (!ok || after === before || after !== text.trim()) {
      pasteText(editor, text);
    }
  }

  // 写原生 textarea 的值（用原生 setter，绕过 React/受控覆盖）
  function nativeSetTextarea(ta, text) {
    const desc =
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ta), 'value') ||
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
    if (desc && desc.set) desc.set.call(ta, text);
    else ta.value = text;
  }
  function nativeSetInput(input, text) {
    const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (desc && desc.set) desc.set.call(input, text);
    else input.value = text;
  }

  // 写回标题：同时写可见 textarea 和 faceplate 组件内部隐藏 input，并触发完整事件序列
  function setTitle(ta, text) {
    ta.focus();
    nativeSetTextarea(ta, text);
    ta.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
    ta.dispatchEvent(new Event('change', { bubbles: true }));
    ta.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));

    // 同步写 post-composer-title 内部的 faceplate-internal-input（组件真正读值的地方）
    const root = ta.getRootNode();
    const host = root instanceof ShadowRoot ? root.host : null;
    const internal =
      host && host.shadowRoot && host.shadowRoot.querySelector('input.faceplate-internal-input');
    if (internal) {
      nativeSetInput(internal, text);
      internal.dispatchEvent(new Event('input', { bubbles: true }));
      internal.dispatchEvent(new Event('change', { bubbles: true }));
    }
    ta.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  /* ----------------------- 调用翻译接口 ----------------------- */
  function buildEndpoint(url) {
    url = (url || '').trim();
    if (!url) return DEFAULTS.apiUrl;
    if (/\/chat\/completions\/?$/.test(url)) return url.replace(/\/$/, '');
    return url.replace(/\/$/, '') + '/chat/completions';
  }

  function translate(text) {
    return new Promise((resolve, reject) => {
      if (!cfg.apiKey) {
        reject(new Error('未配置 API Key，请在油猴菜单 → 翻译设置 里填写。'));
        return;
      }
      const body = JSON.stringify({
        model: cfg.model,
        messages: [
          { role: 'system', content: cfg.prompt },
          { role: 'user', content: text },
        ],
        temperature: 0.3,
        stream: false,
      });
      GM_xmlhttpRequest({
        method: 'POST',
        url: buildEndpoint(cfg.apiUrl),
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + cfg.apiKey,
        },
        data: body,
        onload: (res) => {
          try {
            if (res.status < 200 || res.status >= 300) {
              reject(new Error('HTTP ' + res.status + '：' + res.responseText.slice(0, 300)));
              return;
            }
            const data = JSON.parse(res.responseText || '{}');
            const out =
              data.choices &&
              data.choices[0] &&
              (data.choices[0].message?.content ?? data.choices[0].text);
            if (!out) {
              reject(new Error('返回内容为空：' + res.responseText.slice(0, 300)));
              return;
            }
            resolve(out.trim());
          } catch (err) {
            reject(err);
          }
        },
        onerror: () => reject(new Error('网络请求失败（检查 url / @connect / 跨域）。')),
        ontimeout: () => reject(new Error('请求超时。')),
        timeout: 60000,
      });
    });
  }

  /* ----------------------- 注入按钮 ----------------------- */
  const injectedRoots = new WeakSet();
  function ensureStyle(shadowRoot) {
    if (injectedRoots.has(shadowRoot)) return;
    const style = document.createElement('style');
    style.textContent = BTN_CSS;
    shadowRoot.appendChild(style);
    injectedRoots.add(shadowRoot);
  }

  function injectIntoToolbar(toolbar) {
    const sr = toolbar.shadowRoot;
    if (!sr) return;
    const container = sr.querySelector('.rte-toolbar-responsive');
    if (!container) return;
    if (container.querySelector('.gm-trans-btn')) return; // 已注入
    ensureStyle(sr);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gm-trans-btn';
    btn.title = '翻译为英文（标题+正文）';
    btn.setAttribute('aria-label', '翻译为英文');
    btn.innerHTML = ICON_SVG;

    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (btn.disabled) return;

      const scope = findComposerScope(toolbar); // 评论框可能为 null

      // 正文编辑器：评论框里编辑器是 rte-toolbar 宿主的 slotted 子节点，
      // 所以优先取“这个工具栏自己的”编辑器，这对评论和发帖都成立。
      const bodyEditor =
        toolbar.querySelector('[contenteditable][data-lexical-editor]') ||
        findComposerEditor(toolbar) ||
        (scope && scope.querySelector('[contenteditable][data-lexical-editor]')) ||
        lastEditor;

      // 标题只从当前发帖框读取，评论框或无法确定作用域时自动跳过
      const titleField = getTitleField(scope);

      const titleText = titleField ? (titleField.value || '').trim() : '';
      const bodyText = bodyEditor ? getText(bodyEditor) : '';

      if (!titleText && !bodyText) {
        alert('标题和正文都是空的。');
        return;
      }

      btn.disabled = true;
      btn.classList.add('gm-loading');
      try {
        // 先完成所有请求，再写回页面，避免标题成功而正文失败的半成品状态
        const [translatedTitle, translatedBody] = await Promise.all([
          titleText ? translate(titleText) : Promise.resolve(null),
          bodyText ? translate(bodyText) : Promise.resolve(null),
        ]);
        if (translatedTitle !== null) setTitle(titleField, translatedTitle);
        if (translatedBody !== null) setBody(bodyEditor, translatedBody);
      } catch (err) {
        alert('翻译失败：' + (err && err.message ? err.message : err));
      } finally {
        btn.disabled = false;
        btn.classList.remove('gm-loading');
      }
    });

    container.appendChild(btn);
  }

  function scan() {
    deepQueryAll('rte-toolbar').forEach((tb) => {
      try {
        injectIntoToolbar(tb);
      } catch (_) {}
    });
  }
  setInterval(scan, 2500);
  scan();

  /* ----------------------- 设置面板 ----------------------- */
  function openConfig() {
    if (document.getElementById('gm-trans-cfg-mask')) return;
    const mask = document.createElement('div');
    mask.id = 'gm-trans-cfg-mask';
    Object.assign(mask.style, {
      position: 'fixed', inset: '0', background: 'rgba(0,0,0,.5)',
      zIndex: '2147483647', display: 'flex', alignItems: 'center', justifyContent: 'center',
    });
    const box = document.createElement('div');
    Object.assign(box.style, {
      width: '480px', maxWidth: '92vw', maxHeight: '88vh', overflow: 'auto',
      background: '#fff', color: '#111', borderRadius: '12px', padding: '20px 22px',
      font: '14px/1.5 system-ui,sans-serif', boxShadow: '0 8px 40px rgba(0,0,0,.3)',
    });
    box.innerHTML = `
      <div style="font-size:18px;font-weight:700;margin-bottom:14px;">翻译设置</div>
      <label style="display:block;margin:10px 0 4px;font-weight:600;">API URL</label>
      <input id="gm-url" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #ccc;border-radius:8px;">
      <div style="color:#888;font-size:12px;margin-top:3px;">填完整接口地址，或填到 /v1 自动补 /chat/completions</div>
      <label style="display:block;margin:12px 0 4px;font-weight:600;">API Key</label>
      <input id="gm-key" type="password" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #ccc;border-radius:8px;">
      <label style="display:block;margin:12px 0 4px;font-weight:600;">Model</label>
      <input id="gm-model" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #ccc;border-radius:8px;">
      <label style="display:block;margin:12px 0 4px;font-weight:600;">翻译 Prompt（system）</label>
      <textarea id="gm-prompt" rows="6" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #ccc;border-radius:8px;resize:vertical;"></textarea>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:18px;">
        <button id="gm-cancel" style="padding:8px 16px;border:1px solid #ccc;background:#f5f5f5;border-radius:8px;cursor:pointer;">取消</button>
        <button id="gm-save" style="padding:8px 16px;border:none;background:#d93a00;color:#fff;border-radius:8px;cursor:pointer;">保存</button>
      </div>
    `;
    mask.appendChild(box);
    document.body.appendChild(mask);
    box.querySelector('#gm-url').value = cfg.apiUrl;
    box.querySelector('#gm-key').value = cfg.apiKey;
    box.querySelector('#gm-model').value = cfg.model;
    box.querySelector('#gm-prompt').value = cfg.prompt;
    const close = () => mask.remove();
    mask.addEventListener('click', (e) => { if (e.target === mask) close(); });
    box.querySelector('#gm-cancel').addEventListener('click', close);
    box.querySelector('#gm-save').addEventListener('click', () => {
      GM_setValue('apiUrl', box.querySelector('#gm-url').value.trim());
      GM_setValue('apiKey', box.querySelector('#gm-key').value.trim());
      GM_setValue('model', box.querySelector('#gm-model').value.trim());
      GM_setValue('prompt', box.querySelector('#gm-prompt').value);
      close();
    });
  }
  GM_registerMenuCommand('翻译设置', openConfig);
})();

