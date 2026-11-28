---
layout: default
title: Rumais · Detection Engineer & Incident Responder
description: Detection engineering, incident response and DFIR, SIEM engineering and purple teaming. 750+ custom detection rules for 15+ enterprise clients.
---
{%- assign rooms = site.data.tryhackme_rooms | where: "kind", "room" -%}
{%- assign writeup_total = rooms.size | plus: site.posts.size -%}
{%- assign featured = site.data.projects | where: "featured", true -%}

<section class="hero">
  <div class="wrap hero__grid">
    <div class="hero__copy term">
      <div class="term__bar"><span>~/ — bash — 80×24</span><span class="t-dim">tty1</span></div>
      <div class="term__body">
        <p class="boot t-dim">Last login: <span data-now>Sun Nov 29 09:41:07</span> on tty1</p>
        <p class="prompt"><span class="t-green">rumais@soc</span>:<span class="t-cyan">~</span>$ <span class="cmd">figlet -f "ANSI Shadow" rumais</span></p>
<pre class="ascii" aria-hidden="true">██████╗ ██╗   ██╗███╗   ███╗ █████╗ ██╗███████╗
██╔══██╗██║   ██║████╗ ████║██╔══██╗██║██╔════╝
██████╔╝██║   ██║██╔████╔██║███████║██║███████╗
██╔══██╗██║   ██║██║╚██╔╝██║██╔══██║██║╚════██║
██║  ██║╚██████╔╝██║ ╚═╝ ██║██║  ██║██║███████║
╚═╝  ╚═╝ ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝╚═╝╚══════╝</pre>
        <p class="prompt"><span class="t-green">rumais@soc</span>:<span class="t-cyan">~</span>$ <span class="cmd">whoami --role</span></p>
        <h1><span class="sr-only">Rumais, </span>Cyber Threat Detection Engineer <span class="t-dim">&amp;</span> Incident Responder</h1>
        <p class="prompt"><span class="t-green">rumais@soc</span>:<span class="t-cyan">~</span>$ <span class="cmd">cat about.txt</span></p>
        <p class="lede">I turn attacker behaviour into detections that fire. Four years in a managed CSOC: <b>750+</b> custom rules across Wazuh, Sigma, YARA and Microsoft Sentinel, plus incident triage, scoping and root-cause analysis for <b>15+</b> enterprise clients.</p>
        <p class="prompt"><span class="t-green">rumais@soc</span>:<span class="t-cyan">~</span>$ <span class="cmd">ls ./next</span></p>
        <div class="hero__cta">
          <a class="btn btn--primary" href="{{ '/projects/' | relative_url }}">[ ./view_work ]</a>
          <a class="btn btn--ghost" href="{{ '/contact/' | relative_url }}">[ ./contact ]</a>
          <a class="btn btn--ghost" href="https://www.linkedin.com/in/rumais-pp/" target="_blank" rel="noopener noreferrer">[ linkedin ↗ ]</a>
        </div>
        <p class="prompt"><span class="t-green">rumais@soc</span>:<span class="t-cyan">~</span>$ <span class="cursor" aria-hidden="true"></span></p>
      </div>
    </div>

    <div class="feed" aria-label="Simulated detection pipeline">
      <div class="feed__bar">
        <span class="feed__dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="mono">detections.live</span>
        <span class="feed__tag">simulated</span>
      </div>
      <div class="feed__meta mono">
        <span>events <b data-feed-events>0</b></span>
        <span>matched <b class="t-accent" data-feed-hits>0</b></span>
        <span>rules loaded <b>750+</b></span>
      </div>
      <ol class="feed__rows" data-feed aria-hidden="true"></ol>
      <p class="feed__foot mono">Sample telemetry, not client data. Matches show how a rule maps behaviour to ATT&amp;CK.</p>
    </div>
  </div>
</section>

<section class="stats" aria-label="At a glance">
  <div class="wrap stats__grid">
    <div><strong>750<span>+</span></strong><span>custom detection rules shipped</span></div>
    <div><strong>15<span>+</span></strong><span>enterprise clients protected</span></div>
    <div><strong>11</strong><span>missed attack paths found in one bank purple-team engagement</span></div>
    <div><strong>{{ writeup_total }}</strong><span>published lab writeups</span></div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <header class="sec-head">
      <p class="sec-head__idx mono">$ cat capabilities.md</p>
      <h2>Catch it early. Contain it fast. Make sure it can't happen twice.</h2>
    </header>
    <div class="caps">
      <article class="cap">
        <span class="cap__n mono">A</span>
        <h3>Detection engineering</h3>
        <p>Rules built from real attacker behaviour and the telemetry a SOC actually has, tuned until analysts trust them.</p>
        <p class="cap__tools mono">Sigma · Wazuh XML · YARA · KQL</p>
      </article>
      <article class="cap">
        <span class="cap__n mono">B</span>
        <h3>SIEM engineering</h3>
        <p>Custom Wazuh decoders for products that ship without one, from OT sensors to PAM vaults and Kubernetes.</p>
        <p class="cap__tools mono">Wazuh · Sentinel · MISP</p>
      </article>
      <article class="cap">
        <span class="cap__n mono">C</span>
        <h3>Purple teaming</h3>
        <p>Run the attack, watch what the defences see, then close the gaps. Every test is mapped to ATT&amp;CK.</p>
        <p class="cap__tools mono">Atomic Red Team · VECTR · OpenAEV</p>
      </article>
      <article class="cap">
        <span class="cap__n mono">D</span>
        <h3>Incident response &amp; DFIR</h3>
        <p>Triage, scoping, containment advice and root-cause analysis. Compromise assessments, Windows artefacts and malware triage.</p>
        <p class="cap__tools mono">GCFA · Event logs · Ghidra</p>
      </article>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <header class="sec-head sec-head--row">
      <div>
        <p class="sec-head__idx mono">$ ls ./work --featured</p>
        <h2>From telemetry to defence.</h2>
      </div>
      <a class="link-arrow" href="{{ '/projects/' | relative_url }}">All {{ site.data.projects.size }} case studies <span aria-hidden="true">→</span></a>
    </header>
    <div class="work-grid">
      {%- for p in featured -%}{% include project-card.html p=p %}{%- endfor -%}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap rule-show">
    <div class="rule-show__copy">
      <p class="sec-head__idx mono">$ cat ./lab/ai_agent_offensive_tooling.yml</p>
      <h2>What a rule looks like.</h2>
      <p>Offensive AI agents such as HexStrike and PentAGI drive real recon tools on a host, fast and in sequence. That pattern is what gives them away.</p>
      <p>This is a generic example written for this site, not a client rule. It pairs an exact framework fingerprint with a behaviour that holds even if the agent is renamed.</p>
      <ul class="checks">
        <li>Mapped to ATT&amp;CK T1595 and T1059</li>
        <li>Layered: indicator plus behaviour</li>
        <li>False positives documented up front</li>
      </ul>
    </div>
    <figure class="code">
      <figcaption class="code__bar"><span class="mono">ai_agent_offensive_tooling.yml</span><span class="feed__tag">sigma</span></figcaption>
