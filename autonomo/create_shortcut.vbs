Dim ws, s, desktopPath, chromePath, batPath
Set ws = CreateObject("WScript.Shell")
desktopPath = ws.SpecialFolders("Desktop")
chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
batPath = "d:\AUTOMO\autonomo\launcher.bat"

Set s = ws.CreateShortcut(desktopPath & "\Autonomo Dashboard.lnk")
s.TargetPath = batPath
s.WorkingDirectory = "d:\AUTOMO\autonomo"
s.IconLocation = "d:\AUTOMO\autonomo\app_icon.ico"
s.Save()
