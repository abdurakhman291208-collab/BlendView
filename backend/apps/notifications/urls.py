from django.urls import path
from . import views

urlpatterns = [
    path('notifications/', views.notifications_list, name='notifications-list'),
    path('notifications/clear/', views.notifications_clear, name='notifications-clear'),
    path('notifications/<uuid:pk>/read/', views.notification_mark_read, name='notifications-mark-read'),
]
