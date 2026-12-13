{ config, lib, pkgs, modulesPath, ... }:
let
  domain = "trackio.anien.me";
  url = "https://${domain}";
  app = pkgs.callPackage ./package.nix { inherit url; };
in
{
  imports = [ (modulesPath + "/installer/scan/not-detected.nix") ];
  nixpkgs.hostPlatform = "x86_64-linux";
  system.stateVersion = "26.11";

  boot.initrd.availableKernelModules = [ "ahci" "xhci_pci" "usb_storage" "sd_mod" ];
  hardware.cpu.intel.updateMicrocode = true;
  boot.kernelParams = [ "net.ifnames=0" ];
  boot.loader.systemd-boot = { enable = true; editor = false; };
  boot.loader.efi.canTouchEfiVariables = true;
  fileSystems."/" = { device = "/dev/disk/by-partlabel/disk-main-root"; fsType = "ext4"; };
  fileSystems."/boot" = { device = "/dev/disk/by-partlabel/disk-main-ESP"; fsType = "vfat"; options = [ "umask=0077" ]; };

  networking.hostName = "trackio";
  networking.enableIPv6 = false;
  networking.useDHCP = false;
  networking.interfaces.eth0.ipv4.addresses = [ { address = "192.168.22.10"; prefixLength = 24; } ];
  networking.defaultGateway = { address = "192.168.22.1"; interface = "eth0"; };
  networking.nameservers = [ "9.9.9.9" "149.112.112.112" ];
  networking.hosts."192.168.23.10" = [ "ki.anien.me" ];
  networking.nftables.enable = true;
  networking.firewall = {
    trustedInterfaces = [ "tailscale0" ];
    allowedTCPPorts = [ 80 443 ];
    extraInputRules = "ip saddr { 192.168.1.0/24, 192.168.12.0/24 } tcp dport 22 accept";
  };
  services.tailscale = { enable = true; openFirewall = true; permitCertUid = "caddy"; };

  boot.kernel.sysctl = {
    "kernel.dmesg_restrict" = 1;
    "kernel.kptr_restrict" = 2;
    "kernel.unprivileged_bpf_disabled" = 1;
    "net.core.bpf_jit_harden" = 2;
    "net.ipv4.conf.all.accept_redirects" = 0;
    "net.ipv4.conf.default.accept_redirects" = 0;
    "net.ipv4.conf.all.send_redirects" = 0;
    "net.ipv4.conf.default.send_redirects" = 0;
    "net.ipv4.conf.all.accept_source_route" = 0;
    "net.ipv4.conf.all.log_martians" = 1;
    "net.ipv4.tcp_syncookies" = 1;
  };

  time.timeZone = "Europe/Vienna";
  i18n.defaultLocale = "de_AT.UTF-8";
  console.keyMap = "de";
  services.journald.settings.Journal = { Storage = "persistent"; SystemMaxUse = "500M"; };

  nix.settings = {
    experimental-features = [ "nix-command" "flakes" ];
    trusted-users = [ "deploy" "leonhard" ];
  };
  nix.gc = { automatic = true; dates = "weekly"; options = "--delete-older-than 90d"; };

  security.sudo.wheelNeedsPassword = false;
  users.users.deploy = {
    isNormalUser = true;
    uid = 1000;
    extraGroups = [ "wheel" ];
    openssh.authorizedKeys.keys = [
      "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAINtfCWZBQ608rCnouRBE2+A3hAnk2AODCxCShOWcjEep user@nixos"
      "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIIZcArXCdUIhEeoNxTWgE4UDbnaVlT1cX3x+eGpkDfyv deploy-reserve (Proton Pass)"
      "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBjMbzn/K/X5ssJn7KmSYLzeANAKAvesSs7+vU34V796 github deploy"
    ];
  };
  users.users.leonhard = {
    isNormalUser = true;
    uid = 1001;
    extraGroups = [ "wheel" ];
    openssh.authorizedKeys.keys = [
      "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAINgP0BFI+h8vNSGDvyaL0CI3ULXr1ZEPZywRK/r79+5s leonhard id_ed25519"
      "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOFGrUCkctzTWhKsHgv/RFMF6kksQH4P5O9lAzlrEeg6 leonhard legion"
      "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOBlkFO9iFLlguSfWwiyTQwyvK8z+8WKUmlHmKRKt9DZ leonhard nas"
    ];
  };

  services.openssh = {
    enable = true;
    openFirewall = false;
    hostKeys = [ { type = "ed25519"; path = "/etc/ssh/ssh_host_ed25519_key"; } ];
    settings = {
      AllowUsers = [ "deploy" "leonhard" ];
      PermitRootLogin = "no";
      PasswordAuthentication = false;
      KbdInteractiveAuthentication = false;
      AuthenticationMethods = "publickey";
      PubkeyAcceptedAlgorithms = "ssh-ed25519,sk-ssh-ed25519@openssh.com";
      MaxAuthTries = 3;
      LogLevel = "VERBOSE";
      AllowAgentForwarding = false;
      AllowStreamLocalForwarding = false;
      PermitTunnel = false;
      X11Forwarding = false;
    };
  };
  services.fail2ban = {
    enable = true;
    bantime = "1h";
    maxretry = 5;
    jails.sshd.settings.mode = "aggressive";
  };

  services.postgresql = {
    enable = true;
    package = pkgs.postgresql_18;
    settings.listen_addresses = lib.mkForce "";
    ensureDatabases = [ "trackio" ];
    ensureUsers = [ { name = "trackio"; ensureDBOwnership = true; } ];
  };

  services.restic.backups.trackio = {
    repository = "s3:https://s3.eu-central-003.backblazeb2.com/trackio-db-backup-anien";
    environmentFile = "/etc/restic-env";
    passwordFile = "/etc/restic-password";
    initialize = true;
    command = [
      "${pkgs.util-linux}/bin/runuser"
      "-u"
      "postgres"
      "--"
      "${config.services.postgresql.package}/bin/pg_dump"
      "--clean"
      "--if-exists"
      "--no-owner"
      "--no-privileges"
      "trackio"
    ];
    extraBackupArgs = [ "--stdin-filename=trackio.sql" ];
    pruneOpts = [ "--keep-daily 30" ];
    timerConfig = {
      OnCalendar = "03:00";
      RandomizedDelaySec = "15m";
      Persistent = true;
    };
  };

  systemd.services.restic-backups-trackio = {
    requires = [ "postgresql.target" ];
    after = [ "postgresql.target" ];
  };

  systemd.services.trackio = {
    wantedBy = [ "multi-user.target" ];
    requires = [ "postgresql.target" ];
    after = [ "postgresql.target" ];
    environment = {
      DATABASE_URL = "postgres:///trackio?host=/run/postgresql";
      BETTER_AUTH_URL = url;
      PORT = "3000";
      NODE_ENV = "production";
      AI_URL = "https://ki.anien.me:8443/v1";
    };
    serviceConfig = {
      ExecStart = "${lib.getExe pkgs.nodejs_24} ${app}/apps/server/src/main.ts";
      EnvironmentFile = "/etc/trackio.env";
      LoadCredential = "ki-api-key:/etc/ki-api-key";
      User = "trackio";
      DynamicUser = true;
      Restart = "on-failure";
    };
  };

  services.caddy = {
    enable = true;
    virtualHosts.${domain} = {
      serverAliases = [ "www.trackio.anien.me" "trackio.tail22f6f8.ts.net" ];
      extraConfig = ''
        encode
        reverse_proxy /api/* localhost:3000
        root ${app}/apps/web/dist
        file_server
      '';
    };
  };
}
