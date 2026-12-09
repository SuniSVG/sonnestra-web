rm -rf /tmp/v69 && mkdir /tmp/v69
unzip -q ~/sonnestra-vps-v69.zip -d /tmp/v69
sudo bash /tmp/v69/vps/src/deploy/update-vps.sh --dry-run 

sudo bash /tmp/v69/vps/src/deploy/update-vps.sh

scp "C:\Users\ADMIN PC\Downloads\sonnestra-vps-v68.zip" sonnestra_dev@100.111.65.19:~/