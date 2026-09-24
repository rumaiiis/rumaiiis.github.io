(() => {
  const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const matrixToggle = document.querySelector('[data-matrix-toggle]');
  let matrixEnabled = !prefersReducedMotion;
  try { matrixEnabled = !prefersReducedMotion && localStorage.getItem('rumais-matrix') !== 'off'; } catch (_) { /* Storage may be unavailable. */ }
  const setMatrixEnabled = enabled => {
    matrixEnabled = enabled && !prefersReducedMotion;
    document.body.classList.toggle('matrix-paused', !matrixEnabled);
    if (matrixToggle) {
      matrixToggle.textContent = matrixEnabled ? '[ matrix: on ]' : '[ matrix: off ]';
      matrixToggle.setAttribute('aria-pressed', String(matrixEnabled));
      matrixToggle.setAttribute('aria-label', matrixEnabled ? 'Pause matrix animation' : 'Play matrix animation');
    }
    try { localStorage.setItem('rumais-matrix', matrixEnabled ? 'on' : 'off'); } catch (_) { /* Keep the page usable without storage. */ }
    return matrixEnabled;
  };
  setMatrixEnabled(matrixEnabled);
  matrixToggle?.addEventListener('click', () => setMatrixEnabled(!matrixEnabled));
  const monitorClock = document.querySelector('#monitor-session-time');
  if (monitorClock) {
    const started = Date.now();
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const meters = [
      { key:'cpu', base:42, range:13, rate:2.7 },
      { key:'mem', base:61, range:5, rate:5.1 },
      { key:'net', base:26, range:17, rate:1.9 }
    ];
    const updateMonitor = () => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      const hours = String(Math.floor(elapsed / 3600)).padStart(2, '0');
      const minutes = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
      const seconds = String(elapsed % 60).padStart(2, '0');
      monitorClock.textContent = `${hours}:${minutes}:${seconds}`;
      if (reducedMotion || document.hidden) return;
      meters.forEach(meter => {
        const value = Math.round(meter.base + Math.sin(elapsed / meter.rate) * meter.range);
        document.querySelector(`[data-meter="${meter.key}"]`).style.width = `${value}%`;
        document.querySelector(`[data-value="${meter.key}"]`).textContent = `${value}%`;
      });
    };
    updateMonitor();
    setInterval(updateMonitor, 2000);
  }
  const menu = document.querySelector('.ember-menu');
  const nav = document.querySelector('#primary-nav');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('open', open);
    });
    nav.addEventListener('click', event => { if (event.target.closest('a')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded','false'); menu.setAttribute('aria-label','Open menu'); } });
  }
  const filters = [...document.querySelectorAll('.project-filter')];
  const cards = [...document.querySelectorAll('.project-case')];
  const count = document.querySelector('#project-count');
  if (filters.length) filters.forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    let visible = 0;
    cards.forEach(card => { card.hidden = filter !== 'all' && card.dataset.category !== filter; if (!card.hidden) visible++; });
    filters.forEach(item => { const active=item===button; item.classList.toggle('is-active',active); item.setAttribute('aria-pressed',String(active)); });
    if (count) count.textContent = `${visible} ${visible === 1 ? 'entry' : 'entries'}`;
  }));
  const linked = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  linked?.querySelector('details')?.setAttribute('open','');

  const terminalDialog = document.querySelector('#terminal-dialog');
  const terminalLauncher = document.querySelector('[data-terminal-open]');
  const terminalCloser = document.querySelector('[data-terminal-close]');
  terminalLauncher?.addEventListener('click', () => { terminalDialog.showModal(); terminalDialog.querySelector('input').focus(); });
  terminalCloser?.addEventListener('click', () => terminalDialog.close());
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (terminalDialog.open) terminalDialog.close();
      else { terminalDialog.showModal(); terminalDialog.querySelector('input').focus(); }
    }
  });

  const routes = { home:'/', about:'/about/', experience:'/experience/', writeups:'/writeups/', projects:'/projects/', certifications:'/certifications/', contact:'/contact/' };
  const projects = [
    ['CSRF PoC Generator','csrf-generator'],
    ['Detection Rule Development','detection-rules'],
    ['Malware Analysis & YARA','malware-analysis'],
    ['Purple Team Validation','purple-team'],
    ['Ransomware Simulation','ransomware-simulation'],
    ['SIEM Implementation & Integration','siem-integration'],
    ['HawkEye CSOC & XDR Operations','xdr-operations'],
    ['CrowdStrike PowerShell Evaluation','crowdstrike-evaluation'],
    ['Sandboxing & Phishing POCs','security-pocs'],
    ['ERP Application Assessment','erp-assessment'],
    ['OSINT Collection & Reporting','osint-research'],
    ['Log4j Research & PoC','log4j-research']
  ];
  const commands = ['help','whoami','status','ls','pwd','projects','project','skills','matrix','about','experience','writeups','certifications','contact','home','open','cd','clear'];
  document.querySelectorAll('[data-terminal-form]').forEach(form => {
    const input = form.querySelector('input');
    const output = form.parentElement.querySelector('.terminal-output');
    const history = [];
    let historyIndex = 0;
    const line = (message, type = '') => {
      const element = document.createElement('p');
      element.textContent = message;
      element.className = `terminal-output__entry${type ? ' ' + type : ''}`;
      output.append(element);
      while (output.children.length > 60) output.firstElementChild.remove();
      output.scrollTop = output.scrollHeight;
    };
    const link = (label, href) => {
      const element = document.createElement('p');
      element.className = 'terminal-output__entry';
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.textContent = label + ' ↗';
      element.append(anchor);
      output.append(element);
      output.scrollTop = output.scrollHeight;
    };
    const run = raw => {
      const value = raw.trim().replace(/\s+/g, ' ').toLowerCase();
      input.value = '';
      if (!value) return;
      history.push(value);
      historyIndex = history.length;
      if (value === 'clear') { output.replaceChildren(); return; }
      line('visitor@rumais:~$ ' + value, 'terminal-output__command');
      const [command, ...args] = value.split(' ');
      const destination = args.join(' ').replace(/^\//, '').replace(/\/$/, '');
      if (command === 'help') line('help · whoami · status · ls · pwd · skills · projects · project [1-12] · matrix [on|off] · open [page] · cd [page] · clear\n↑↓ history · Tab completion · Ctrl+K global terminal');
      else if (command === 'whoami') { line('Rumais — Cyber Threat Detection Engineer\nDetection engineering / purple-team validation / SOC response'); link('Read profile',routes.about); }
      else if (command === 'status') line('RUMAIS/OS ONLINE\nPortfolio interface active. Activity graphics are decorative; commands explore this site.');
      else if (command === 'ls') line('about/  experience/  writeups/  projects/  certifications/  contact/');
      else if (command === 'pwd') line('/home/rumais/portfolio');
      else if (command === 'skills') { line('Sigma · YARA · Wazuh · CrowdStrike · SentinelOne\nAtomic Red Team · VECTR · MITRE ATT&CK · Ghidra'); link('View credentials',routes.certifications); }
      else if (command === 'matrix') {
        if (args[0] && !['on','off'].includes(args[0])) line('Usage: matrix on | matrix off');
        else line(`Matrix background ${setMatrixEnabled(args[0] === 'on' ? true : args[0] === 'off' ? false : !matrixEnabled) ? 'on' : 'off'}.`);
      }
      else if (command === 'projects') { projects.forEach((item,index) => line(`${String(index + 1).padStart(2,'0')} / ${item[0]}`)); link('Open all projects',routes.projects); }
      else if (command === 'project') {
        const index = Number(args[0]) - 1;
        if (Number.isInteger(index) && index >= 0 && index < projects.length) link(projects[index][0],routes.projects + '#' + projects[index][1]);
        else line(`Usage: project 1 through project ${projects.length}`);
      }
      else if (command === 'open' || command === 'cd') {
        if (routes[destination]) location.assign(routes[destination]);
        else line('Path not found. Type ls for available pages.');
      }
      else if (routes[command]) link('Open ' + command,routes[command]);
      else line('Command not found. Type help.');
    };
    form.addEventListener('submit', event => { event.preventDefault(); run(input.value); });
    form.parentElement.querySelectorAll('[data-terminal-command]').forEach(button => {
      button.addEventListener('click', () => run(button.dataset.terminalCommand));
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        historyIndex = Math.max(0, Math.min(history.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
        input.value = history[historyIndex] || '';
      }
      if (event.key === 'Tab') {
        const matches = commands.filter(item => item.startsWith(input.value.trim().toLowerCase()));
        if (matches.length === 1 && input.value.trim()) { event.preventDefault(); input.value = matches[0] + ' '; }
      }
    });
  });
  document.querySelectorAll('[data-matrix-rain]').forEach(matrix => {
    if (prefersReducedMotion) return;
    const columns = matrix.classList.contains('matrix-rain--site') ? 12 : 16;
    const glyphs = '01アイウエオカキクケコサシスセソタチツテト';
    for (let column = 0; column < columns; column += 1) {
      const stream = document.createElement('span');
      stream.className = 'matrix-rain__stream';
      stream.style.left = `${(column + 0.4) * 100 / columns}%`;
      stream.style.animationDelay = `${-((column * 2.7) % 18)}s`;
      stream.style.animationDuration = `${16 + (column % 5) * 3}s`;
      let seed = column * 31 + 17;
      stream.textContent = Array.from({length: 24}, () => {
        seed = (seed * 37 + 19) % 997;
        return glyphs[seed % glyphs.length];
      }).join('\n');
      matrix.append(stream);
    }
  });
})();
