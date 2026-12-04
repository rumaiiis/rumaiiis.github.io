(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Mobile nav */
  var toggle = document.querySelector('.nav__toggle');
  var links = document.getElementById('nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
  }

  /* "Last login" timestamp */
  var now = document.querySelector('[data-now]');
  if (now) now.textContent = new Date().toString().split(' GMT')[0];

  /* Simulated detection feed (hero) */
  var feed = document.querySelector('[data-feed]');
  if (feed) {
    var hosts = ['WS-FIN-014', 'SRV-DC-02', 'LNX-WEB-07', 'WS-HR-031', 'SRV-SQL-01', 'LNX-K8S-N3', 'WS-ENG-118', 'SRV-EXCH-01'];
    var noise = [
      'proc <b>svchost.exe</b> -k netsvcs',
      'auth <b>4624</b> logon type 3 · svc_backup',
      'dns query <b>update.microsoft.com</b>',
      'proc <b>chrome.exe</b> --type=renderer',
      'file write <b>C:\\Users\\Public\\report.xlsx</b>',
      'net conn <b>443/tcp</b> → cdn.office.net',
      'proc <b>sshd</b> accepted publickey',
      'proc <b>kubelet</b> sync pod',
      'auth <b>4634</b> logoff',
      'proc <b>python3</b> app.py --port 8080'
    ];
    var hits = [
      { ev: 'proc <b>powershell.exe</b> -enc SQBFAFgA…', rule: 'Encoded PowerShell download cradle', t: 'T1059.001', sev: 'crit' },
      { ev: 'proc <b>rundll32.exe</b> comsvcs.dll MiniDump', rule: 'LSASS memory dump via comsvcs', t: 'T1003.001', sev: 'crit' },
      { ev: 'proc <b>vssadmin.exe</b> delete shadows /all', rule: 'Shadow copy deletion (ransomware)', t: 'T1490', sev: 'crit' },
      { ev: 'proc <b>python3</b> hexstrike_server.py', rule: 'Offensive AI agent framework', t: 'T1595', sev: 'high' },
      { ev: 'proc <b>nmap</b> -sV parent=python3', rule: 'Agent-driven recon tool burst', t: 'T1046', sev: 'high' },
      { ev: 'proc <b>schtasks.exe</b> /create /sc onlogon', rule: 'Scheduled task persistence', t: 'T1053.005', sev: 'high' },
      { ev: 'proc <b>node</b> postinstall curl | sh', rule: 'npm postinstall payload fetch', t: 'T1195.002', sev: 'high' },
      { ev: 'auth <b>4625</b> ×48 in 60s · admin', rule: 'Password spray against admin', t: 'T1110.003', sev: 'high' }
    ];
    var evCount = 0, hitCount = 0, last = -1;
    var evEl = document.querySelector('[data-feed-events]');
    var hitEl = document.querySelector('[data-feed-hits]');
    var start = Date.now() - 60000;
    var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    var addRow = function (forceHit) {
      var isHit = forceHit || Math.random() < 0.28;
      var d = new Date(start + evCount * 1700);
      var li = document.createElement('li');
      li.className = 'row';
      var t = '<span class="row__t">' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '</span>';
      if (isHit) {
        var h, i;
        do { i = Math.floor(Math.random() * hits.length); } while (i === last);
        last = i; h = hits[i];
        li.className += ' row--hit' + (h.sev === 'high' ? ' row--high' : '');
        li.innerHTML = t + '<span class="row__ev">' + pick(hosts) + ' · ' + h.ev + '</span><span class="row__sev">' + h.sev + '</span>' +
          '<span class="row__rule">↳ <em>MATCH</em> ' + h.rule + ' · ' + h.t + '</span>';
        hitCount++;
      } else {
        li.innerHTML = t + '<span class="row__ev">' + pick(hosts) + ' · ' + pick(noise) + '</span><span class="row__sev">info</span>';
      }
      evCount += 1 + Math.floor(Math.random() * 40);
      feed.appendChild(li);
      while (feed.children.length > 11) feed.removeChild(feed.firstChild);
      if (evEl) evEl.textContent = evCount.toLocaleString();
      if (hitEl) hitEl.textContent = hitCount;
    };

    for (var k = 0; k < 9; k++) addRow(k === 3 || k === 7);
    if (!reduce) {
      var timer = setInterval(addRow, 1500);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) { clearInterval(timer); timer = null; }
        else if (!timer) { timer = setInterval(addRow, 1500); }
      });
    }
  }

  /* Animated ASCII cycle */
  var cycleEl = document.querySelector('[data-cycle]');
  var cmdEl = document.querySelector('[data-cycle-cmd]');
  if (cycleEl) {
    var banners = [
      {
        cmd: 'detect --mode live',
        art: [
          '██████╗ ███████╗████████╗███████╗ ██████╗████████╗',
          '██╔══██╗██╔════╝╚══██╔══╝██╔════╝██╔════╝╚══██╔══╝',
          '██║  ██║█████╗     ██║   █████╗  ██║        ██║   ',
          '██║  ██║██╔══╝     ██║   ██╔══╝  ██║        ██║   ',
          '██████╔╝███████╗   ██║   ███████╗╚██████╗   ██║   ',
          '╚═════╝ ╚══════╝   ╚═╝   ╚══════╝ ╚═════╝   ╚═╝   '
        ]
      },
      {
        cmd: 'hunt --threats active',
        art: [
          '██╗  ██╗██╗   ██╗███╗   ██╗████████╗',
          '██║  ██║██║   ██║████╗  ██║╚══██╔══╝',
          '███████║██║   ██║██╔██╗ ██║   ██║   ',
          '██╔══██║██║   ██║██║╚██╗██║   ██║   ',
          '██║  ██║╚██████╔╝██║ ╚████║   ██║   ',
          '╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═══╝   ╚═╝   '
        ]
      },
      {
        cmd: 'respond --incident now',
        art: [
          '██████╗ ███████╗███████╗██████╗  ██████╗ ███╗   ██╗██████╗ ',
          '██╔══██╗██╔════╝██╔════╝██╔══██╗██╔═══██╗████╗  ██║██╔══██╗',
          '██████╔╝█████╗  ███████╗██████╔╝██║   ██║██╔██╗ ██║██║  ██║',
          '██╔══██╗██╔══╝  ╚════██║██╔═══╝ ██║   ██║██║╚██╗██║██║  ██║',
          '██║  ██║███████╗███████║██║     ╚██████╔╝██║ ╚████║██████╔╝',
          '╚═╝  ╚═╝╚══════╝╚══════╝╚═╝      ╚═════╝ ╚═╝  ╚═══╝╚═════╝ '
        ]
      },
      {
        cmd: 'triage --logs /var/evtx',
        art: [
          '████████╗██████╗ ██╗ █████╗  ██████╗ ███████╗',
          '╚══██╔══╝██╔══██╗██║██╔══██╗██╔════╝ ██╔════╝',
          '   ██║   ██████╔╝██║███████║██║  ███╗█████╗  ',
          '   ██║   ██╔══██╗██║██╔══██║██║   ██║██╔══╝  ',
          '   ██║   ██║  ██║██║██║  ██║╚██████╔╝███████╗',
          '   ╚═╝   ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝'
        ]
      },
      {
        cmd: 'sigma compile --all',
        art: [
          '███████╗██╗ ██████╗ ███╗   ███╗ █████╗ ',
          '██╔════╝██║██╔════╝ ████╗ ████║██╔══██╗',
          '███████╗██║██║  ███╗██╔████╔██║███████║',
          '╚════██║██║██║   ██║██║╚██╔╝██║██╔══██║',
          '███████║██║╚██████╔╝██║ ╚═╝ ██║██║  ██║',
          '╚══════╝╚═╝ ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝'
        ]
      },
      {
        cmd: 'scan --yara rules/',
        art: [
          '███████╗ ██████╗ █████╗ ███╗   ██╗',
          '██╔════╝██╔════╝██╔══██╗████╗  ██║',
          '███████╗██║     ███████║██╔██╗ ██║',
          '╚════██║██║     ██╔══██║██║╚██╗██║',
          '███████║╚██████╗██║  ██║██║ ╚████║',
          '╚══════╝ ╚═════╝╚═╝  ╚═╝╚═╝  ╚═══╝'
        ]
      }
    ];
    var ci = 0;
    var showBanner = function (idx) {
      var b = banners[idx];
      if (cmdEl) cmdEl.textContent = b.cmd;
      cycleEl.style.opacity = '0';
      setTimeout(function () {
        cycleEl.textContent = b.art.join('\n');
        cycleEl.style.opacity = '1';
      }, 300);
    };
    showBanner(0);
    if (!reduce) {
      setInterval(function () {
        ci = (ci + 1) % banners.length;
        showBanner(ci);
      }, 4000);
    }
  }

  /* Filter buttons helper */
  var bindFilters = function (buttons, attr, apply) {
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        buttons.forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true');
        apply(b.getAttribute(attr));
      });
    });
  };

  /* Projects filter */
  var grid = document.querySelector('[data-filter-grid]');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.work-card'));
    bindFilters(Array.prototype.slice.call(document.querySelectorAll('[data-filter]')), 'data-filter', function (f) {
      cards.forEach(function (c) { c.hidden = !(f === 'all' || c.getAttribute('data-group') === f); });
    });
    var open = function () {
      var el = location.hash && document.getElementById(location.hash.slice(1));
      if (el && el.classList.contains('work-card')) { var d = el.querySelector('details'); if (d) d.open = true; }
    };
    open(); window.addEventListener('hashchange', open);
  }

  /* TryHackMe archive search */
  var search = document.getElementById('room-search');
  if (search) {
    var rooms = Array.prototype.slice.call(document.querySelectorAll('[data-room]'));
    var groups = Array.prototype.slice.call(document.querySelectorAll('[data-room-group]'));
    var countEl = document.getElementById('room-count');
    var empty = document.getElementById('room-empty');
    var cat = 'all';
    var run = function () {
      var q = search.value.trim().toLowerCase(), n = 0;
      rooms.forEach(function (r) {
        var ok = (cat === 'all' || r.getAttribute('data-cat') === cat) && (!q || r.getAttribute('data-name').indexOf(q) !== -1);
        r.hidden = !ok; if (ok) n++;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector('[data-room]:not([hidden])'); });
      if (countEl) countEl.textContent = n + ' shown';
      if (empty) empty.hidden = n !== 0;
    };
    search.addEventListener('input', run);
    bindFilters(Array.prototype.slice.call(document.querySelectorAll('[data-room-filter]')), 'data-room-filter', function (f) { cat = f; run(); });
  }

  /* Command palette */
  var dlg = document.getElementById('palette');
  var dataEl = document.getElementById('palette-data');
  if (dlg && dataEl && typeof dlg.showModal === 'function') {
    var items = [];
    try { items = JSON.parse(dataEl.textContent); } catch (e) { items = []; }
    var input = document.getElementById('palette-input');
    var list = document.getElementById('palette-list');
    var sel = 0, shown = [];
    var render = function () {
      var q = input.value.trim().toLowerCase();
      shown = items.filter(function (it) { return !q || (it.t + ' ' + it.s).toLowerCase().indexOf(q) !== -1; });
      if (!q) shown = shown.filter(function (it) { return it.s !== 'TryHackMe'; });
      shown = shown.slice(0, 40);
      sel = Math.min(sel, Math.max(shown.length - 1, 0));
      list.innerHTML = '';
      if (!shown.length) { list.innerHTML = '<li class="palette__empty">No results. Try “wazuh”, “kenobi” or “contact”.</li>'; return; }
      shown.forEach(function (it, i) {
        var li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', i === sel ? 'true' : 'false');
        var a = document.createElement('a');
        a.href = it.u;
        if (it.s === 'External') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        a.textContent = it.t;
        var s = document.createElement('span'); s.textContent = it.s; a.appendChild(s);
        a.addEventListener('click', function () { dlg.close(); });
        li.appendChild(a); list.appendChild(li);
      });
      var cur = list.children[sel]; if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    };
    var openP = function () { input.value = ''; sel = 0; render(); dlg.showModal(); input.focus(); };
    document.querySelectorAll('[data-palette-open]').forEach(function (b) { b.addEventListener('click', openP); });
    document.addEventListener('keydown', function (e) {
      var typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); dlg.open ? dlg.close() : openP(); }
      else if (e.key === '/' && !typing && !dlg.open) { e.preventDefault(); openP(); }
    });
    input.addEventListener('input', function () { sel = 0; render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); render(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var a = list.children[sel] && list.children[sel].querySelector('a');
        if (a) { dlg.close(); a.click(); }
      }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }
})();
