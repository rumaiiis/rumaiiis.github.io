---
layout: page
title: Experience
permalink: /experience/
description: Roles in detection engineering, SOC operations, penetration testing and network engineering.
---
<header class="page-hero">
  <p class="eyebrow">$ cat experience.log</p>
  <h1>Experience</h1>
  <p class="lede">From network engineering to web app testing to four years writing detections in a managed CSOC. Each role pushed me further toward the defensive side of attacks.</p>
</header>

<ol class="tl">
  {%- for e in site.data.experience -%}
  <li class="tl__item{% if e.kind == 'education' %} tl__item--edu{% endif %}">
    <span class="tl__date mono">{{ e.dates }}</span>
    <article class="card tl__card">
      <p class="tl__kind mono">{% if e.kind == 'education' %}Education{% else %}{{ e.place }}{% endif %}</p>
      <h2>{{ e.role }}</h2>
      <p class="tl__org">{{ e.org }}</p>
      {%- if e.points.size > 0 -%}
      <ul class="bullets">{% for pt in e.points %}<li>{{ pt }}</li>{% endfor %}</ul>
      {%- endif -%}
    </article>
  </li>
  {%- endfor -%}
</ol>
