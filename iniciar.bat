@echo off
REM Abre Núcleo en tu navegador. Deja esta ventana abierta mientras lo uses.
cd /d "%~dp0"
start "" http://127.0.0.1:8770/
python herramientas\servidor.py
