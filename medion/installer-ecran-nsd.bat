@echo off
chcp 65001 >nul
title Ecran NSD - installation
rem Écran NSD en vitrine sur ce PC (NS Development, 20/12/2026).
rem Ce que fait ce fichier, une seule fois :
rem   1. jamais de veille ni d'écran noir (secteur et batterie), couvercle fermé = rien ;
rem   2. pas d'économiseur d'écran ;
rem   3. Windows Update ne redémarre pas entre 6 h et 23 h ;
rem   4. au démarrage de Windows, Chrome s'ouvre en plein écran sur l'Écran NSD (profil Chrome à part) ;
rem   5. un raccourci « Écran NSD » sur le bureau pour le relancer à la main.
rem Pour sortir de l'écran : Alt + F4. Pour tout arrêter : supprimer « Écran NSD » dans le dossier shell:startup.

rem --- droits administrateur (Windows Update) : Windows demande « Oui » une fois
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

set "URL=https://nsdevelopment26.github.io/nsd-vitrine/medion/ecran/"
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" (
  echo.
  echo   Chrome est introuvable sur ce PC. Installe Chrome, puis relance ce fichier.
  echo.
  pause
  exit /b 1
)

echo.
echo   Ecran NSD - installation
echo   ------------------------
echo   1/5  Jamais de veille ni d'ecran noir
powercfg /change monitor-timeout-ac 0
powercfg /change monitor-timeout-dc 0
powercfg /change standby-timeout-ac 0
powercfg /change standby-timeout-dc 0
powercfg /change hibernate-timeout-ac 0
powercfg /change hibernate-timeout-dc 0
powercfg /setacvalueindex SCHEME_CURRENT SUB_BUTTONS LIDACTION 0 >nul 2>&1
powercfg /setdcvalueindex SCHEME_CURRENT SUB_BUTTONS LIDACTION 0 >nul 2>&1
powercfg /setactive SCHEME_CURRENT

echo   2/5  Pas d'economiseur d'ecran
reg add "HKCU\Control Panel\Desktop" /v ScreenSaveActive /t REG_SZ /d 0 /f >nul

echo   3/5  Pas de redemarrage Windows Update entre 6 h et 23 h
reg add "HKLM\SOFTWARE\Microsoft\WindowsUpdate\UX\Settings" /v ActiveHoursStart /t REG_DWORD /d 6 /f >nul
reg add "HKLM\SOFTWARE\Microsoft\WindowsUpdate\UX\Settings" /v ActiveHoursEnd /t REG_DWORD /d 23 /f >nul

echo   4/5  Lancement automatique au demarrage
if not exist "C:\NSD" mkdir "C:\NSD"
set "ARGS=--kiosk --user-data-dir=C:\NSD\chrome-ecran --no-first-run --noerrdialogs --disable-session-crashed-bubble --disable-infobars --disable-translate --disable-features=Translate --overscroll-history-navigation=0 --disable-pinch --autoplay-policy=no-user-gesture-required %URL%"
set "DEMARRAGE=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut('%DEMARRAGE%\Ecran NSD.lnk'); $s.TargetPath='%CHROME%'; $s.Arguments='%ARGS%'; $s.Save()"

echo   5/5  Raccourci sur le bureau
powershell -NoProfile -Command "$b=[Environment]::GetFolderPath('Desktop'); $s=(New-Object -ComObject WScript.Shell).CreateShortcut($b+'\Ecran NSD.lnk'); $s.TargetPath='%CHROME%'; $s.Arguments='%ARGS%'; $s.Save()"

echo.
echo   C'est fait. L'Ecran NSD s'ouvre maintenant, et a chaque demarrage du PC.
echo   Pour en sortir : Alt + F4.
echo.
start "" "%CHROME%" %ARGS%
timeout /t 8 >nul
