@echo off
rem PC app - Gestion grille (Mansoury). Fenetre visible, se ferme quand tu l'arrêtes.
cd /d "%~dp0"
echo.
echo ========================================
echo   PC APP - Gestion grille Mansoury
echo ========================================
echo.
echo Le navigateur va s'ouvrir tout seul.
echo Ne ferme pas la fenetre pendant l'utilisation.
echo Quitter : Ctrl+C puis fermer la fenetre.
echo.
where py >nul 2>&1
if %errorlevel%==0 (
  py -3 server.py
) else (
  python server.py
)
echo.
echo Serveur arrete. Appuyez sur une touche pour fermer.
pause >nul
