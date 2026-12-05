from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.functions import Lower


class User(AbstractUser):
    email = models.EmailField(max_length=254)

    class Meta:
        constraints = [models.UniqueConstraint(Lower('email'), name='accounts_user_email_ci_unique')]


class AuthAttempt(models.Model):
    key = models.CharField(max_length=64, unique=True)
    started_at = models.DateTimeField()
    count = models.PositiveIntegerField(default=0)
