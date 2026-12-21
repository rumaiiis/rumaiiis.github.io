---
layout: page
title: Credentials
permalink: /certifications/
description: Certifications, skills, tooling and training.
---
<header class="page-hero">
  <p class="eyebrow">$ ls /opt/certs  # {{ site.data.certs.size }} certifications</p>
  <h1>Credentials &amp; skills</h1>
  <p class="lede">Certifications, the platforms I work in every day, and the training and events that shaped how I work.</p>
</header>

<div class="cert-grid">
  {%- for c in site.data.certs -%}
  {%- if c.url -%}<a class="card cert{% if c.featured %} cert--featured{% endif %}" href="{% if c.url contains '://' %}{{ c.url }}{% else %}{{ c.url | relative_url }}{% endif %}" target="_blank" rel="noopener noreferrer">{%- else -%}<div class="card cert">{%- endif -%}
    <div class="cert__top">
      {%- if c.logo != "" -%}<img src="{{ c.logo | relative_url }}" alt="" width="40" height="40">{%- else -%}<span class="cert__ph mono" aria-hidden="true">{{ c.code | slice: 0, 3 }}</span>{%- endif -%}
      <span class="mono cert__yr">{{ c.year }}</span>
    </div>
    <strong class="cert__code">{{ c.code }}</strong>
    <span class="cert__name">{{ c.name }}</span>
    <span class="cert__issuer">{{ c.issuer }}{% if c.url %} · {{ c.link_text | default: "Verify on Credly" }} ↗{% endif %}</span>
  {%- if c.url -%}</a>{%- else -%}</div>{%- endif -%}
  {%- endfor -%}
</div>

<section class="section section--tight">
  <header class="sec-head"><p class="sec-head__idx mono">$ which --all tools</p><h2>What I work with</h2></header>
  <div class="stack">
    <div class="stack__row"><h3>Detection &amp; SIEM</h3><ul class="tags tags--lg"><li>Wazuh</li><li>Microsoft Sentinel</li><li>Sigma</li><li>YARA</li><li>KQL</li><li>MISP</li><li>Azure Defender</li></ul></div>
    <div class="stack__row"><h3>EDR / XDR</h3><ul class="tags tags--lg"><li>CrowdStrike</li><li>SentinelOne</li><li>Wazuh agents</li></ul></div>
    <div class="stack__row"><h3>Adversary emulation</h3><ul class="tags tags--lg"><li>Atomic Red Team</li><li>VECTR</li><li>OpenAEV</li><li>MITRE ATT&amp;CK</li></ul></div>
    <div class="stack__row"><h3>Offensive &amp; analysis</h3><ul class="tags tags--lg"><li>Burp Suite</li><li>Metasploit</li><li>Nmap</li><li>Nessus</li><li>SQLMap</li><li>Gobuster</li><li>Wireshark</li><li>Ghidra</li><li>Maltego</li><li>Hydra</li></ul></div>
    <div class="stack__row"><h3>Languages &amp; OS</h3><ul class="tags tags--lg"><li>Python</li><li>Bash</li><li>PowerShell</li><li>C/C++</li><li>Linux</li><li>Windows</li></ul></div>
  </div>
</section>

<section class="section section--tight split">
  <div>
    <header class="sec-head"><p class="sec-head__idx mono">$ cat training.txt</p><h2>Courses</h2></header>
    <ul class="bullets">
      <li>Practical Ethical Hacking, TCM Security</li>
      <li>Penetration Testing Student, INE</li>
      <li>CEH, Redteam Hacker Academy</li>
      <li>The Complete Cyber Security Course Vol. 1: Hackers Exposed, StationX</li>
      <li>Ongoing practice on TryHackMe and Hack The Box</li>
    </ul>
  </div>
  <div>
    <header class="sec-head"><p class="sec-head__idx mono">$ cat events.txt</p><h2>Community</h2></header>
    <ul class="bullets">
      <li>Red Team Security Summit 2020, including the Cyber Red Teaming and Art of Ethical Hacking workshop</li>
      <li>Cyber Security and Career Awareness workshop, ISOEH</li>
      <li>Cyber Sanjivani competition, Surat City Police &amp; Cyber Suraksha Setu</li>
      <li>"The Four Horsemen of Risk Management", Wild West Hackin' Fest</li>
    </ul>
  </div>
</section>
