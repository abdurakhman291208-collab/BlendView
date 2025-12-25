from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import Download
from .serializers import DownloadSerializer

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_download(request):
    serializer = DownloadSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        d = serializer.save()
        return Response(serializer.to_representation(d))
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)