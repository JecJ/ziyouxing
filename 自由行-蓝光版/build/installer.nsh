!include nsDialogs.nsh
!include FileFunc.nsh
!include LogicLib.nsh

!ifndef BUILD_UNINSTALLER
Var ZyxDirectoryDialog
Var ZyxDirectoryInput
Var ZyxDirectoryBrowse
Var ZyxExistingDirectory

!macro customHeader
; Normalize the final component, not a substring in a parent directory.
Function ZyxNormalizeInstallDirectory
  Push $0
  Push $1
  StrCmp $INSTDIR $ZyxExistingDirectory zyx_done
  zyx_trim:
    StrLen $1 $INSTDIR
    IntCmp $1 3 zyx_leaf zyx_leaf
    StrCpy $0 $INSTDIR 1 -1
    StrCmp $0 "\" 0 zyx_leaf
    StrCpy $INSTDIR $INSTDIR -1
    Goto zyx_trim
  zyx_leaf:
    ${GetFileName} "$INSTDIR" $0
    StrCmp $0 "ziyouxing-blueglass" zyx_done
    StrCpy $0 $INSTDIR 1 -1
    StrCmp $0 "\" 0 zyx_append
    StrCpy $INSTDIR $INSTDIR -1
  zyx_append:
    StrCpy $INSTDIR "$INSTDIR\ziyouxing-blueglass"
  zyx_done:
  Pop $1
  Pop $0
FunctionEnd

Function ZyxBrowseInstallDirectory
  ${NSD_GetText} $ZyxDirectoryInput $INSTDIR
  nsDialogs::SelectFolderDialog "选择安装父目录" "$INSTDIR"
  Pop $0
  StrCmp $0 "error" zyx_browse_done
  StrCpy $INSTDIR $0
  Call ZyxNormalizeInstallDirectory
  ${NSD_SetText} $ZyxDirectoryInput "$INSTDIR"
  zyx_browse_done:
FunctionEnd

Function ZyxDirectoryCreate
  ${If} ${isUpdated}
    Abort
  ${EndIf}
  !insertmacro MUI_HEADER_TEXT "选择安装位置" "选择父目录，自动创建 ziyouxing-blueglass 文件夹。"
  nsDialogs::Create 1018
  Pop $ZyxDirectoryDialog
  StrCmp $ZyxDirectoryDialog error 0 +2
    Abort
  ${NSD_CreateLabel} 0 4u 100% 30u "自由行将安装到以下文件夹。点击浏览选择父目录后，会自动补上 ziyouxing-blueglass，无需手动创建。"
  Pop $0
  ${NSD_CreateDirRequest} 0 43u 78% 13u "$INSTDIR"
  Pop $ZyxDirectoryInput
  ${NSD_CreateBrowseButton} 81% 42u 19% 15u "浏览…"
  Pop $ZyxDirectoryBrowse
  ${NSD_OnClick} $ZyxDirectoryBrowse ZyxBrowseInstallDirectory
  nsDialogs::Show
FunctionEnd

Function ZyxDirectoryLeave
  ${NSD_GetText} $ZyxDirectoryInput $INSTDIR
  StrCmp $INSTDIR "" 0 +3
    MessageBox MB_OK|MB_ICONEXCLAMATION "请选择安装目录。"
    Abort
  Call ZyxNormalizeInstallDirectory
FunctionEnd

!macroend
!macro customPageAfterChangeDir
  Page custom ZyxDirectoryCreate ZyxDirectoryLeave
!macroend
!macro customInit
  ; Keep the stable app ID / registry key so both older user installs and
  ; machine installs can be upgraded without asking for a manual uninstall.
  ReadRegStr $0 HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation
  StrCmp $0 "" 0 zyx_found_install
  ReadRegStr $0 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
  zyx_found_install:
  StrCmp $0 "" zyx_init_done
  IfFileExists "$0\${PRODUCT_FILENAME}.exe" 0 zyx_init_done
  StrCpy $INSTDIR $0
  StrCpy $ZyxExistingDirectory $0
  zyx_init_done:
!macroend
!endif
