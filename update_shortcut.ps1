$WshShell = New-Object -comObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$HOME\Desktop\Autonomo Dashboard.lnk")
$Shortcut.TargetPath = "wscript.exe"
$Shortcut.Arguments = """d:\AUTOMO\launch_autonomo.vbs"""
$Shortcut.IconLocation = "d:\AUTOMO\autonomo\app_icon.ico"
$Shortcut.Save()
Write-Host "Shortcut updated."
