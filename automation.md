---
layout: page
title: Automation
permalink: /writeups/automation/
description: Small Bash and Python helpers for recon and lab workflows.
---
<nav class="crumbs" aria-label="Breadcrumb"><a href="{{ '/writeups/' | relative_url }}">Writeups</a><span>/</span><span aria-current="page">Automation</span></nav>
<header class="page-hero">
  <p class="eyebrow">$ ls ./scripts</p>
  <h1>Automation</h1>
  <p class="lede">Small scripts I wrote to cut repetitive work in labs. My production tooling (log collectors, MISP automation, ATT&amp;CK remapping, rule sync) is summarised on the <a href="{{ '/projects/' | relative_url }}#detection-tooling">work page</a>.</p>
</header>

<div class="coll-grid">
  <article class="card coll"><span class="chip">Bash</span><h3>Ping sweep helper</h3><p>Fast live-host discovery for small lab networks before deeper port and service enumeration.</p><p class="mono muted small">PEH/bash-scripting/ping-sweep.sh</p></article>
  <article class="card coll"><span class="chip">Python</span><h3>Port scanner</h3><p>A small socket-based scanner written as Python practice: target iteration, connection handling and readable output.</p><p class="mono muted small">PEH/python/port-scanner</p></article>
  <article class="card coll"><span class="chip">Bash</span><h3>Subdomain enumeration</h3><p>Wrappers for wordlist-driven recon and repetitive enumeration in web labs.</p><p class="mono muted small">PEH/web-app/sub-domain-enum</p></article>
  <article class="card coll"><span class="chip">Python</span><h3>PacketWhisper review</h3><p>A review of a DNS data-exfiltration PoC from the PTS course. Good practice in reading unfamiliar security tooling.</p><p class="mono muted small">ine-PTS/Data-Exfiltration</p></article>
</div>
