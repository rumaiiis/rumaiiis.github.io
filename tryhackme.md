---
layout: page
title: TryHackMe
permalink: /writeups/tryhackme/
description: Searchable archive of TryHackMe room writeups grouped by track.
---
{%- assign cats = "linux-privesc,web-apps,recon-fundamentals,windows-ad,challenge-labs,seasonal-events" | split: "," -%}
{%- assign all = site.data.tryhackme_rooms -%}
<nav class="crumbs" aria-label="Breadcrumb"><a href="{{ '/writeups/' | relative_url }}">Writeups</a><span>/</span><span aria-current="page">TryHackMe</span></nav>
<header class="page-hero">
  <p class="eyebrow">$ find ./writeups/tryhackme  # {{ all.size }} entries</p>
  <h1>TryHackMe archive</h1>
  <p class="lede">Every room I've written up, grouped by track. Search by name or filter by track.</p>
</header>

<div class="archive-bar">
  <label class="search">
    <span class="sr-only">Search rooms</span>
    <input type="search" id="room-search" placeholder="Search rooms, e.g. kenobi, privesc, sql" autocomplete="off">
  </label>
  <div class="filters" role="toolbar" aria-label="Filter by track">
    <button type="button" class="filter is-on" data-room-filter="all" aria-pressed="true">All <span>{{ all.size }}</span></button>
    {%- for c in cats -%}
    {%- assign items = all | where: "category", c -%}{%- assign f = items | first -%}
    <button type="button" class="filter" data-room-filter="{{ c }}" aria-pressed="false">{{ f.category_title }} <span>{{ items.size }}</span></button>
    {%- endfor -%}
  </div>
  <p class="archive-count mono" id="room-count" role="status">{{ all.size }} shown</p>
</div>

{%- for c in cats -%}
{%- assign items = all | where: "category", c | sort: "display_name" -%}{%- assign f = items | first -%}
<section class="room-group" id="{{ c }}" data-room-group="{{ c }}">
  <header class="room-group__head"><h2>{{ f.category_title }}</h2><p>{{ f.category_description }}</p></header>
  <div class="rooms">
    {%- for r in items -%}
    <a class="room" href="{{ r.url | relative_url }}" data-room data-cat="{{ c }}" data-name="{{ r.display_name | downcase }} {{ r.slug }} {{ f.category_title | downcase }}">
      <strong>{{ r.display_name }}</strong>
      <span class="mono">{% if r.kind == 'series' %}{{ r.markdown_count }} days{% else %}{{ r.note_count | plus: r.markdown_count | plus: r.docx_count }} notes{% endif %} · {{ r.coverage }}</span>
    </a>
    {%- endfor -%}
  </div>
</section>
{%- endfor -%}
<p class="empty" id="room-empty" hidden>No rooms match that search.</p>
