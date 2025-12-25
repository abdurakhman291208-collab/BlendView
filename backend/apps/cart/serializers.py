from rest_framework import serializers
from .models import CartItem
from apps.assets.serializers import AssetListSerializer


class CartItemSerializer(serializers.ModelSerializer):
    asset = AssetListSerializer(read_only=True)

    class Meta:
        model = CartItem
        fields = ('id', 'asset', 'added_at')
        read_only_fields = ('id', 'added_at')
