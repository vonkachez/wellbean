# Coach relay

The Wellbeing Specialist tab does not call an AI API. It posts a signed webhook event to the Coach webhook URL in Settings, and the reply comes back through an encrypted ntfy.sh topic.

Quick AI is a separate tab. It uses the Grok or OpenAI-compatible key in Settings and is not this protocol.

## Signed request

The raw JSON body is what gets signed. HMAC mode sends `X-Hub-Signature-256: sha256=<hex>` over that body. Bearer mode sends `Authorization: Bearer <secret>`. If the browser blocks the request, WellBean retries once with `no-cors` and puts the same signature in `{ payload, signature }`.

### `chat_message`

```json
{
  "type": "chat_message",
  "schema_version": "1.0",
  "id": "envelope-uuid",
  "sent_at": "2026-12-05T02:12:00.000Z",
  "app": "wellbean",
  "payload": {
    "type": "chat_message",
    "message_id": "message-uuid",
    "text": "What fits tonight?",
    "sent_at": "2026-12-05T02:12:00.000Z",
    "context": {
      "profile_summary": "female, 40 years, Keto, net carb goal 20 g",
      "diet": "Keto",
      "today": {
        "budget": { "calories": 1600, "protein_g": 120, "fat_g": 110, "net_carb_g": 20 },
        "remaining": { "calories": 900, "protein_g": 40, "fat_g": 70, "net_carb_g": 12 }
      },
      "last_meals": [
        { "date": "2026-12-05", "name": "Steak" }
      ],
      "eating_style": "custom",
      "eating_style_name": "Custom",
      "eating_style_base": "pescatarian",
      "eating_style_summary": "Custom, started from Pescatarian. Allowed: Fish, Shellfish, Eggs, Dairy, Butter and ghee, Honey, Vegetables, fruit, nuts, oils, Grains, Beans and legumes. Excluded: Red meat, Poultry.",
      "food_groups": {
        "red_meat": false,
        "poultry": false,
        "fish": true,
        "shellfish": true,
        "eggs": true,
        "dairy": true,
        "butter": true,
        "honey": true,
        "plants": true,
        "grains": true,
        "legumes": true
      },
      "allowed_food_groups": ["fish", "shellfish", "eggs", "dairy", "butter", "honey", "plants", "grains", "legumes"],
      "excluded_food_groups": ["red_meat", "poultry"]
    },
    "reply": {
      "relay": "ntfy",
      "server": "https://ntfy.sh",
      "topic": "wellbean-<32 hex chars>",
      "key_b64": "<base64 of 32 random bytes>",
      "enc": "AES-256-GCM"
    }
  }
}
```

If the sender turned on **Ask for an app change**, or the text asks to change the app, the envelope `type` and `payload.type` are `app_change_request` instead of `chat_message`. The other fields stay the same.

`context` keeps `profile_summary`, `diet`, `today`, and `last_meals`. These fields are added beside them:

| Field | Meaning |
| --- | --- |
| `eating_style` | `omnivore`, `flexitarian`, `vegetarian`, `lacto-vegetarian`, `ovo-vegetarian`, `vegan`, `pescatarian`, `carnivore`, or `custom` |
| `eating_style_name` | The label, such as `Pescatarian` or `Custom` |
| `eating_style_base` | The style a custom plate started from. Same as `eating_style` when it is not custom |
| `eating_style_summary` | One sentence listing what is allowed and excluded |
| `food_groups` | On/off map. Keys: `red_meat`, `poultry`, `fish`, `shellfish`, `eggs`, `dairy`, `butter`, `honey`, `plants`, `grains`, `legumes` |
| `allowed_food_groups` | Ids that are on |
| `excluded_food_groups` | Ids that are off |

`butter` is butter and ghee, separate from other `dairy`. A custom pescatarian plate can keep fish, eggs, and butter on while turning other dairy off. The same seven fields are also on `daily_summary`, `weekly_review`, lesson context, and question context. `profile_summary` and `diet` are unchanged.

### `pair`

Sent once when the reply channel is created, and again when Settings → Coach → **Reset reply channel** is used.

```json
{
  "type": "pair",
  "schema_version": "1.0",
  "id": "envelope-uuid",
  "sent_at": "2026-12-05T02:00:00.000Z",
  "app": "wellbean",
  "payload": {
    "type": "pair",
    "reply": {
      "relay": "ntfy",
      "server": "https://ntfy.sh",
      "topic": "wellbean-<32 hex chars>",
      "key_b64": "<base64 of 32 random bytes>",
      "enc": "AES-256-GCM"
    }
  }
}
```

## Reply

Publish the ciphertext as the ntfy message body. The `message` field must be base64 of `iv` (12 bytes) followed by AES-GCM ciphertext with the 16-byte tag appended. The decrypted JSON is:

```json
{ "type": "chat_reply", "in_reply_to": "message-uuid", "text": "Eggs fit.", "ts": "2026-12-05T02:14:00.000Z" }
```

Anything that does not decrypt as that JSON is ignored.

```python
import base64
import json
import os
import urllib.request

from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def encrypt_reply(key_b64: str, in_reply_to: str, text: str, ts: str) -> str:
    key = base64.b64decode(key_b64)
    iv = os.urandom(12)
    payload = json.dumps(
        {"type": "chat_reply", "in_reply_to": in_reply_to, "text": text, "ts": ts},
        separators=(",", ":"),
    ).encode()
    boxed = AESGCM(key).encrypt(iv, payload, None)
    return base64.b64encode(iv + boxed).decode()


def publish(topic: str, packed_b64: str) -> None:
    request = urllib.request.Request(
        f"https://ntfy.sh/{topic}",
        data=packed_b64.encode(),
        method="POST",
    )
    urllib.request.urlopen(request)
```
