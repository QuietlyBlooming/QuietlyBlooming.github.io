(function () {
  const helperUrl = new URL('photo-images.js', document.currentScript.src).href;
  import(helperUrl).then(function (photosAPI) {
  function setupGallery(gallery) {
    gallery.dataset.initialized = 'true';
    const lightbox = gallery.nextElementSibling;
    const image = lightbox.querySelector('.photo-lightbox-image');
    const previous = lightbox.querySelector('.photo-lightbox-prev');
    const next = lightbox.querySelector('.photo-lightbox-next');
    const count = lightbox.querySelector('.photo-lightbox-count');
    const status = lightbox.querySelector('.photo-lightbox-status');
    let photos = [];
    const thumbnails = [];
    let requestId = 0;
    let current = 0;
    let opener;
    let previousOverflow = '';
    function source(index) {
      return photosAPI.originalUrl(gallery.dataset.imageBase, photos[index]);
    }
    function show(index) {
      if (index < 0 || index >= photos.length) return;
      current = index;
      const request = ++requestId;
      status.textContent = 'Loading photograph…';
      image.alt = gallery.dataset.galleryName + ' photograph ' + (index + 1);
      const preview = photosAPI.previewSource(thumbnails[index], gallery.dataset.imageBase, photos[index]);
      if (preview) image.src = preview;
      else image.removeAttribute('src');
      const fullImage = new Image();
      fullImage.decoding = 'async';
      fullImage.onload = async function () {
        try { await fullImage.decode(); } catch (_) { /* onload already succeeded */ }
        if (request !== requestId || !lightbox.open) return;
        image.src = fullImage.src;
        status.textContent = '';
      };
      fullImage.onerror = function () {
        if (request !== requestId || !lightbox.open) return;
        status.textContent = 'Full-size photograph unavailable. You can still browse the album.';
      };
      fullImage.src = source(index);
      count.textContent = (index + 1) + ' / ' + photos.length;
      previous.setAttribute('aria-disabled', String(index === 0));
      next.setAttribute('aria-disabled', String(index === photos.length - 1));
    }
    previous.addEventListener('click', function () { show(current - 1); });
    next.addEventListener('click', function () { show(current + 1); });
    lightbox.querySelector('.photo-lightbox-close').addEventListener('click', function () {
      lightbox.close();
    });
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(current + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    lightbox.addEventListener('close', function () {
      requestId++;
      document.body.style.overflow = previousOverflow;
      image.removeAttribute('src');
      status.textContent = '';
      if (opener) opener.focus({ preventScroll: true });
    });
    photosAPI.loadAlbum(gallery.dataset.manifest)
      .then(function (items) {
        photos = items;
        gallery.replaceChildren();
        if (!photos.length) {
          const empty = document.createElement('p');
          empty.className = 'gallery-loading';
          empty.textContent = 'Photographs coming soon.';
          gallery.appendChild(empty);
        }
        photos.forEach(function (filename, index) {
          const figure = document.createElement('figure');
          const button = document.createElement('button');
          const thumbnail = document.createElement('img');
          figure.className = 'photo-gallery-item';
          button.type = 'button';
          button.className = 'photo-gallery-trigger';
          button.setAttribute('aria-label', 'View photograph ' + (index + 1) + ' larger');
          thumbnail.alt = gallery.dataset.galleryName + ' photograph ' + (index + 1);
          thumbnails.push(thumbnail);
          button.addEventListener('click', function () {
            opener = button;
            previousOverflow = document.body.style.overflow;
            show(index);
            lightbox.showModal();
            document.body.style.overflow = 'hidden';
          });
          button.appendChild(thumbnail);
          figure.appendChild(button);
          gallery.appendChild(figure);
          photosAPI.attachPreview(thumbnail, gallery.dataset.imageBase, photos[index]);
        });
      })
      .catch(function () {
        gallery.innerHTML = '<p class="gallery-error">Photographs could not be loaded.</p>';
      });
  }
  function init() {
    document.querySelectorAll('.photo-gallery:not([data-initialized])').forEach(setupGallery);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  }).catch(function () {
    document.querySelectorAll('.photo-gallery:not([data-initialized])').forEach(function (gallery) {
      gallery.innerHTML = '<p class="gallery-error">Photographs could not be loaded. Please refresh to try again.</p>';
    });
  });
})();
