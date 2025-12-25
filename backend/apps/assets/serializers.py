from rest_framework import serializers
from .models import Asset


class AssetListSerializer(serializers.ModelSerializer):
    category = serializers.SerializerMethodField()
    preview_image = serializers.SerializerMethodField()

    class Meta:
        model = Asset
        fields = (
            'id',
            'title',
            'slug',
            'preview_image',
            'is_free',
            'created_at',
            'category',
        )

    def get_category(self, obj):
        return {'name': obj.category.name, 'slug': obj.category.slug}

    def get_preview_image(self, obj):
        if not obj.preview_image:
            return None
        request = self.context.get('request')
        try:
            url = obj.preview_image.url
        except Exception:
            return None
        if request:
            return request.build_absolute_uri(url)
        return url


class AssetDetailSerializer(serializers.ModelSerializer):
    category = serializers.SerializerMethodField()
    preview_image = serializers.SerializerMethodField()
    file = serializers.FileField()

    class Meta:
        model = Asset
        fields = (
            'title',
            'slug',
            'preview_image',
            'file',
            'is_free',
            'category',
        )

    def get_category(self, obj):
        return {'name': obj.category.name, 'slug': obj.category.slug}

    def get_preview_image(self, obj):
        if not obj.preview_image:
            return None
        request = self.context.get('request')
        try:
            url = obj.preview_image.url
        except Exception:
            return None
        if request:
            return request.build_absolute_uri(url)
        return url
