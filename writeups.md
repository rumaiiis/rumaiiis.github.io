---
layout: page
title: Writeups
permalink: /writeups/
description: TryHackMe, Hack The Box and seasonal challenge writeups, plus playbooks and automation notes.
---
{%- assign rooms = site.data.tryhackme_rooms | where: "kind", "room" -%}
{%- assign seasonal = site.posts | where: "writeup_type", "seasonal" -%}
<header class="page-hero">
  <p class="eyebrow">$ tree ./writeups  # {{ rooms.size | plus: site.posts.size }} entries</p>
  <h1>Writeups &amp; field notes</h1>
  <p class="lede">Lab notes from TryHackMe, Hack The Box and seasonal events, plus reusable playbooks. The focus is on method and evidence, not flag answers.</p>
</header>

<section class="section section--tight">
  <header class="sec-head sec-head--row">
    <div><p class="sec-head__idx mono">$ ls ./tryhackme</p><h2>{{ rooms.size }} rooms by track</h2></div>
    <a class="link-arrow" href="{{ '/writeups/tryhackme/' | relative_url }}">Search the archive <span aria-hidden="true">→</span></a>
  </header>
  {% include tracks.html %}
</section>

<section class="section section--tight">
  <header class="sec-head"><p class="sec-head__idx mono">$ ls ./collections</p><h2>More notes</h2></header>
  <div class="coll-grid">
    <a class="card coll" href="{{ '/writeups/advent-of-cyber/' | relative_url }}"><span class="chip">Seasonal</span><h3>Advent of Cyber</h3><p>{{ seasonal.size }} day-by-day posts across the 2019, 2020 and 2021 events.</p><span class="link-arrow">Open <span aria-hidden="true">→</span></span></a>
    <a class="card coll" href="{{ '/writeups/htb/' | relative_url }}"><span class="chip">Hack The Box</span><h3>HTB writeups</h3><p>Selected boxes rewritten around methodology, not answers.</p><span class="link-arrow">Open <span aria-hidden="true">→</span></span></a>
    <a class="card coll" href="{{ '/writeups/playbooks/' | relative_url }}"><span class="chip">Reusable</span><h3>Playbooks</h3><p>Repeatable workflows distilled from INE PTS and TCM PEH labs.</p><span class="link-arrow">Open <span aria-hidden="true">→</span></span></a>
    <a class="card coll" href="{{ '/writeups/automation/' | relative_url }}"><span class="chip">Tooling</span><h3>Automation</h3><p>Small Bash and Python helpers for recon and lab speed.</p><span class="link-arrow">Open <span aria-hidden="true">→</span></span></a>
  </div>
</section>
