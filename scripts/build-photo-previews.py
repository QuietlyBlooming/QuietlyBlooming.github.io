"""Run from any directory: python scripts/build-photo-previews.py [--check].
Requires Pillow. Keeps gallery.json and originals unchanged.
"""
from pathlib import Path
from PIL import Image, ImageOps, ImageCms
import concurrent.futures, hashlib, io, json, sys

ROOT = Path(__file__).resolve().parents[1]
VERSION = 'webp-q90-800-1600-v1'
SRGB = ImageCms.createProfile('sRGB')
PROFILE = ImageCms.ImageCmsProfile(SRGB).tobytes()

def build(manifest):
    folder = manifest.parent
    output = folder / 'previews.json'
    old = json.loads(output.read_text()) if output.exists() else {}
    result = {}
    for filename in json.loads(manifest.read_text(encoding='utf-8')):
        source = (folder / filename).resolve()
        if source.parent != folder.resolve():
            raise ValueError('Use a filename in the album directory: ' + filename)
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        existing = old.get(filename, {})
        if (existing.get('source_sha256') == digest and existing.get('version') == VERSION
            and all((folder / v['file']).is_file() for v in existing.get('variants', []))
            and existing.get('variants')):
            result[filename] = existing
            continue
        if '--check' in sys.argv:
            raise ValueError('Missing/stale previews: ' + str(source))
        with Image.open(source) as opened:
            image = ImageOps.exif_transpose(opened)
            profile = image.info.get('icc_profile')
            if profile:
                image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(io.BytesIO(profile)), SRGB, outputMode='RGB')
            else:
                image = image.convert('RGB')
            width, height = image.size
            variants = []
            (folder / 'previews').mkdir(exist_ok=True)
            for size in sorted({min(width, 800), min(width, 1600)}):
                preview = image.resize((size, round(height * size / width)), Image.Resampling.LANCZOS)
                name = 'previews/' + filename + '-' + str(size) + '.webp'
                preview.save(folder / name, 'WEBP', quality=90, method=6, icc_profile=PROFILE)
                variants.append({'file': name, 'width': preview.width, 'height': preview.height})
            result[filename] = {'width': width, 'height': height, 'variants': variants,
                                'source_sha256': digest, 'version': VERSION}
    if '--check' not in sys.argv:
        output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return len(result)

if __name__ == '__main__':
    manifests = list((ROOT / 'assets/images').glob('**/gallery.json'))
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        total = sum(pool.map(build, manifests))
    print(('Checked' if '--check' in sys.argv else 'Prepared'), total, 'photos in', len(manifests), 'albums.')
