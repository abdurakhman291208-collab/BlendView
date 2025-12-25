from django.contrib import admin
from .models import CartItem

@admin.register(CartItem)
class CartItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'asset', 'added_at')
    search_fields = ('user__username', 'asset__title')
    raw_id_fields = ('user', 'asset')
    list_filter = ('added_at',)