<pre><code><span class="k">title:</span> Offensive AI Agent Framework Driving Recon Tools
<span class="k">id:</span> <span class="s">7f3c2a91-4e0b-4c55-9a1d-2b8e6f0c1d42</span>
<span class="k">status:</span> experimental
<span class="k">description:</span> Detects known AI pentest agent servers, or a
  Python parent launching offensive tooling directly
<span class="k">tags:</span>
  - <span class="s">attack.reconnaissance</span>
  - <span class="s">attack.t1595</span>
  - <span class="s">attack.execution</span>
  - <span class="s">attack.t1059.006</span>
<span class="k">logsource:</span>
  <span class="k">category:</span> process_creation
  <span class="k">product:</span> linux
<span class="k">detection:</span>
  <span class="k">framework:</span>
    <span class="k">CommandLine|contains:</span>
      - <span class="s">'hexstrike_server.py'</span>
      - <span class="s">'hexstrike_mcp.py'</span>
      - <span class="s">'pentagi'</span>
  <span class="k">agent_parent:</span>
    <span class="k">ParentImage|endswith:</span>
      - <span class="s">'/python3'</span>
      - <span class="s">'/python'</span>
  <span class="k">recon_tools:</span>
    <span class="k">Image|endswith:</span>
      - <span class="s">'/nmap'</span>
      - <span class="s">'/nuclei'</span>
      - <span class="s">'/sqlmap'</span>
      - <span class="s">'/ffuf'</span>
      - <span class="s">'/gobuster'</span>
  <span class="k">condition:</span> framework or (agent_parent and recon_tools)
<span class="k">falsepositives:</span>
  - Authorised penetration tests and lab automation
<span class="k">level:</span> <span class="t-warn">high</span></code></pre>
    </figure>
  </div>
</section>

<section class="section">
  <div class="wrap split">
    <div>
      <header class="sec-head">
        <p class="sec-head__idx mono">$ tail experience.log</p>
        <h2>Where I've done it.</h2>
      </header>
      <ol class="tl tl--compact">
        {%- for e in site.data.experience -%}
        <li class="tl__item{% if e.kind == 'education' %} tl__item--edu{% endif %}">
          <span class="tl__date mono">{{ e.dates }}</span>
          <div><strong>{{ e.role }}</strong><span>{{ e.org }} · {{ e.place }}</span></div>
        </li>
        {%- endfor -%}
      </ol>
      <a class="link-arrow" href="{{ '/experience/' | relative_url }}">Full experience <span aria-hidden="true">→</span></a>
    </div>
    <div>
      <header class="sec-head">
        <p class="sec-head__idx mono">$ ls /opt/certs</p>
        <h2>Certified, and still practising.</h2>
      </header>
      <ul class="cert-list">
        {%- for c in site.data.certs -%}
        <li><span class="cert-list__code mono">{{ c.code }}</span><span class="cert-list__name">{{ c.name }}</span><span class="cert-list__yr mono">{{ c.year }}</span></li>
        {%- endfor -%}
      </ul>
      <a class="link-arrow" href="{{ '/certifications/' | relative_url }}">Credentials &amp; skills <span aria-hidden="true">→</span></a>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <header class="sec-head sec-head--row">
      <div>
        <p class="sec-head__idx mono">$ tree ./writeups -L 1</p>
        <h2>{{ writeup_total }} labs, written up.</h2>
      </div>
      <a class="link-arrow" href="{{ '/writeups/' | relative_url }}">Open the archive <span aria-hidden="true">→</span></a>
    </header>
    {% include tracks.html %}
  </div>
</section>

<section class="cta">
  <div class="wrap cta__inner">
    <h2>Need detections that hold up against real attackers?</h2>
    <p>I'm open to detection engineering, incident response, SIEM engineering and purple-team roles.</p>
    <div class="hero__cta">
      <a class="btn btn--primary" href="{{ '/contact/' | relative_url }}">[ ./contact.sh ]</a>
      <a class="btn btn--ghost" href="https://www.linkedin.com/in/rumais-pp/" target="_blank" rel="noopener noreferrer">[ linkedin ↗ ]</a>
    </div>
  </div>
</section>
