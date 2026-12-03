Unicode True
!include MUI2.nsh
!define isUpdated '0 == 1'
!include "..\build\installer.nsh"
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro customHeader
Name "Ziyouxing path normalization test"
OutFile "..\test-output\installer-path-test.exe"
RequestExecutionLevel user
SilentInstall silent
!macro CheckPath input expected
  StrCpy $INSTDIR "${input}"
  Call ZyxNormalizeInstallDirectory
  FileWrite $9 "$INSTDIR$\r$\n"
  ${If} $INSTDIR != "${expected}"
    FileClose $9
    SetErrorLevel 1
    Quit
  ${EndIf}
!macroend
Section
  FileOpen $9 "$EXEDIR\installer-paths.txt" w
  !insertmacro CheckPath "C:\Program Files" "C:\Program Files\ziyouxing"
  !insertmacro CheckPath "D:\Apps" "D:\Apps\ziyouxing"
  !insertmacro CheckPath "D:\Apps\ziyouxing" "D:\Apps\ziyouxing"
  !insertmacro CheckPath "D:\Apps\ZIYOUXING\" "D:\Apps\ZIYOUXING"
  !insertmacro CheckPath "D:\ziyouxing-backups\Apps" "D:\ziyouxing-backups\Apps\ziyouxing"
  !insertmacro CheckPath "C:\" "C:\ziyouxing"
  StrCpy $ZyxExistingDirectory "D:\Existing App"
  !insertmacro CheckPath "D:\Existing App" "D:\Existing App"
  FileClose $9
  SetErrorLevel 0
SectionEnd
