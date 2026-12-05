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
