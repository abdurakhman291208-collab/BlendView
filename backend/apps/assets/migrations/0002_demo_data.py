from django.db import migrations


def create_demo(apps, schema_editor):
    Category = apps.get_model('categories', 'Category')
    Asset = apps.get_model('assets', 'Asset')

    categories = [
        {'name': 'Characters', 'slug': 'characters'},
        {'name': 'Environments', 'slug': 'environments'},
        {'name': 'Props', 'slug': 'props'},
        {'name': 'Vehicles', 'slug': 'vehicles'},
        {'name': 'Textures', 'slug': 'textures'},
        {'name': 'UI Kits', 'slug': 'ui-kits'},
    ]

    created = {}
    for c in categories:
        obj, _ = Category.objects.get_or_create(slug=c['slug'], defaults={'name': c['name'], 'sort_order': 0, 'is_active': True})
        created[c['slug']] = obj

    demo_assets = [
        {'title': 'Stylized Hero', 'slug': 'stylized-hero', 'category': 'characters', 'preview_image': 'assets/previews/placeholder1.jpg', 'file': 'assets/files/asset1.zip', 'is_free': True},
        {'title': 'Sci‑Fi City', 'slug': 'sci-fi-city', 'category': 'environments', 'preview_image': 'assets/previews/placeholder2.jpg', 'file': 'assets/files/asset1.zip', 'is_free': False},
        {'title': 'Medieval Sword', 'slug': 'medieval-sword', 'category': 'props', 'preview_image': 'assets/previews/placeholder1.jpg', 'file': 'assets/files/asset1.zip', 'is_free': True},
        {'title': 'Racer Car', 'slug': 'racer-car', 'category': 'vehicles', 'preview_image': 'assets/previews/placeholder2.jpg', 'file': 'assets/files/asset1.zip', 'is_free': False},
        {'title': 'Seamless Wood', 'slug': 'seamless-wood', 'category': 'textures', 'preview_image': 'assets/previews/placeholder1.jpg', 'file': 'assets/files/asset1.zip', 'is_free': True},
        {'title': 'Mobile UI Kit', 'slug': 'mobile-ui-kit', 'category': 'ui-kits', 'preview_image': 'assets/previews/placeholder2.jpg', 'file': 'assets/files/asset1.zip', 'is_free': True},
    ]

    for a in demo_assets:
        cat = created.get(a['category'])
        if not cat:
            continue
        Asset.objects.get_or_create(slug=a['slug'], defaults={
            'title': a['title'],
            'category': cat,
            'preview_image': a['preview_image'],
            'file': a['file'],
            'is_free': a['is_free'],
            'is_active': True,
        })


class Migration(migrations.Migration):

    dependencies = [
        ('assets', '0001_initial'),
        ('categories', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(create_demo),
    ]
