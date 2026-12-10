rm -rf /tmp/v85 && mkdir /tmp/v85
unzip -q ~/sonnestra-vps-v85.zip -d /tmp/v85
sudo bash /tmp/v85/vps/src/deploy/update-vps.sh --dry-run 

sudo bash /tmp/v85/vps/src/deploy/update-vps.sh

scp "C:\Users\ADMIN PC\Downloads\sonnestra-vps-v85.zip" sonnestra_dev@100.111.65.19:~/

ssh sonnestra_dev@100.111.65.19