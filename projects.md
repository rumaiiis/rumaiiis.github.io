---
layout: page
title: Work
permalink: /projects/
description: Detection engineering, SIEM engineering, purple teaming and security research case studies by Rumais.
---
{%- assign P = site.data.projects -%}
<header class="page-hero">
  <p class="eyebrow">$ ls -la ./work  # {{ P.size }} case studies</p>
  <h1>Selected work</h1>
  <p class="lede">What I've built, tested and investigated across detection engineering, incident response, adversary validation, security operations and offensive research. Client work is described by industry only. Rules and code shown are rewritten generically.</p>
</header>

<div class="filters" role="toolbar" aria-label="Filter case studies">
  <button type="button" class="filter is-on" data-filter="all" aria-pressed="true">All <span>{{ P.size }}</span></button>
  <button type="button" class="filter" data-filter="detection" aria-pressed="false">Detection <span>{{ P | where: "group", "detection" | size }}</span></button>
  <button type="button" class="filter" data-filter="response" aria-pressed="false">IR &amp; DFIR <span>{{ P | where: "group", "response" | size }}</span></button>
  <button type="button" class="filter" data-filter="validation" aria-pressed="false">Validation <span>{{ P | where: "group", "validation" | size }}</span></button>
  <button type="button" class="filter" data-filter="operations" aria-pressed="false">Operations <span>{{ P | where: "group", "operations" | size }}</span></button>
  <button type="button" class="filter" data-filter="offensive" aria-pressed="false">Offensive &amp; research <span>{{ P | where: "group", "offensive" | size }}</span></button>
  <button type="button" class="filter" data-filter="tooling" aria-pressed="false">Open-source tools <span>{{ P | where: "group", "tooling" | size }}</span></button>
</div>

<div class="work-grid work-grid--full" data-filter-grid>
  {%- for p in P -%}{% include project-card.html p=p full=true %}{%- endfor -%}
</div>
