from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model, authenticate, login, logout
from django.views.decorators.csrf import ensure_csrf_cookie

User = get_user_model()


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def profile_view(request):
    user = request.user
    if request.method == 'GET':
        avatar = None
        # prefer profile.avatar if present (new model), fall back to legacy user.avatar
        profile = getattr(user, 'profile', None)
        if profile and getattr(profile, 'avatar', None):
            try:
                avatar = request.build_absolute_uri(profile.avatar.url)
            except Exception:
                avatar = None
        elif getattr(user, 'avatar', None):
            try:
                avatar = request.build_absolute_uri(user.avatar.url)
            except Exception:
                avatar = None

        from apps.downloads.models import Download
        downloads_count = Download.objects.filter(user=user).count()
        data = {
            'id': str(user.id),
            'username': user.username,
            'email': user.email,
            'avatar': avatar,
            'downloads_count': downloads_count,
            'favorites_count': user.favorites.count() if hasattr(user, 'favorites') else 0,
            'cart_count': user.cart_items.count() if hasattr(user, 'cart_items') else 0,
        }
        return Response(data)

    # PATCH - update avatar (legacy path kept for compatibility)
    if request.method == 'PATCH':
        avatar = request.FILES.get('avatar')
        if not avatar:
            return Response({'detail': 'avatar file required'}, status=status.HTTP_400_BAD_REQUEST)
        # save on profile if exists
        profile = getattr(user, 'profile', None)
        if profile:
            profile.avatar = avatar
            profile.save()
            try:
                url = request.build_absolute_uri(profile.avatar.url)
            except Exception:
                url = None
            return Response({'avatar': url})
        else:
            user.avatar = avatar
            user.save()
            try:
                url = request.build_absolute_uri(user.avatar.url)
            except Exception:
                url = None
            return Response({'avatar': url})


# New endpoint: upload avatar
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_avatar_view(request):
    avatar = request.FILES.get('avatar')
    if not avatar:
        return Response({'detail': 'avatar file required'}, status=status.HTTP_400_BAD_REQUEST)
    profile = getattr(request.user, 'profile', None)
    if not profile:
        # attempt to create one
        from .models import Profile
        profile = Profile.objects.create(user=request.user)
    profile.avatar = avatar
    profile.save()
    avatar_url = None
    try:
        avatar_url = request.build_absolute_uri(profile.avatar.url)
    except Exception:
        avatar_url = None
    return Response({'avatar': avatar_url})


# -----------------------
# Authentication endpoints
# -----------------------

@api_view(['POST'])
def register_view(request):
    name = request.data.get('name')
    email = request.data.get('email')
    password = request.data.get('password')
    if not email or not password or not name:
        return Response({'detail': 'name, email and password are required'}, status=status.HTTP_400_BAD_REQUEST)
    email = email.strip().lower()
    if User.objects.filter(email=email).exists():
        return Response({'detail': 'Email already in use'}, status=status.HTTP_400_BAD_REQUEST)
    # create a username that is unique
    base = name.strip().replace(' ', '_')[:30] or email.split('@')[0]
    username = base
    suffix = 1
    while User.objects.filter(username=username).exists():
        username = f"{base}{suffix}"
        suffix += 1
    user = User(username=username, email=email)
    user.set_password(password)
    user.save()
    login(request, user)
    return Response({'detail': 'registered'})


@api_view(['POST'])
def login_view(request):
    email = request.data.get('email')
    password = request.data.get('password')
    if not email or not password:
        return Response({'detail': 'email and password required'}, status=status.HTTP_400_BAD_REQUEST)
    email = email.strip().lower()
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'detail': 'invalid credentials'}, status=status.HTTP_400_BAD_REQUEST)
    user = authenticate(request, username=user.username, password=password)
    if user is None:
        return Response({'detail': 'invalid credentials'}, status=status.HTTP_400_BAD_REQUEST)
    login(request, user)
    return Response({'detail': 'logged in'})


@api_view(['POST'])
def logout_view(request):
    logout(request)
    return Response({'detail': 'logged out'})


@api_view(['GET'])
@ensure_csrf_cookie
def csrf_view(request):
    # returns 200 and ensures CSRF cookie is set
    return Response({'detail': 'csrf cookie set'})
