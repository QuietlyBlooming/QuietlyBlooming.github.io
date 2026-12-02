(function () {
  document.querySelectorAll('[data-cover-manifest]').forEach(function (cover) {
    fetch(cover.dataset.coverManifest)
      .then(function (response) {
        if (!response.ok) throw new Error('Cover manifest unavailable');
        return response.json();
      })
      .then(function (photos) {
        if (!Array.isArray(photos) || typeof photos[0] !== 'string') return;
        const image = cover.querySelector('img');
        image.addEventListener('error', function () { cover.hidden = true; });
        image.src = cover.dataset.coverBase + encodeURIComponent(photos[0]);
        cover.hidden = false;
      })
      .catch(function () { /* Keep the text entry usable if the album is unavailable. */ });
  });
})();
