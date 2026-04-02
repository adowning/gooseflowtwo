/* eslint-disable @typescript-eslint/unbound-method */
/* global window, document, console, setInterval, URLSearchParams, URL, Request, XMLHttpRequest, HTMLElement */
(function () {
  function getToken() {
    const params = new URLSearchParams(window.location.search);
    return params.get('token');
  }
  window.addEventListener('message', (event) => {
    const receivedData = event.data;
    console.log('Received message:', receivedData);
    window.parent.postMessage(receivedData, '*');
  });

  function isTargetDomain(url) {
    if (!url) return false;
    try {
      const urlObj = new URL(url, window.location.href);
      console.log('urlObj.hostname', urlObj.hostname);
      return urlObj.hostname === 'api.cashflowcasino.com';
    } catch {
      return false;
    }
  }

  const token = getToken();
  if (!token) {
    console.warn('No token found in URL search params. Monkey patch will not add Authorization header.');
  }

  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    init = init || {};
    let method = init.method ? init.method.toUpperCase() : 'GET';
    let url = input;

    if (input instanceof Request) {
      url = input.url;
      if (!init.method && input.method) {
        method = input.method.toUpperCase();
      }
    }

    if (method === 'POST' && token && isTargetDomain(url)) {
      init.headers = init.headers || {};
    }

    return originalFetch.apply(this, [input, init]);
  };

  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, _async, _user, _password) {
    this._method = method ? method.toUpperCase() : 'GET';
    this._url = url;
    return originalOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function (_body) {
    if (this._method === 'POST' && token && isTargetDomain(this._url)) {
      this.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    return originalSend.apply(this, arguments);
  };

  console.log('Monkey patch applied: POST requests to api.cashflowcasino.com will now include Bearer token from URL.');

  // UI Patch: Hide v-toolbar__content and regulations-bar
  (function startUiPatchPolling() {
    const applyUiPatches = () => {
      const toolbars = document.querySelectorAll('.v-toolbar__content');
      toolbars.forEach((el) => {
        if (el instanceof HTMLElement && el.style.visibility !== 'hidden') {
          el.style.visibility = 'hidden';
        }
      });

      const regulations = document.querySelectorAll('.regulations-bar');
      regulations.forEach((el) => {
        if (el instanceof HTMLElement && el.style.visibility !== 'hidden') {
          el.style.visibility = 'hidden';
        }
      });
    };

    setInterval(applyUiPatches, 500);
  })();
})();
