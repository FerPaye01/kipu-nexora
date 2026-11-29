@echo off
rem Corre las pruebas del backend en Windows (docs/plan-backend.md, seccion 11).
rem Crea .venv si no existe, instala requirements-dev.txt y corre pytest -q.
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
echo Instalando dependencias de desarrollo...
python -m pip install --disable-pip-version-check -r requirements-dev.txt
if errorlevel 1 goto error_dependencias

echo.
python -m pytest -q
set "RESULTADO=%ERRORLEVEL%"
echo.
if "%RESULTADO%"=="0" goto pasaron
echo Algunas pruebas fallaron. Revisa el detalle de arriba.
goto salir

:pasaron
echo Todas las pruebas pasaron.

:salir
pause
exit /b %RESULTADO%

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
