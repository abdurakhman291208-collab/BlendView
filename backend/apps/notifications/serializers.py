from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    # provide both `is_read` and `read` for frontend compatibility
    read = serializers.BooleanField(source='is_read', read_only=True)

    class Meta:
        model = Notification
        fields = ['id', 'type', 'message', 'is_read', 'read', 'created_at']
        read_only_fields = ['id', 'created_at', 'is_read', 'read']
