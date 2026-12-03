@echo off
REM Abre Núcleo en tu navegador. Deja esta ventana abierta mientras lo uses.
REM Si Núcleo ya está abierto, solo abre el navegador: nunca arranca un segundo servidor.
cd /d "%~dp0"
netstat -ano | findstr /R /C:"127.0.0.1:8770 .*LISTENING" >nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8770/
  exit /b 0
)
start "" http://127.0.0.1:8770/
python herramientas\servidor.py
