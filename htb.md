---
layout: page
title: Hack The Box
permalink: /writeups/htb/
description: Selected Hack The Box writeups focused on methodology.
---
<nav class="crumbs" aria-label="Breadcrumb"><a href="{{ '/writeups/' | relative_url }}">Writeups</a><span>/</span><span aria-current="page">Hack The Box</span></nav>
<header class="page-hero">
  <p class="eyebrow">$ cat ./writeups/htb/*</p>
  <h1>Hack The Box</h1>
  <p class="lede">Selected HTB notes rewritten as writeups that focus on method rather than challenge answers.</p>
</header>

<article class="card longform">
  <div class="longform__head"><h2>Oopsie</h2><ul class="tags"><li>Web exploitation</li><li>Broken access control</li><li>PrivEsc</li></ul></div>
  <dl class="phases">
    <div><dt>Overview</dt><dd>A compact web box that rewards methodical endpoint discovery, careful session handling and practical abuse after login.</dd></div>
    <div><dt>Recon</dt><dd>Enumeration found a public web app with functionality split across standard and hidden routes. The way in came from checking exposed functionality, response behaviour and access-control assumptions, not blind brute forcing.</dd></div>
    <div><dt>Initial access</dt><dd>The foothold came from weak authorisation logic. Once I understood how the app tracked identity and role, I could move from a low-privilege workflow into an admin path.</dd></div>
    <div><dt>Privilege escalation</dt><dd>With authenticated access, the next step was an upload or execution path that gave code execution, followed by escalation through local weaknesses.</dd></div>
    <div><dt>Defender's note</dt><dd>Broken access control often does more damage than any single vulnerable endpoint. Session trust, role validation and server-side authorisation all have to be enforced explicitly.</dd></div>
  </dl>
</article>
