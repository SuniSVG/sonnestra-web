rm -rf /tmp/v87 && mkdir /tmp/v87
unzip -q ~/sonnestra-vps-v87.zip -d /tmp/v87
sudo bash /tmp/v87/vps/src/deploy/update-vps.sh --dry-run 

sudo bash /tmp/v87/vps/src/deploy/update-vps.sh

scp "C:\Users\ADMIN PC\Downloads\sonnestra-vps-v87.zip" sonnestra_dev@100.111.65.19:~/

ssh sonnestra_dev@100.111.65.19

sudo systemctl restart sonnestra-worker

sudo systemctl is-active sonnestra-worker
sudo journalctl -u sonnestra-worker -n 10 --no-pager