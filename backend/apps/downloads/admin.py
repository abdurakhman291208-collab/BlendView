from django.contrib import admin
from .models import Download

@admin.register(Download)
class DownloadAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'asset', 'created_at')
    search_fields = ('user__username', 'user__email', 'asset__title')
    raw_id_fields = ('user', 'asset')
    list_filter = ('created_at',)
