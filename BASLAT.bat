@echo off
title YuvaBul
cd /d "%~dp0"
echo YuvaBul baslatiliyor... Site hazir olunca tarayicida kendiliginden acilacak.
echo Bu pencereyi KAPATMA, kapatirsan site de kapanir.
echo.
set YUVABUL_OPEN_BROWSER=1
python app.py
echo.
echo Site kapandi. Yukarida bir hata yazisi varsa onu Claude'a gonder.
pause
