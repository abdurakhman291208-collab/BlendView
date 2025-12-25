from django.contrib import admin
from django.utils.safestring import mark_safe
from .models import Asset

@admin.register(Asset)
class AssetAdmin(admin.ModelAdmin):
    def preview_tag(self, obj):
        if obj.preview_image:
            return mark_safe(f'<img src="{obj.preview_image.url}" style="width:64px;height:40px;object-fit:cover;border-radius:6px" />')
        return ''
    preview_tag.short_description = 'Preview'

    list_display = ('preview_tag', 'id', 'title', 'category', 'is_free', 'is_active', 'created_at')
    search_fields = ('title', 'slug', 'category__name')
    list_filter = ('is_free', 'is_active', 'category')
    raw_id_fields = ('category',)
    readonly_fields = ('preview_tag',)
