@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo ========================================
echo   精创405 网站 - 本地一键启动
echo ========================================
echo.

echo [1/3] 安装后端依赖...
call npm install
if errorlevel 1 (
    echo.
    echo 后端依赖安装失败。
    echo 若提示 bcrypt EPERM，请先关闭所有 node 窗口再重试。
    pause
    exit /b 1
)

echo.
echo [2/3] 构建 React 前端...
call npm run build:client
if errorlevel 1 (
    echo.
    echo 前端构建失败，请检查上方报错。
    pause
    exit /b 1
)

echo.
echo [3/3] 启动服务器...
echo.
echo   网站首页：http://localhost:3000/
echo   管理后台：http://localhost:3000/admin/login
echo   管理员账号：在 .env 中设置的 ADMIN_USERNAME（首次启动时创建）
echo   启动前请复制 .env.example 为 .env 并填写 SESSION_SECRET 和管理员账号
echo.
echo   重要：这个窗口不能关，关了网站就停了。
echo   停止服务请按 Ctrl+C
echo.

call npm start

echo.
echo 服务器已停止。
pause
