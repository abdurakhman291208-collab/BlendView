from django.db import migrations


def create_named(apps, schema_editor):
    Asset = apps.get_model('assets', 'Asset')
    Category = apps.get_model('categories', 'Category')

    mapping = [
        ('Stylized Knight', 'stylized-knight', 'characters'),
        ('Sci-Fi Crate', 'sci-fi-crate', 'props'),
        ('Medieval Sword', 'medieval-sword', 'props'),
        ('Lowpoly Tree', 'lowpoly-tree', 'nature'),
        ('Futuristic Drone', 'futuristic-drone', 'mechanics'),
    ]

    for title, slug, cat_slug in mapping:
        try:
            cat = Category.objects.get(slug=cat_slug)
        except Category.DoesNotExist:
            continue
        Asset.objects.get_or_create(slug=slug, defaults={
            'title': title,
            'category': cat,
            'preview_image': 'assets/previews/placeholder1.jpg',
            'file': 'assets/files/asset1.zip',
            'is_free': True,
            'is_active': True,
        })


class Migration(migrations.Migration):

    dependencies = [
        ('assets', '0003_fill_demo'),
    ]

    operations = [
        migrations.RunPython(create_named),
    ]
