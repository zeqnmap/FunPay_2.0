from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """Project user model, ready for account-specific fields."""
