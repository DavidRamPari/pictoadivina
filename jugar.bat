@echo off
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  python servidor.py
  goto :eof
)
where py >nul 2>nul
if %errorlevel%==0 (
  py servidor.py
  goto :eof
)
echo No se encontro Python. Instalalo desde https://www.python.org/downloads/ y vuelve a abrir este archivo.
pause
