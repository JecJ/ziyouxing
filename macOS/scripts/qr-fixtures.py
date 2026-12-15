from pathlib import Path
import qrcode,json
root=Path(__file__).resolve().parent.parent/'test/fixtures/qr'
root.mkdir(parents=True,exist_ok=True)
for name,text in [('node','vless://11111111-1111-4111-8111-111111111111@example.com:443?security=tls#QR-Test'),('subscription','https://subscription.example/test')]:
    image=qrcode.make(text).convert('RGBA');image.save(root/(name+'.png'))
    (root/(name+'.rgba')).write_bytes(image.tobytes())
    (root/(name+'.json')).write_text(json.dumps({'width':image.width,'height':image.height,'text':text}),encoding='utf-8')
