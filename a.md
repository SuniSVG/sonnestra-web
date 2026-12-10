rm -rf /tmp/v88 && mkdir /tmp/v88
unzip -q ~/sonnestra-vps-v88.zip -d /tmp/v88
sudo bash /tmp/v88/vps/src/deploy/update-vps.sh --dry-run 

sudo bash /tmp/v88/vps/src/deploy/update-vps.sh

scp "C:\Users\ADMIN PC\Downloads\sonnestra-vps-v88.zip" sonnestra_dev@100.111.65.19:~/

ssh sonnestra_dev@100.111.65.19

sudo systemctl restart sonnestra-worker

sudo systemctl is-active sonnestra-worker
sudo journalctl -u sonnestra-worker -n 10 --no-pager