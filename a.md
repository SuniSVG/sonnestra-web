rm -rf /tmp/v80 && mkdir /tmp/v80
unzip -q ~/sonnestra-vps-v80.zip -d /tmp/v80
sudo bash /tmp/v80/vps/src/deploy/update-vps.sh --dry-run 

sudo bash /tmp/v80/vps/src/deploy/update-vps.sh

scp "C:\Users\ADMIN PC\Downloads\sonnestra-vps-v80.zip" sonnestra_dev@100.111.65.19:~/