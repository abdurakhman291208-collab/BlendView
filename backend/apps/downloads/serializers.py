from rest_framework import serializers
from .models import Download
from apps.assets.models import Asset

class DownloadSerializer(serializers.Serializer):
    asset_id = serializers.UUIDField(write_only=True)
    id = serializers.UUIDField(read_only=True)
    asset = serializers.PrimaryKeyRelatedField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)

    def create(self, validated_data):
        request = self.context.get('request')
        user = request.user
        asset_id = validated_data.get('asset_id')
        try:
            asset = Asset.objects.get(id=asset_id)
        except Asset.DoesNotExist:
            raise serializers.ValidationError({'asset_id': 'Asset does not exist'})
        d = Download.objects.create(user=user, asset=asset)
        return d

    def to_representation(self, instance):
        return {
            'id': str(instance.id),
            'asset': instance.asset.id if instance.asset else None,
            'created_at': instance.created_at.isoformat()
        }