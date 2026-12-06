import json
from django.contrib.auth import get_user_model
from django.test import Client, TestCase


class AuthenticationTests(TestCase):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.client.get('/api/auth/session/')
        self.token = self.client.cookies['csrftoken'].value
        self.data = {'name': 'Покупатель', 'email': 'Buyer@example.com', 'password': 'Correct horse battery staple 478!', 'confirmation': 'Correct horse battery staple 478!'}

    def post_json(self, path, data, token=None):
        return self.client.post(path, data=json.dumps(data), content_type='application/json', HTTP_X_CSRFTOKEN=token or self.token)

    def test_registration_login_session_and_logout(self):
        result = self.post_json('/api/auth/register/', self.data)
        self.assertEqual(result.status_code, 201)
        user = get_user_model().objects.get()
        self.assertEqual(user.email, 'buyer@example.com')
        self.assertTrue(user.check_password(self.data['password']))
        self.assertTrue(self.client.get('/api/auth/session/').json()['authenticated'])
        self.token = self.client.cookies['csrftoken'].value
        self.assertEqual(self.post_json('/api/auth/logout/', {}).status_code, 200)
        self.assertFalse(self.client.get('/api/auth/session/').json()['authenticated'])
        self.token = self.client.cookies['csrftoken'].value
        self.assertEqual(self.post_json('/api/auth/login/', {'email': 'BUYER@example.com', 'password': self.data['password']}).status_code, 200)

    def test_csrf_required_for_mutations(self):
        self.assertEqual(self.client.post('/api/auth/register/', json.dumps(self.data), content_type='application/json').status_code, 403)
        self.assertEqual(get_user_model().objects.count(), 0)

    def test_invalid_inputs_and_duplicate_email(self):
        for changes in [{'name': '<script>'}, {'password': '12345678', 'confirmation': '12345678'}, {'confirmation': 'different'}]:
            self.assertEqual(self.post_json('/api/auth/register/', {**self.data, **changes}).status_code, 400)
        self.assertEqual(self.post_json('/api/auth/register/', self.data).status_code, 201)
        self.token = self.client.cookies['csrftoken'].value
        self.assertEqual(self.post_json('/api/auth/register/', {**self.data, 'email': 'BUYER@example.com'}).status_code, 400)
        self.assertEqual(get_user_model().objects.count(), 1)

    def test_login_failure_and_rate_limit(self):
        data = {'email': 'nobody@example.com', 'password': 'incorrect'}
        for _ in range(10):
            self.assertEqual(self.post_json('/api/auth/login/', data).status_code, 400)
        self.assertEqual(self.post_json('/api/auth/login/', data).status_code, 429)

    def test_rejects_malformed_and_wrong_methods(self):
        self.assertEqual(self.client.get('/api/auth/login/').status_code, 405)
        self.assertEqual(self.client.post('/api/auth/login/', '[]', content_type='application/json', HTTP_X_CSRFTOKEN=self.token).status_code, 400)

    def test_profile_update_requires_session_and_is_isolated(self):
        self.assertEqual(self.post_json('/api/auth/profile/', {'name': 'Имя'}).status_code, 401)
        self.assertEqual(self.post_json('/api/auth/register/', self.data).status_code, 201)
        self.token = self.client.cookies['csrftoken'].value
        other = get_user_model().objects.create_user(username='other', email='other@example.test', first_name='Другой', password='different-secret')
        self.assertEqual(self.post_json('/api/auth/profile/', {'name': 'Новое имя', 'id': str(other.pk)}).status_code, 200)
        self.assertEqual(self.client.get('/api/auth/session/').json()['user']['name'], 'Новое имя')
        other.refresh_from_db()
        self.assertEqual(other.first_name, 'Другой')
        self.assertEqual(self.post_json('/api/auth/profile/', {'name': '<script>'}).status_code, 400)

    def test_change_password_validates_old_and_keeps_current_session(self):
        self.assertEqual(self.post_json('/api/auth/register/', self.data).status_code, 201)
        self.token = self.client.cookies['csrftoken'].value
        data = {'current_password': 'wrong', 'password': 'Another secure password 959!', 'confirmation': 'Another secure password 959!'}
        self.assertEqual(self.post_json('/api/auth/password/', data).status_code, 400)
        data['current_password'] = self.data['password']
        self.assertEqual(self.post_json('/api/auth/password/', data).status_code, 200)
        self.assertTrue(self.client.get('/api/auth/session/').json()['authenticated'])
        user = get_user_model().objects.get()
        self.assertTrue(user.check_password(data['password']))
        self.assertFalse(user.check_password(self.data['password']))
