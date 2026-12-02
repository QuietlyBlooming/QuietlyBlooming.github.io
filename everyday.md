---
layout: page
title: Everyday
permalink: /everyday/
---

<p class="category-intro">
Little moments, ordinary days, and the beauty of everyday life.
</p>

{% assign category_posts = site.categories.everyday %}

{% if category_posts and category_posts.size > 0 %}

<ul class="post-list post-list--illustrated">
  {% for post in category_posts %}
    <li>
      <span class="post-meta">
        {{ post.date | date: "%b %-d, %Y" }}
      </span>

      <a class="post-link" href="{{ post.url | relative_url }}">
        {{ post.title | escape }}
      </a>

      {% include post-cover.html post=post %}

      <div class="post-excerpt">
        {{ post.excerpt | strip_html }}
      </div>
    </li>
  {% endfor %}
</ul>

{% else %}

<p class="category-empty">
A collection of little moments, coming soon.
</p>

{% endif %}


<script src="{{ "/assets/js/post-covers.js" | relative_url }}" defer></script>
