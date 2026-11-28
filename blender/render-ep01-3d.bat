@echo off
rem Elsas Vinterland, episode 1 in 3D, rendered on this computer's graphics card.
rem Double-click to start. Close the window to pause; double-click again to carry on where it stopped.
rem First time? Run  blender\render-ep01-3d.bat test  for an 11-second check (look and speed).
rem Needs Blender 5.3 or 5.2 LTS (https://www.blender.org/download/).
setlocal
cd /d "%~dp0\.."
set BLENDER=
for %%P in ("%ProgramFiles%\Blender Foundation\Blender 5.2\blender.exe" "%ProgramFiles%\Blender Foundation\Blender 5.3\blender.exe") do if exist %%P set BLENDER=%%P
if not defined BLENDER for /f "delims=" %%B in ('where blender 2^>nul') do set BLENDER="%%B"
if not defined BLENDER (
  echo Could not find Blender. Install Blender 5.3 from https://www.blender.org/download/ and try again.
  pause
  exit /b 1
)
set MODE=%1
if "%MODE%"=="" set MODE=eevee
if /i "%MODE%"=="test" goto test
echo Rendering episode 1 in 3D with %MODE% ... (about 12000 frames; it keeps what is done if you stop)
%BLENDER% -b --factory-startup --python-exit-code 1 -P blender\animate3d.py -- blender\episodes\ep01\motion3d.json.gz --mode %MODE% --size 1920x1080 --out out\3d\ep01
if %ERRORLEVEL% NEQ 0 (
  echo Rendering stopped with an error. See the messages above.
  pause
  exit /b 1
)
echo Making the video with sound ...
%BLENDER% -b --factory-startup --python-exit-code 1 -P blender\encode3d.py -- out\3d\ep01 blender\episodes\ep01\audio.m4a out\3d\elsas-vinterland-ep01-3d.mp4
if %ERRORLEVEL% NEQ 0 (
  echo Making the video stopped with an error. See the messages above.
  pause
  exit /b 1
)
echo.
echo Done: out\3d\elsas-vinterland-ep01-3d.mp4
pause
exit /b 0

:test
rem A quick check before the long render: the first 11 seconds (the night title, the frost writing
rem and the snowflake fountain), in full quality. Watch the "s/frame" lines to see how fast this
rem computer is: the whole episode is about 11900 frames.
echo Test: rendering the first 11 seconds of episode 1 (330 frames) with eevee ...
%BLENDER% -b --factory-startup --python-exit-code 1 -P blender\animate3d.py -- blender\episodes\ep01\motion3d.json.gz --mode eevee --size 1920x1080 --to 329 --redo --out out\3d\ep01-test
if %ERRORLEVEL% NEQ 0 (
  echo Rendering stopped with an error. See the messages above.
  pause
  exit /b 1
)
%BLENDER% -b --factory-startup --python-exit-code 1 -P blender\encode3d.py -- out\3d\ep01-test blender\episodes\ep01\audio.m4a out\3d\ep01-test.mp4
if %ERRORLEVEL% NEQ 0 (
  echo Making the video stopped with an error. See the messages above.
  pause
  exit /b 1
)
echo.
echo Done: out\3d\ep01-test.mp4  (seconds per frame x 11900 = the time for the whole episode)
pause
