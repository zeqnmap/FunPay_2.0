import unicodedata
from django import forms
from django.contrib.auth import get_user_model, password_validation
from django.core.exceptions import ValidationError


class LoginForm(forms.Form):
    email = forms.EmailField(max_length=254)
    password = forms.CharField(max_length=128, strip=False)

    def clean_email(self):
        return self.cleaned_data['email'].strip().lower()


class RegistrationForm(LoginForm):
    name = forms.CharField(min_length=2, max_length=40)
    confirmation = forms.CharField(max_length=128, strip=False)

    def clean_name(self):
        name = self.cleaned_data['name']
        if any(unicodedata.category(char).startswith('C') or char in '<>' for char in name):
            raise ValidationError('Имя содержит недопустимые символы.')
        return name

    def clean(self):
        data = super().clean()
        password = data.get('password')
        if password and data.get('confirmation') and password != data['confirmation']:
            self.add_error('confirmation', 'Пароли не совпадают.')
        if password:
            candidate = get_user_model()(email=data.get('email', ''), first_name=data.get('name', ''))
            try:
                password_validation.validate_password(password, candidate)
            except ValidationError as error:
                self.add_error('password', error)
        return data


class ProfileForm(forms.Form):
    name = forms.CharField(min_length=2, max_length=40)

    def clean_name(self):
        name = self.cleaned_data['name']
        if any(unicodedata.category(char).startswith('C') or char in '<>' for char in name):
            raise ValidationError('Имя содержит недопустимые символы.')
        return name


class ChangePasswordForm(forms.Form):
    current_password = forms.CharField(max_length=128, strip=False)
    password = forms.CharField(max_length=128, strip=False)
    confirmation = forms.CharField(max_length=128, strip=False)

    def __init__(self, *args, user, **kwargs):
        super().__init__(*args, **kwargs)
        self.user = user

    def clean_current_password(self):
        value = self.cleaned_data['current_password']
        if not self.user.check_password(value):
            raise ValidationError('Текущий пароль указан неверно.')
        return value

    def clean(self):
        data = super().clean()
        password = data.get('password')
        if password and data.get('confirmation') and password != data['confirmation']:
            self.add_error('confirmation', 'Пароли не совпадают.')
        if password:
            try:
                password_validation.validate_password(password, self.user)
            except ValidationError as error:
                self.add_error('password', error)
        return data
