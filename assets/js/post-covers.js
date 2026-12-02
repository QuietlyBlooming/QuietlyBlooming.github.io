(function () {
  const helperUrl = new URL('photo-images.js', document.currentScript.src).href;
  import(helperUrl).then(function (photosAPI) {
  document.querySelectorAll('[data-cover-manifest]:not([data-initialized])').forEach(function (cover) {
    cover.dataset.initialized = 'true';
    photosAPI.loadAlbum(cover.dataset.coverManifest)
      .then(function (photos) {
        if (!photos.length) return;
        const image = cover.querySelector('img');
        cover.hidden = false;
        photosAPI.attachPreview(image, cover.dataset.coverBase, photos[0], function () { cover.hidden = true; });
      })
      .catch(function () { /* Keep the text entry usable if the album is unavailable. */ });
  });
  }).catch(function () { /* The article links remain available. */ });
})();
