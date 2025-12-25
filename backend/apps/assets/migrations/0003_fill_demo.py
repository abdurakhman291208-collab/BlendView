from django.db import migrations
import uuid
from django.utils import timezone


def create_demo(apps, schema_editor):
    Category = apps.get_model('categories', 'Category')
    Asset = apps.get_model('assets', 'Asset')

    # desired categories
    cats = [
        {'name': 'Персонажи', 'slug': 'characters'},
        {'name': 'Реквизит и Аксессуары', 'slug': 'props'},
        {'name': 'Скульптурирование', 'slug': 'sculpting'},
        {'name': 'Техника и Механизмы', 'slug': 'mechanics'},
        {'name': 'Природа и Растения', 'slug': 'nature'},
    ]

    created = {}
    for i, c in enumerate(cats):
        obj, _ = Category.objects.get_or_create(slug=c['slug'], defaults={'name': c['name'], 'sort_order': i, 'is_active': True})
        created[c['slug']] = obj

    # for each category create 12 assets
    placeholder_preview = 'assets/previews/placeholder1.jpg'
    placeholder_file = 'assets/files/asset1.zip'

    for slug, cat in created.items():
        for n in range(1, 13):
            title = f"{cat.name} #{n}"
            asset_slug = f"{slug}-{n}"
            # ensure unique slug by adding uuid suffix if exists
            if Asset.objects.filter(slug=asset_slug).exists():
                asset_slug = f"{asset_slug}-{uuid.uuid4().hex[:6]}"
            Asset.objects.get_or_create(slug=asset_slug, defaults={
                'title': title,
                'category': cat,
                'preview_image': placeholder_preview,
                'file': placeholder_file,
                'is_free': True,
                'is_active': True,
                'created_at': timezone.now(),
            })


class Migration(migrations.Migration):

    dependencies = [
        ('assets', '0002_demo_data'),
    ]

    operations = [
        migrations.RunPython(create_demo),
    ]
