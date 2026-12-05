from django.contrib.auth import authenticate, get_user_model
from django.test import TestCase


class UserModelTests(TestCase):
    def test_password_is_hashed_and_authentication_checks_it(self):
        user = get_user_model().objects.create_user(username='buyer', password='example-password')
        self.assertNotEqual(user.password, 'example-password')
        self.assertEqual(authenticate(username='buyer', password='example-password'), user)
        self.assertIsNone(authenticate(username='buyer', password='incorrect-password'))
