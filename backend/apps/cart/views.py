from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404

from .models import CartItem
from apps.assets.models import Asset
from .serializers import CartItemSerializer
from apps.notifications.models import Notification


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def cart_list(request):
    qs = CartItem.objects.filter(user=request.user).select_related('asset')
    serializer = CartItemSerializer(qs, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
def cart_count(request):
    if request.user.is_authenticated:
        count = CartItem.objects.filter(user=request.user).count()
    else:
        count = 0
    return Response({'count': count})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cart_add(request):
    slug = request.data.get('asset_slug')
    if not slug:
        return Response({'detail': 'asset_slug is required'}, status=status.HTTP_400_BAD_REQUEST)
    asset = get_object_or_404(Asset, slug=slug, is_active=True)
    obj, created = CartItem.objects.get_or_create(user=request.user, asset=asset)
    # create backend notification when a new item is added to cart
    if created:
        try:
            Notification.objects.create(user=request.user, type='cart_add', message=f'Модель "{asset.title}" добавлена в корзину')
        except Exception:
            pass
    serializer = CartItemSerializer(obj, context={'request': request})
    return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def cart_remove(request, pk):
    item = get_object_or_404(CartItem, pk=pk, user=request.user)
    title = item.asset.title if item.asset else 'ассет'
    item.delete()
    # backend notification
    try:
        Notification.objects.create(user=request.user, type='cart_remove', message=f'Модель "{title}" удалена из корзины')
    except Exception:
        pass
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cart_clear(request):
    CartItem.objects.filter(user=request.user).delete()
    # backend notification
    try:
        Notification.objects.create(user=request.user, type='cart_cleared', message='Корзина очищена')
    except Exception:
        pass
    return Response({'message': 'cleared'})
