from rest_framework import serializers

class ProfileSerializer(serializers.Serializer):
    username = serializers.CharField(source='user.username')
    email = serializers.CharField(source='user.email')
    avatar = serializers.SerializerMethodField()

    def get_avatar(self, obj):
        request = self.context.get('request')
        avatar = None
        profile = obj if hasattr(obj, 'avatar') or True else None
        # obj is a Profile instance
        try:
            if obj and obj.avatar:
                url = obj.avatar.url
                if request:
                    return request.build_absolute_uri(url)
                return url
        except Exception:
            return None
        return None
