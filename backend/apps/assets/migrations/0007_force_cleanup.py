from django.db import migrations


def force_cleanup(apps, schema_editor):
    Category = apps.get_model('categories', 'Category')
    Asset = apps.get_model('assets', 'Asset')

    remove_slugs = ['environments', 'vehicles', 'textures', 'ui-kits']
    # delete any categories with these slugs (cascade will remove assets)
    Category.objects.filter(slug__in=remove_slugs).delete()

    # ensure only desired categories exist and set Russian names
    rename_map = {
        'characters': 'Персонажи',
        'props': 'Реквизит и аксессуары',
        'sculpting': 'Скульптурирование',
        'mechanics': 'Техника и механизмы',
        'nature': 'Природа и растения',
    }

    for slug, rus_name in rename_map.items():
        Category.objects.filter(slug=slug).update(name=rus_name)

    # New clear titles for each category (12 names each) — improved list
    titles = {
        'characters': [
            'Рыцарь-Страж', 'Арбалетчик Айрин', 'Ночной Клинок', 'Солнечный Паладин',
            'Эльф‑Следопыт', 'Берсерк Торвальд', 'Шаман Ветролом', 'Страж Моря',
            'Самурай Хикори', 'Кибер‑наёмник', 'Лирический Бард', 'Теневой Ассасин'
        ],
        'props': [
            'Сундук Анубиса', 'Кривой Лук', 'Шлем Конквистадора', 'Ритуальный Свиток',
            'Механический Замок', 'Путевой Фонарь', 'Резной Щит', 'Театральная Маска',
            'Колба Алхимика', 'Каменная Статуэтка', 'Благородный Гобелен', 'Кинжал Ритуалов'
        ],
        'sculpting': [
            'Барельеф Победы', 'Голова Титана', 'Портрет Императора', 'Ваяние Волка',
            'Фигурка Танцовщицы', 'Орнаментальная Панель', 'Полуфигура Воина', 'Микро‑статус',
            'Композиция Истории', 'Колонна‑декор', 'Экспрессия #1', 'Рельефный Герб'
        ],
        'mechanics': [
            'Дрон‑Обозреватель', 'Роторный Узел', 'Корпус Штурмера', 'Гидро‑поршень',
            'Манипулятор‑Звено', 'Карбоновая Рама', 'Ретро‑Двигатель', 'Шестерёнчатый Блок',
            'Пульт Командования', 'Пневмо‑модуль', 'Силовой Модуль', 'Волновой Генератор'
        ],
        'nature': [
            'Дуб‑Столетник', 'Тихая Сосна', 'Акация Утренней Зари', 'Папоротник Долины',
            'Гранитный Камень', 'Лиана‑Обвива', 'Корневой Узел', 'Покров Лишайника',
            'Кустарник Мелиссы', 'Крона Скалы', 'Остролист', 'Травка Низкорослая'
        ],
    }

    # Assign titles deterministically by ordering assets by slug (or id) and applying names
    for slug, name_list in titles.items():
        try:
            cat = Category.objects.get(slug=slug)
        except Category.DoesNotExist:
            continue
        qs = list(Asset.objects.filter(category=cat).order_by('slug'))
        # if more than 12, trim extras to ensure exactly 12
        if len(qs) > len(name_list):
            # keep first 12 and delete others
            keep = qs[:len(name_list)]
            to_delete = qs[len(name_list):]
            Asset.objects.filter(id__in=[a.id for a in to_delete]).delete()
            qs = keep
        # assign names
        for i, asset in enumerate(qs):
            asset.title = name_list[i]
            asset.save()

    # Final sanity: ensure total assets is sum of assets in these five categories
    total = Asset.objects.filter(category__slug__in=list(titles.keys())).count()
    # (We won't raise errors here; this is just an informative step)


class Migration(migrations.Migration):

    dependencies = [
        ('assets', '0006_cleanup_localize'),
    ]

    operations = [
        migrations.RunPython(force_cleanup),
    ]
