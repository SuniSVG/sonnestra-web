Kasm2026x
8085227b59ce799b16663ad0dfa1de730a78f5d646ece0d00cb250e0933a7eca

 curl.exe -s -o NUL -w "401 test: %{http_code}  %{time_total}s`n" http://127.0.0.1:3000/profiles
curl.exe -s -o NUL -w "token dung: %{http_code}  %{time_total}s`n" -H "Authorization: Bearer 8085227b59ce799b16663ad0dfa1de730a78f5d646ece0d00cb250e0933a7eca" http://127.0.0.1:3000/profiles

Baoduc1709"

ssh -N -o ExitOnForwardFailure=yes -L 13000:127.0.0.1:3000 -L 6080:127.0.0.1:6080 browser@116.118.3.29