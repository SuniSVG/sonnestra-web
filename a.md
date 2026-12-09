rm -rf /tmp/v78 && mkdir /tmp/v78
unzip -q ~/sonnestra-vps-v78.zip -d /tmp/v78
sudo bash /tmp/v78/vps/src/deploy/update-vps.sh --dry-run 

sudo bash /tmp/v78/vps/src/deploy/update-vps.sh

scp "C:\Users\ADMIN PC\Downloads\sonnestra-vps-v78.zip" sonnestra_dev@100.111.65.19:~/