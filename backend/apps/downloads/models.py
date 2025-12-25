import uuid
from django.db import models
from apps.users.models import User
from apps.assets.models import Asset


class Download(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='downloads'
    )

    asset = models.ForeignKey(
        Asset,
        on_delete=models.CASCADE
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Загрузка'
        verbose_name_plural = 'Загрузки'

    def __str__(self):
        return f"{self.user} -> {self.asset} @ {self.created_at:%Y-%m-%d %H:%M}"
