from django.urls import path
from apps.accounts.api import views

urlpatterns = [
    path('api/auth/session/', views.session),
    path('api/auth/register/', views.register),
    path('api/auth/login/', views.sign_in),
    path('api/auth/logout/', views.sign_out),
    path('api/auth/profile/', views.update_profile),
    path('api/auth/password/', views.change_password),
]
