' Mo Khung Xay dung nhu mot app tren Windows (cach Phanes / Javis OS mo dashboard).
' Cach goi: wscript mo-app.vbs <cong> [file du lieu, tinh tu thu muc app] [/nen]
'   - App chua chay o cong do: bat ngam qua cai-dat\giu-chay.mjs (loi thi tu bat lai), khong hien cua so den.
'   - App da chay: KHONG bat lai (khoi mat viec dang chay), chi mo cua so.
'   - Mo bang Edge (hoac Chrome) che do --app: cua so rieng, khong thanh dia chi, co o rieng tren thanh tac vu.
'   - /nen: chi bat app, khong mo cua so (dung cho tu bat cung may).
Option Explicit
Dim sh, fso, app, port, data, nen, url, i, ok, env
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
app = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
port = "4747" : data = "" : nen = False
For i = 0 To WScript.Arguments.Count - 1
  If LCase(WScript.Arguments(i)) = "/nen" Then
    nen = True
  ElseIf IsNumeric(WScript.Arguments(i)) Then
    port = WScript.Arguments(i)
  Else
    data = WScript.Arguments(i)
  End If
Next
url = "http://localhost:" & port

Function Song()
  Dim x
  Song = False
  On Error Resume Next
  Set x = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  x.setTimeouts 1000, 1000, 1500, 1500
  x.Open "GET", "http://127.0.0.1:" & port & "/api/health", False
  x.Send
  If Err.Number = 0 Then Song = (x.Status = 200)
  On Error GoTo 0
End Function

If Not Song() Then
  Set env = sh.Environment("PROCESS")
  env("PORT") = port
  If data <> "" Then
    If fso.FileExists(data) Then env("KHUNG_DATA") = data Else env("KHUNG_DATA") = fso.BuildPath(app, data)
  End If
  sh.CurrentDirectory = app
  sh.Run "node """ & fso.BuildPath(app, "cai-dat\giu-chay.mjs") & """", 0, False
  ok = False
  For i = 1 To 60
    WScript.Sleep 500
    If Song() Then ok = True : Exit For
  Next
  If Not ok And Not nen Then
    MsgBox "Khung Xay dung chua bat duoc o cong " & port & "." & vbCrLf & "Xem loi trong data\giu-chay.log", 48, "Khung Xay dung"
    WScript.Quit 1
  End If
End If
If nen Then WScript.Quit 0

On Error Resume Next
Err.Clear
sh.Run "msedge --app=" & url, 1, False
If Err.Number <> 0 Then
  Err.Clear
  sh.Run "chrome --app=" & url, 1, False
  If Err.Number <> 0 Then sh.Run url, 1, False
End If
