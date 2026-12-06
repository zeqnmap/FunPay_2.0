import json
import uuid
from django.contrib.auth import authenticate, get_user_model, login, logout, update_session_auth_hash
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils.cache import patch_cache_control
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from apps.accounts.api.forms import ChangePasswordForm, LoginForm, ProfileForm, RegistrationForm
from apps.accounts.services.limits import allow_attempt


def response(data, status=200):
    result = JsonResponse(data, status=status)
    patch_cache_control(result, no_store=True, private=True)
    return result


def payload(request):
    if request.content_type != 'application/json' or len(request.body) > 4096:
        return None
    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        return None
    return data if isinstance(data, dict) and all(isinstance(value, str) for value in data.values()) else None


@require_GET
@ensure_csrf_cookie
def session(request):
    user = request.user
    return response({'authenticated': user.is_authenticated, 'user': {'name': user.first_name, 'email': user.email} if user.is_authenticated else None, 'csrfToken': get_token(request)})


@require_POST
def register(request):
    if not allow_attempt(request, 'register'):
        return response({'error': 'Слишком много попыток. Попробуйте позже.'}, 429)
    data = payload(request)
    if data is None:
        return response({'error': 'Некорректный запрос.'}, 400)
    form = RegistrationForm(data)
    if not form.is_valid():
        return response({'errors': form.errors.get_json_data()}, 400)
    try:
        with transaction.atomic():
            user = get_user_model().objects.create_user(username=uuid.uuid4().hex, email=form.cleaned_data['email'], first_name=form.cleaned_data['name'], password=form.cleaned_data['password'])
    except IntegrityError:
        return response({'error': 'Не удалось создать аккаунт. Проверьте данные.'}, 400)
    login(request, user)
    return response({'authenticated': True, 'user': {'name': user.first_name, 'email': user.email}, 'csrfToken': get_token(request)}, 201)


@require_POST
def sign_in(request):
    if not allow_attempt(request, 'login'):
        return response({'error': 'Слишком много попыток. Попробуйте позже.'}, 429)
    data = payload(request)
    if data is None:
        return response({'error': 'Некорректный запрос.'}, 400)
    form = LoginForm(data)
    if not form.is_valid():
        return response({'error': 'Неверная почта или пароль.'}, 400)
    user = get_user_model().objects.filter(email__iexact=form.cleaned_data['email']).first()
    authenticated = authenticate(request, username=user.username if user else uuid.uuid4().hex, password=form.cleaned_data['password'])
    if authenticated is None:
        return response({'error': 'Неверная почта или пароль.'}, 400)
    login(request, authenticated)
    return response({'authenticated': True, 'user': {'name': authenticated.first_name, 'email': authenticated.email}, 'csrfToken': get_token(request)})


@require_POST
def sign_out(request):
    logout(request)
    return response({'authenticated': False})


@require_POST
def update_profile(request):
    if not request.user.is_authenticated:
        return response({'error': 'Войдите в аккаунт.'}, 401)
    data = payload(request)
    if data is None:
        return response({'error': 'Некорректный запрос.'}, 400)
    form = ProfileForm(data)
    if not form.is_valid():
        return response({'errors': form.errors.get_json_data()}, 400)
    request.user.first_name = form.cleaned_data['name']
    request.user.save(update_fields=['first_name'])
    return response({'user': {'name': request.user.first_name, 'email': request.user.email}})


@require_POST
def change_password(request):
    if not request.user.is_authenticated:
        return response({'error': 'Войдите в аккаунт.'}, 401)
    if not allow_attempt(request, 'change_password'):
        return response({'error': 'Слишком много попыток. Попробуйте позже.'}, 429)
    data = payload(request)
    if data is None:
        return response({'error': 'Некорректный запрос.'}, 400)
    form = ChangePasswordForm(data, user=request.user)
    if not form.is_valid():
        return response({'errors': form.errors.get_json_data()}, 400)
    request.user.set_password(form.cleaned_data['password'])
    request.user.save(update_fields=['password'])
    update_session_auth_hash(request, request.user)
    return response({'ok': True})
