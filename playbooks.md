---
layout: page
title: Playbooks
permalink: /writeups/playbooks/
description: Reusable security testing workflows from INE PTS and TCM PEH labs.
---
<nav class="crumbs" aria-label="Breadcrumb"><a href="{{ '/writeups/' | relative_url }}">Writeups</a><span>/</span><span aria-current="page">Playbooks</span></nav>
<header class="page-hero">
  <p class="eyebrow">$ ls ./playbooks  # 8 workflows</p>
  <h1>Playbooks</h1>
  <p class="lede">Topic-based notes from INE PTS and TCM PEH lab work, written as reusable workflows rather than challenge answers.</p>
</header>

<div class="coll-grid">
  <article class="card coll"><span class="chip">INE PTS</span><h3>SQL injection workflow</h3><p>Fingerprint parameters and request flow, confirm the behaviour by hand, and only then automate. Tell reflected input, boolean influence, error-based disclosure and database-backed behaviour apart before reaching for tools.</p><ul class="tags"><li>Manual probing</li><li>Controlled exploitation</li></ul></article>
  <article class="card coll"><span class="chip">INE PTS</span><h3>Burp Suite basics</h3><p>Use Burp to capture, replay, mutate and compare traffic. In the lab that meant working through hidden routes, debug parameters and replayed requests with Proxy, Repeater and Intruder until sensitive functionality showed up.</p><ul class="tags"><li>Proxy</li><li>Repeater</li><li>Intruder</li></ul></article>
  <article class="card coll"><span class="chip">INE PTS</span><h3>Scanning &amp; fingerprinting</h3><p>Go from host discovery to service and OS detection in layers. Correlate ICMP discovery, SYN results, service versions and OS signals before assuming which hosts are servers and which are clients.</p><ul class="tags"><li>fping</li><li>nmap -sS -sV -O</li></ul></article>
  <article class="card coll"><span class="chip">INE PTS</span><h3>Nessus validation</h3><p>Discover the target, profile its services, cut the plugin set down to reduce noise, then check critical findings by hand. The value is in proving exploitability, not in the scanner output itself.</p><ul class="tags"><li>Plugin tuning</li><li>Validation</li></ul></article>
  <article class="card coll"><span class="chip">INE PTS</span><h3>Null session enumeration</h3><p>Anonymous SMB access still leaks a lot. Find SMB services, test null sessions, enumerate shares and accounts, then confirm access with smbclient.</p><ul class="tags"><li>enum4linux</li><li>smbclient</li></ul></article>
  <article class="card coll"><span class="chip">PEH</span><h3>Kioptrix method</h3><p>Classic service-driven exploitation. Web disclosure, Samba fingerprinting and exploit research led to a foothold, with both the Metasploit and manual routes worked through.</p><ul class="tags"><li>nikto</li><li>Samba</li></ul></article>
  <article class="card coll"><span class="chip">PEH</span><h3>Blue notes</h3><p>A Windows fundamentals lab showing how service discovery, exploit selection and post-exploitation connect.</p><ul class="tags"><li>Windows</li><li>Post-exploitation</li></ul></article>
  <article class="card coll"><span class="chip">PEH</span><h3>Juice Shop workflow</h3><p>Modern web testing habits: map the app, watch client-side behaviour, find hidden features, and connect each bug to its risk.</p><ul class="tags"><li>OWASP</li><li>Client-side</li></ul></article>
</div>
