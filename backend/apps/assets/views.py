from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework.generics import get_object_or_404
from .models import Asset
from .serializers import AssetListSerializer, AssetDetailSerializer


@api_view(['GET'])
def asset_list(request):
    qs = Asset.objects.filter(is_active=True).select_related('category')
    category_slug = request.GET.get('category')
    if category_slug:
        qs = qs.filter(category__slug=category_slug)
    serializer = AssetListSerializer(qs, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
def asset_detail(request, slug=None, pk=None):
    if pk:
        asset = get_object_or_404(Asset, pk=pk, is_active=True)
    else:
        asset = get_object_or_404(Asset, slug=slug, is_active=True)
    serializer = AssetDetailSerializer(asset, context={'request': request})
    return Response(serializer.data)
