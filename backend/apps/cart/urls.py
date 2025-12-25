from django.urls import path
from . import views

urlpatterns = [
    path('cart/', views.cart_list, name='cart-list'),
    path('cart/count/', views.cart_count, name='cart-count'),
    path('cart/add/', views.cart_add, name='cart-add'),
    path('cart/<uuid:pk>/', views.cart_remove, name='cart-remove'),
    path('cart/clear/', views.cart_clear, name='cart-clear'),
]
