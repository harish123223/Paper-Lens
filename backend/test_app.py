import io
import os
import unittest
from unittest.mock import patch

from app import app


class TestAPI(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    @patch.dict(os.environ, {'GROQ_API_KEY': ''})
    def test_disabled(self):
        self.assertFalse(self.client.get('/health').json['ai_configured'])
        self.assertEqual(self.client.post('/practice', json={'topics': ['SQL']}).status_code, 503)

    def test_reject_invalid(self):
        for bad in ([], [None], ['x' * 101], 'string'):
            self.assertEqual(self.client.post('/practice', json={'topics': bad}).status_code, 400)
        self.assertEqual(self.client.post('/upload').status_code, 400)
        self.assertEqual(self.client.post('/upload', data={'pdfs': (io.BytesIO(b'bad'), 'a.pdf')}).status_code, 400)

    @patch.dict(os.environ, {'GROQ_API_KEY': 'test-only'})
    @patch('app.ask_groq')
    def test_validate_model_response(self, mock):
        body = {'topics': ['SQL']}
        mock.return_value = {'questions': ['What is SQL?']}
        self.assertEqual(self.client.post('/practice', json=body).json['questions'][0]['topic'], 'SQL')
        mock.return_value = {'questions': []}
        self.assertEqual(self.client.post('/practice', json=body).status_code, 502)
        mock.side_effect = RuntimeError('internal detail')
        result = self.client.post('/practice', json=body)
        self.assertEqual(result.status_code, 502)
        self.assertNotIn('internal detail',result.get_data(as_text=True))
