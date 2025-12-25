from django.urls import path
from .views import asset_list, asset_detail

urlpatterns = [
    path('assets/', asset_list),
    path('assets/<uuid:pk>/', asset_detail),
    path('assets/<slug:slug>/', asset_detail),
]
