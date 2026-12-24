// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 AGENT-047185 (JD)

// Addon for img-system.css: GLightbox galleries
// - images inside a <div class="z-gallery"> scroll together, and only together
// - an image outside any gallery opens alone (no scrolling through the page)
// - <div class="z-gallery" data-gallery="name"> links every block sharing
//   the same name into one gallery
// An explicit data-gallery="name" on an image is always kept.

function zGallery() {
  let n = 0;

  document.querySelectorAll(".z-gallery").forEach(gallery => {
    const id = gallery.dataset.gallery || "z-gallery-" + (++n);
    gallery.querySelectorAll("a.glightbox:not([data-gallery])").forEach(link => {
      link.dataset.gallery = id;
    });
  });

  document.querySelectorAll("a.glightbox:not([data-gallery])").forEach(link => {
    link.dataset.gallery = "z-solo-" + (++n);
  });
}

// compatible with "navigation.instant" if enabled later
if (typeof document$ !== "undefined") {
  document$.subscribe(zGallery);
} else {
  document.addEventListener("DOMContentLoaded", zGallery);
}
