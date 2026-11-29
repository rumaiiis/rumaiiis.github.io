---
layout: page
title: Blog
permalink: /blog/
description: Technical posts on detection engineering, DFIR, SOC operations, and security tooling by Rumais.
---
{%- assign blog_posts = site.posts | where: "writeup_type", "blog" -%}
<header class="page-hero">
  <p class="eyebrow">$ ls ./blog  # {{ blog_posts.size }} posts</p>
  <h1>Blog</h1>
  <p class="lede">Technical writing on detection engineering, incident response, security operations, and the tools I build. No fluff, no marketing -- just methods and evidence.</p>
</header>

<section class="section section--tight">
  <div class="coll-grid">
    {%- for post in blog_posts -%}
    <a class="card coll" href="{{ post.url | relative_url }}">
      <span class="chip">{{ post.series | default: post.platform }}</span>
      <h3>{{ post.title }}</h3>
      <p class="muted">{{ post.date | date: "%-d %B %Y" }}</p>
      <p>{{ post.content | strip_html | truncatewords: 30 }}</p>
      <span class="link-arrow">Read <span aria-hidden="true">&rarr;</span></span>
    </a>
    {%- endfor -%}
  </div>
</section>
