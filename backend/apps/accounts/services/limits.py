from datetime import timedelta
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac
from apps.accounts.models import AuthAttempt


def allow_attempt(request, action):
    address = request.META.get('REMOTE_ADDR', '')
    key = salted_hmac('accounts.auth.rate-limit', f'{action}:{address}', secret=settings.SECRET_KEY, algorithm='sha256').hexdigest()
    now = timezone.now()
    with transaction.atomic():
        AuthAttempt.objects.get_or_create(key=key, defaults={'started_at': now})
        attempt = AuthAttempt.objects.select_for_update().get(key=key)
        if now - attempt.started_at >= timedelta(minutes=15):
            attempt.started_at = now
            attempt.count = 0
        attempt.count += 1
        attempt.save(update_fields=['started_at', 'count'])
        return attempt.count <= 10
