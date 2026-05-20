echo 'changeme' | sudo -S bash -c 'cat <<EOF > /etc/network/interfaces.d/30_hostonly
auto eth2
iface eth2 inet static
    address 192.168.56.10
    netmask 255.255.255.0
EOF'
echo 'changeme' | sudo -S ifup eth2
echo 'changeme' | sudo -S bash -c 'echo "SocksPort 192.168.56.10:9050" > /usr/local/etc/torrc.d/50_hostonly.conf'
echo 'changeme' | sudo -S systemctl reload tor@default
echo 'changeme' | sudo -S bash -c 'echo "EXTERNAL_OPEN_PORTS+=\" 9050 \"" > /etc/whonix_firewall.d/50_hostonly.conf'
echo 'changeme' | sudo -S whonix_firewall
