from django.urls import path
from .views import create_download

urlpatterns = [
    path('downloads/', create_download, name='downloads-create'),
]
