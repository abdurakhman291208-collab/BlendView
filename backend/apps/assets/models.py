import uuid
from django.db import models
from apps.categories.models import Category


class Asset(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)

    category = models.ForeignKey(
        Category,
        on_delete=models.CASCADE,
        related_name='assets'
    )

    preview_image = models.ImageField(upload_to='assets/previews/')
    file = models.FileField(upload_to='assets/files/')

    is_free = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Ассет'
        verbose_name_plural = 'Ассеты'

    def __str__(self):
        return self.title
