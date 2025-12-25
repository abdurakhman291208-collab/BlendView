from django.contrib import admin
from django.urls import path, include, re_path
from django.views.generic import TemplateView
from django.views.static import serve
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),

    # ===== API (НЕ ТРОГАЕМ) =====
    path('api/', include('apps.categories.urls')),
    path('api/', include('apps.assets.urls')),
    path('api/', include('apps.cart.urls')),
    path('api/', include('apps.users.urls')),
    path('api/', include('apps.notifications.urls')),

    # ===== СТРАНИЦЫ (ВАЖНО!) =====
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
    path('cart/', TemplateView.as_view(template_name='cart.html'), name='cart-page'),
    path('login/', TemplateView.as_view(template_name='login.html'), name='login-page'),
    path('register/', TemplateView.as_view(template_name='register.html'), name='register-page'),
]

# ===== STATIC / FRONTEND FILES =====
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

    # ❗ catch-all ВСЕГДА В САМОМ КОНЦЕ
    urlpatterns += [
        re_path(
            r'^(?P<path>.*)$',
            serve,
            {'document_root': str(settings.BASE_DIR.parent / 'frontend')}
        ),
    ]
