from django.db import migrations


def trim_assets(apps, schema_editor):
    Asset = apps.get_model('assets', 'Asset')
    Category = apps.get_model('categories', 'Category')
    target = ['characters','props','sculpting','mechanics','nature']

    for slug in target:
        try:
            cat = Category.objects.get(slug=slug)
        except Category.DoesNotExist:
            continue
        qs = Asset.objects.filter(category=cat).order_by('-created_at')
        ids = list(qs.values_list('id', flat=True))
        # keep first 12
        to_delete = ids[12:]
        if to_delete:
            Asset.objects.filter(id__in=to_delete).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('assets', '0004_named_assets'),
    ]

    operations = [
        migrations.RunPython(trim_assets),
    ]
