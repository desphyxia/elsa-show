@echo off
rem Elsas Vinterland, episode 1 in 3D, rendered on this computer's graphics card.
rem Double-click to start. Close the window to pause; double-click again to carry on where it stopped.
rem Needs Blender 5.2 LTS (https://www.blender.org/download/lts/).
setlocal
cd /d "%~dp0\.."
set BLENDER=
for %%P in ("%ProgramFiles%\Blender Foundation\Blender 5.2\blender.exe" "%ProgramFiles%\Blender Foundation\Blender 5.3\blender.exe") do if exist %%P set BLENDER=%%P
if "%BLENDER%"=="" for /f "delims=" %%B in ('where blender 2^>nul') do set BLENDER="%%B"
if "%BLENDER%"=="" (
  echo Could not find Blender. Install Blender 5.2 LTS from https://www.blender.org/download/lts/ and try again.
  pause
  exit /b 1
)
set MODE=%1
if "%MODE%"=="" set MODE=eevee
echo Rendering episode 1 in 3D with %MODE% ... (about 12000 frames; it keeps what is done if you stop)
%BLENDER% -b --factory-startup -P blender\animate3d.py -- blender\episodes\ep01\motion3d.json.gz --mode %MODE% --size 1920x1080 --out out\3d\ep01
if errorlevel 1 (
  echo Rendering stopped with an error. See the messages above.
  pause
  exit /b 1
)
echo Making the video with sound ...
%BLENDER% -b --factory-startup -P blender\encode3d.py -- out\3d\ep01 blender\episodes\ep01\audio.m4a out\3d\elsas-vinterland-ep01-3d.mp4
echo.
echo Done: out\3d\elsas-vinterland-ep01-3d.mp4
pause
