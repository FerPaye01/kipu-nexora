@echo off
rem Inicia la API de NEXORA AI en Windows (docs/plan-backend.md, seccion 11).
rem Crea .venv si no existe, instala dependencias, copia .env.example a .env
rem si falta y levanta el servidor en http://localhost:8000.
setlocal
cd /d "%~dp0.."

if exist ".venv\Scripts\python.exe" goto instalar
echo Creando el entorno virtual .venv...
py -3.12 -m venv .venv 2>nul
if not errorlevel 1 goto instalar
python -m venv .venv
if errorlevel 1 goto error_python

:instalar
call ".venv\Scripts\activate.bat"
echo Instalando dependencias...
python -m pip install --disable-pip-version-check -r requirements.txt
if errorlevel 1 goto error_dependencias

if exist ".env" goto servidor
copy ".env.example" ".env" >nul
echo Se creo .env a partir de .env.example.

:servidor
echo.
echo API lista en http://localhost:8000/docs
echo Para detener el servidor: Ctrl+C
echo.
python -m uvicorn main:app --app-dir src --reload --no-access-log --port 8000
goto fin

:error_python
echo.
echo No se pudo crear .venv. Instala Python 3.12 desde https://www.python.org/downloads/
echo y marca "Add python.exe to PATH" durante la instalacion.
pause
exit /b 1

:error_dependencias
echo.
echo No se pudieron instalar las dependencias. Revisa tu conexion a internet y vuelve a intentarlo.
pause
exit /b 1

:fin
endlocal
