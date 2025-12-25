from django.core.management.base import BaseCommand
from django.core.files import File
from pathlib import Path
from apps.assets.models import Asset

class Command(BaseCommand):
    help = 'Assign preview images to assets from a local folder. Files should be named <asset_slug>.(jpg|png|webp)'

    def add_arguments(self, parser):
        parser.add_argument('source_dir', type=str, help='Directory containing asset preview images')

    def handle(self, *args, **options):
        src = Path(options['source_dir'])
        if not src.exists() or not src.is_dir():
            self.stderr.write(f"Source directory {src} does not exist or is not a directory")
            return

        files = list(src.glob('*.*'))
        count = 0
        for f in files:
            name = f.stem
            try:
                asset = Asset.objects.get(slug=name)
            except Asset.DoesNotExist:
                self.stdout.write(f"No asset with slug {name}, skipping {f.name}")
                continue
            with open(f, 'rb') as fh:
                django_file = File(fh)
                asset.preview_image.save(f.name, django_file, save=True)
                count += 1
                self.stdout.write(f"Assigned {f.name} -> {asset.slug}")
        self.stdout.write(f"Done. Assigned {count} previews.")