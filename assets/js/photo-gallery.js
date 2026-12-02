(function () {
  function setupGallery(gallery) {
    gallery.dataset.initialized = 'true';
    const lightbox = gallery.nextElementSibling;
    const image = lightbox.querySelector('.photo-lightbox-image');
    const previous = lightbox.querySelector('.photo-lightbox-prev');
    const next = lightbox.querySelector('.photo-lightbox-next');
    const count = lightbox.querySelector('.photo-lightbox-count');
    const status = lightbox.querySelector('.photo-lightbox-status');
    let photos = [];
    let current = 0;
    let opener;
    let previousOverflow = '';
    function source(index) {
      return gallery.dataset.imageBase + encodeURIComponent(photos[index]);
    }
    function show(index) {
      if (index < 0 || index >= photos.length) return;
      current = index;
      status.textContent = 'Loading photograph…';
      image.alt = gallery.dataset.galleryName + ' photograph ' + (index + 1);
      image.src = source(index);
      count.textContent = (index + 1) + ' / ' + photos.length;
      previous.setAttribute('aria-disabled', String(index === 0));
      next.setAttribute('aria-disabled', String(index === photos.length - 1));
      if (index + 1 < photos.length) {
        const preload = new Image();
        preload.src = source(index + 1);
      }
    }
    image.addEventListener('load', function () { status.textContent = ''; });
    image.addEventListener('error', function () {
      status.textContent = 'This photograph could not be loaded. You can still browse the others.';
    });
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
      document.body.style.overflow = previousOverflow;
      image.removeAttribute('src');
      status.textContent = '';
      if (opener) opener.focus({ preventScroll: true });
    });
    fetch(gallery.dataset.manifest)
      .then(function (response) {
        if (!response.ok) throw new Error('Gallery list could not be loaded.');
        return response.json();
      })
      .then(function (items) {
        if (!Array.isArray(items) || items.some(function (item) { return typeof item !== 'string'; })) {
          throw new Error('Invalid gallery list.');
        }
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
          thumbnail.src = source(index);
          thumbnail.alt = gallery.dataset.galleryName + ' photograph ' + (index + 1);
          thumbnail.loading = 'lazy';
          thumbnail.decoding = 'async';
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
})();
