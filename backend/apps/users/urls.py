from django.urls import path
from .views import profile_view, register_view, login_view, logout_view, csrf_view, upload_avatar_view

urlpatterns = [
    path('profile/', profile_view, name='profile'),
    path('profile/avatar/', upload_avatar_view, name='profile-avatar'),
    path('auth/register/', register_view, name='api-register'),
    path('auth/login/', login_view, name='api-login'),
    path('auth/logout/', logout_view, name='api-logout'),
    path('auth/csrf/', csrf_view, name='api-csrf'),
]
