@echo off

SET PM2_HOME=C:\Users\Alok.Majhi\AppData\Roaming\npm\pm2
SET PM2=C:\Users\Alok.Majhi\AppData\Roaming\npm\pm2.cmd

echo Stopping old dwm...
call "%PM2%" delete dwm

echo Starting backend from app...

call "%PM2%" start src/app.js --name dwm 
echo Current PM2 processes:
call "%PM2%" list

pause