# API Key Setup for WOS Platform

## The API Key You Must Use

```
wos-ai-sk-YOUR_SECURE_32_CHARACTER_KEY_HERE
```

Replace `YOUR_SECURE_32_CHARACTER_KEY_HERE` with exactly 32 random characters.

## Example Secure API Key

Generate a secure 32-character key using:

```bash
# Using OpenSSL
openssl rand -hex 32

# Or using Python
python -c "import secrets; print(f'wos-ai-sk-{secrets.token_hex(32)}')"
```

## Configuration

### Backend (Node.js) - `.env`
```env
AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_API_KEY=wos-ai-sk-<your-32-char-key>
```

### AI Service (Python) - `.env`
```env
AI_SERVICE_API_KEY=wos-ai-sk-<your-32-char-key>
```

## How It Works

1. **Node.js Backend** sends requests to **Python AI Service** with header:
   ```
   X-API-Key: wos-ai-sk-<your-key>
   ```

2. **Python AI Service** validates the API key before processing any request

3. Both services must use the **same** API key

## Security Notes

- **Never commit `.env` files** to git
- Use different keys for development, staging, and production
- Rotate keys periodically
- Key format: `wos-ai-sk-` prefix + 32 hex characters

## API Key Validation

The Python AI service will return:
- `401 Unauthorized` if API key header is missing
- `403 Forbidden` if API key is invalid
