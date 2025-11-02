@echo off
echo ========================================
echo  Sistema de Almoxarifado - Papelaria
echo ========================================
echo.

:menu
echo Escolha uma opcao:
echo 1. Iniciar o sistema (Docker)
echo 2. Parar o sistema
echo 3. Reiniciar o sistema
echo 4. Ver logs
echo 5. Status dos containers
echo 6. Abrir sistema no navegador
echo 7. Abrir phpMyAdmin
echo 8. Sair
echo.
set /p choice="Digite sua escolha (1-8): "

if "%choice%"=="1" goto start
if "%choice%"=="2" goto stop
if "%choice%"=="3" goto restart
if "%choice%"=="4" goto logs
if "%choice%"=="5" goto status
if "%choice%"=="6" goto browser
if "%choice%"=="7" goto phpmyadmin
if "%choice%"=="8" goto exit
echo Opcao invalida. Tente novamente.
goto menu

:start
echo Iniciando o sistema...
docker-compose up -d
echo Sistema iniciado! Acesse http://localhost:8080/almoxarifado_papelaria/FrontEnd/
pause
goto menu

:stop
echo Parando o sistema...
docker-compose down
echo Sistema parado!
pause
goto menu

:restart
echo Reiniciando o sistema...
docker-compose down
docker-compose up -d
echo Sistema reiniciado!
pause
goto menu

:logs
echo Exibindo logs do sistema...
docker logs almoxarifado_xampp --tail 50
pause
goto menu

:status
echo Status dos containers:
docker ps -a
pause
goto menu

:browser
echo Abrindo sistema no navegador...
start http://localhost:8080/almoxarifado_papelaria/FrontEnd/
goto menu

:phpmyadmin
echo Abrindo phpMyAdmin no navegador...
start http://localhost:8080/phpmyadmin
goto menu

:exit
echo Saindo...
exit