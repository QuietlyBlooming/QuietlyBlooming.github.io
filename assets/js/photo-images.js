// Shared by album grids and covers. Old galleries work without previews.json.
const albums = new Map();
export function loadAlbum(manifestUrl) {
  if (!albums.has(manifestUrl)) {
    const request = fetch(manifestUrl).then(function (response) {
      if (!response.ok) throw new Error('Gallery list could not be loaded.');
      return response.json();
    });
    const metadata = fetch(new URL('previews.json', new URL(manifestUrl, location.href)))
      .then(function (response) { return response.ok ? response.json() : {}; })
      .catch(function () { return {}; });
    albums.set(manifestUrl, Promise.all([request, metadata]).then(function ([photos, previews]) {
      if (!Array.isArray(photos) || photos.some(function (name) { return typeof name !== 'string'; })) {
        throw new Error('Invalid gallery list.');
      }
      return photos.map(function (name) {
        const meta = previews && previews[name];
        return { name, width: meta && meta.width, height: meta && meta.height,
          variants: meta && Array.isArray(meta.variants) ? meta.variants : [] };
      });
    }));
  }
  return albums.get(manifestUrl);
}
export function originalUrl(base, photo) { return base + encodeURIComponent(photo.name); }
function previewUrl(base, file) { return base + file.split('/').map(encodeURIComponent).join('/'); }
const pending = new WeakMap();
const observer = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      const start = pending.get(entry.target);
      observer.unobserve(entry.target);
      pending.delete(entry.target);
      if (start) start();
    }
  });
}, { rootMargin: '900px 0px' }) : null;

export function attachPreview(image, base, photo, onFailure) {
  if (photo.width && photo.height) {
    image.width = photo.width;
    image.height = photo.height;
  }
  image.decoding = 'async';
  // Only reserve ratio; retain the site's existing dimensions and object-fit.
  function start() {
    let triedOriginal = false;
    image.addEventListener('error', function () {
      if (!triedOriginal && photo.variants.length) {
        triedOriginal = true;
        image.removeAttribute('srcset');
        image.src = originalUrl(base, photo);
      } else if (onFailure) onFailure();
    });
    if (photo.variants.length) {
      image.sizes = Math.ceil(image.getBoundingClientRect().width || 720) + 'px';
      image.srcset = photo.variants.map(function (v) { return previewUrl(base, v.file) + ' ' + v.width + 'w'; }).join(', ');
      image.src = previewUrl(base, photo.variants[0].file);
      if ('ResizeObserver' in window) {
        new ResizeObserver(function () {
          const width = image.getBoundingClientRect().width;
          if (width) image.sizes = Math.ceil(width) + 'px';
        }).observe(image);
      }
    } else image.src = originalUrl(base, photo);
  }
  if (observer) {
    pending.set(image, start);
    observer.observe(image);
  } else start();
}
export function previewSource(image, base, photo) {
  return image && (image.currentSrc || image.getAttribute('src')) ||
    (photo.variants.length ? previewUrl(base, photo.variants[0].file) : '');
}
