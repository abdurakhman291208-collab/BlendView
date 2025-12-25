from django.db import migrations


def cleanup_and_localize(apps, schema_editor):
    Category = apps.get_model('categories', 'Category')
    Asset = apps.get_model('assets', 'Asset')

    # Remove unwanted categories and their assets
    remove_slugs = ['environments', 'vehicles', 'textures', 'ui-kits']
    Category.objects.filter(slug__in=remove_slugs).delete()

    # Translate / set desired category names and order
    rename_map = {
        'characters': ('Персонажи', 0),
        'props': ('Реквизит и аксессуары', 1),
        'sculpting': ('Скульптурирование', 2),
        'mechanics': ('Техника и механизмы', 3),
        'nature': ('Природа и растения', 4),
    }

    for slug, (name, order) in rename_map.items():
        Category.objects.filter(slug=slug).update(name=name, sort_order=order)

    # New human-friendly titles for each category (12 names each)
    titles = {
        'characters': [
            'Рыцарь-стилист', 'Меченосец Вальтер', 'Воин Ночной Страж', 'Берсерк Камелл',
            'Эльфийский Снайпер', 'Охотница Лира', 'Морской Страж', 'Паладин Солнца',
            'Самурай-скиталец', 'Кибер-боец', 'Бард-маг', 'Теневой Ассасин'
        ],
        'props': [
            'Сундук с рунами', 'Старинный лук', 'Сверкающий шлем', 'Старинный свиток',
            'Механический замок', 'Фонарь путника', 'Декор‑щит', 'Резная маска',
            'Алхимическая колба', 'Каменная статуэтка', 'Гобелен‑ткань', 'Ритуальный кинжал'
        ],
        'sculpting': [
            'Ваяние бога-волка', 'Лик древнего царя', 'Барельеф ущелья', 'Голова титана',
            'Эскиз лица', 'Сюжетная композиция', 'Экспрессивная фигура', 'Микро‑скульптура',
            'Полуфигура в доспехах', 'Орнаментальная колонна', 'Статуэтка танцовщицы', 'Рельеф с гербом'
        ],
        'mechanics': [
            'Дрон‑наблюдатель', 'Реактивный модуль', 'Штурмовой корпус', 'Поршневой узел',
            'Гидравлический рычаг', 'Манипулятор‑кисть', 'Ретро‑двигатель', 'Шестеренчатый блок',
            'Кузов для вездехода', 'Рама‑каркас', 'Пульт управления', 'Пневмоцилиндр'
        ],
        'nature': [
            'Дуб‑старейшина', 'Сосна‑карлик', 'Огненная акация', 'Папоротник долины',
            'Каменная глыба', 'Тропическая лиана', 'Корень‑арт', 'Плесневое покрытие',
            'Куст мелиссы', 'Каменная крона', 'Остролист', 'Низкорослая трава'
        ],
    }

    # Assign titles to existing assets in each category (most recent first)
    for slug, name_list in titles.items():
        try:
            cat = Category.objects.get(slug=slug)
        except Category.DoesNotExist:
            continue
        qs = list(Asset.objects.filter(category=cat).order_by('-created_at'))
        # take first N assets and assign names
        for i, asset in enumerate(qs[:len(name_list)]):
            asset.title = name_list[i]
            asset.save()


class Migration(migrations.Migration):

    dependencies = [
        ('assets', '0005_trim_assets'),
    ]

    operations = [
        migrations.RunPython(cleanup_and_localize),
    ]
