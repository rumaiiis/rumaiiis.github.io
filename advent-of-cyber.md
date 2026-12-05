---
layout: page
title: Advent of Cyber
permalink: /writeups/advent-of-cyber/
description: TryHackMe Advent of Cyber day-by-day writeups.
---
{%- assign seasonal = site.posts | where: "writeup_type", "seasonal" | sort: "date" -%}
{%- assign groups = seasonal | group_by: "series" -%}
<nav class="crumbs" aria-label="Breadcrumb"><a href="{{ '/writeups/' | relative_url }}">Writeups</a><span>/</span><span aria-current="page">Advent of Cyber</span></nav>
<header class="page-hero">
  <p class="eyebrow">$ ls ./writeups/advent-of-cyber  # {{ seasonal.size }} posts</p>
  <h1>Advent of Cyber</h1>
  <p class="lede">TryHackMe's December events, written up one day at a time.</p>
</header>

{%- for g in groups -%}
<section class="room-group">
  <header class="room-group__head"><h2>{{ g.name }}</h2><p>{{ g.items.size }} days</p></header>
  <div class="rooms">
    {%- for post in g.items -%}
    <a class="room" href="{{ post.url | relative_url }}"><strong>{{ post.event_day }}</strong><span class="mono">{{ post.date | date: "%b %Y" }}</span></a>
    {%- endfor -%}
  </div>
</section>
{%- endfor -%}
