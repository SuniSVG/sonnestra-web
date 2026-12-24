# Worker Artes trên VPS

Thay thế Netlify background function. Web vẫn gọi `ARTES_WORKER_URL` như cũ, chỉ đổi địa chỉ.

## 1. Cài trên VPS (Node 20+)

```bash
sudo mkdir -p /opt/artes-worker && sudo chown $USER /opt/artes-worker
# copy thư mục lib/, worker/, config/, package.json, package-lock.json, tsconfig.json vào /opt/artes-worker
cd /opt/artes-worker
npm ci --ignore-scripts
```

Worker chỉ cần `lib/artes-chat`, `config/artes-chat.ts`, `worker/vps-worker.ts`, cùng các gói npm. Không cần cài Next.js.

## 2. Biến môi trường (`/opt/artes-worker/.env`)

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SECRET_KEY=<service role key>
ARTES_GRADIO_URL=<link Gradio hiện tại>
ARTES_GRADIO_HISTORY=pairs
ARTES_WORKER_SECRET=<giống hệt bên Netlify, ≥ 32 ký tự>
ARTES_TIMEOUT_MS=240000
ARTES_TRAIN_URL=<nếu dùng>
ARTES_TRAIN_SECRET=<nếu dùng>
PORT=8787
```

## 3. Chạy như service (systemd)

`/etc/systemd/system/artes-worker.service`:

```
[Unit]
Description=Artes worker
After=network-online.target

[Service]
WorkingDirectory=/opt/artes-worker
EnvironmentFile=/opt/artes-worker/.env
ExecStart=/usr/bin/npx tsx worker/vps-worker.ts
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now artes-worker
sudo journalctl -u artes-worker -f
```

## 4. HTTPS qua reverse proxy (bắt buộc)

Netlify chỉ gọi được địa chỉ HTTPS. Ví dụ nginx với subdomain `worker.sonnestra.io.vn` (cấp chứng chỉ bằng certbot):

```nginx
server {
  server_name worker.sonnestra.io.vn;
  location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header Host $host;
  }
}
```

## 5. Netlify

- `ARTES_WORKER_URL` = `https://worker.sonnestra.io.vn/` (có dấu `/` cuối, worker nhận `POST /`)
- `ARTES_WORKER_SECRET` giữ nguyên, phải giống trên VPS
- Deploy lại

## 6. Kiểm tra

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://worker.sonnestra.io.vn/        # 404: đúng (chỉ nhận POST)
curl -s -o /dev/null -w "%{http_code}\n" -X POST -H "x-artes-secret: sai" https://worker.sonnestra.io.vn/   # 401
```

Gửi một tin trong Artes, rồi xem `journalctl -u artes-worker`. Các dòng `[artes/job]` cho biết lỗi cụ thể nếu có.

## Lưu ý

- Các tin cũ đang kẹt ở `pending` trong database sẽ tự chuyển sang lỗi sau 5 phút. Tin mới sẽ chạy bình thường.
- Function Netlify `artes-chat-worker-background` không còn được dùng khi `ARTES_WORKER_URL` trỏ về VPS.
- Nếu worker không chạy, web báo `upstream_unavailable` (không đưa được việc vào hàng) hoặc `not_configured` (sai secret), không còn kẹt im lặng.
