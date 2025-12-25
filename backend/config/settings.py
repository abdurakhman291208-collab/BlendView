from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# =========================
# ОСНОВНЫЕ НАСТРОЙКИ
# =========================

SECRET_KEY = 'dev-secret-key'
DEBUG = True
ALLOWED_HOSTS = []

# =========================
# ПОЛЬЗОВАТЕЛЬСКАЯ МОДЕЛЬ
# =========================

AUTH_USER_MODEL = 'users.User'

# =========================
# ПРИЛОЖЕНИЯ
# =========================

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    'corsheaders',
    'rest_framework',

    'apps.users',
    'apps.categories',
    'apps.assets',
    'apps.cart',
    'apps.favorites',
    'apps.downloads',
    'apps.notifications',
]


# =========================
# MIDDLEWARE
# =========================

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
]


# =========================
# URL / WSGI
# =========================

ROOT_URLCONF = 'config.urls'
WSGI_APPLICATION = 'config.wsgi.application'

# =========================
# TEMPLATES (МИНИМУМ)
# =========================

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR.parent / 'frontend'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',      # ДОБАВИТЬ ЭТО (ошибка E402)
                'django.contrib.messages.context_processors.messages',  # ДОБАВИТЬ ЭТО (ошибка E404)
            ],
        },

    },
]

# =========================
# БАЗА ДАННЫХ (PostgreSQL)
# =========================

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

# =========================
# DRF (БЕЗ AUTH, ПОКА)
# =========================

REST_FRAMEWORK = {
    "UNAUTHENTICATED_USER": None,
    "UNAUTHENTICATED_TOKEN": None,
}

# =========================
# ЛОКАЛИЗАЦИЯ
# =========================

LANGUAGE_CODE = 'ru-ru'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# =========================
# STATIC / MEDIA
# =========================

STATIC_URL = '/static/'
STATICFILES_DIRS = [BASE_DIR.parent / 'frontend']

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# =========================
# ПРОЧЕЕ
# =========================

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
