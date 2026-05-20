Set objShell = CreateObject("WScript.Shell")
' Start Backend invisibly
objShell.Run "cmd /c cd /d d:\AUTOMO\autonomo\backend && uvicorn main:app --host 0.0.0.0 --port 4001", 0, False

' Start Frontend invisibly
objShell.Run "cmd /c cd /d d:\AUTOMO\autonomo\ui && npm run dev", 0, False

' Give services a moment to start
WScript.Sleep 5000

' Launch UI in Native App Mode
objShell.Run "msedge.exe --app=""http://localhost:5173""", 1, False
